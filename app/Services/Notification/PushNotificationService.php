<?php

namespace App\Services\Notification;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class PushNotificationService
{
    public const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
    public const EXPO_RECEIPTS_URL = 'https://exp.host/--/api/v2/push/getReceipts';

    /**
     * Send push notification to a specific user (by model instance or ID).
     */
    public static function sendToUser(User|int|null $user, string $title, string $body, array $data = []): bool
    {
        if (is_int($user)) {
            $user = User::find($user);
        }

        if (!$user || empty($user->push_token)) {
            return false;
        }

        return self::sendToToken($user->push_token, $title, $body, $data);
    }

    /**
     * Send push notification using an Expo Push Token.
     */
    public static function sendToToken(string $token, string $title, string $body, array $data = []): bool
    {
        $result = self::sendWithDiagnostics($token, $title, $body, $data, false);
        return $result['success'];
    }

    /**
     * Send push notification and optionally verify the Expo delivery receipt for FCM errors.
     */
    public static function sendWithDiagnostics(
        string $token,
        string $title,
        string $body,
        array $data = [],
        bool $checkReceipt = true
    ): array {
        $token = trim($token, " \t\n\r\0\x0B\"'");

        // Sanity check: Expo tokens start with ExponentPushToken[...] or ExpoPushToken[...]
        if (!str_starts_with($token, 'ExponentPushToken') && !str_starts_with($token, 'ExpoPushToken')) {
            Log::info("Invalid or non-Expo push token format: {$token}");
            return [
                'success' => false,
                'stage' => 'token_validation',
                'error' => "Invalid Expo push token format: {$token}",
            ];
        }

        try {
            $payload = [
                'to' => $token,
                'title' => $title,
                'body' => $body,
                'data' => (object) $data,
                'sound' => 'default',
                'priority' => 'high',
                'channelId' => 'default',
                'badge' => 1,
            ];

            $response = Http::timeout(8)
                ->withHeaders([
                    'Accept' => 'application/json',
                    'Accept-Encoding' => 'gzip, deflate',
                    'Content-Type' => 'application/json',
                ])
                ->post(self::EXPO_PUSH_URL, $payload);

            if (!$response->successful()) {
                $errBody = $response->body();
                Log::warning("Expo push failed with status {$response->status()}: {$errBody}");
                return [
                    'success' => false,
                    'stage' => 'expo_send',
                    'error' => "Expo HTTP {$response->status()}: {$errBody}",
                ];
            }

            $json = $response->json();
            $ticket = $json['data'][0] ?? $json['data'] ?? [];
            $ticketStatus = $ticket['status'] ?? 'ok';

            if ($ticketStatus === 'error') {
                $errDetails = $ticket['message'] ?? 'Ticket returned error';
                $errCode = $ticket['details']['error'] ?? 'UNKNOWN_TICKET_ERROR';
                if ($errCode === 'DeviceNotRegistered') {
                    self::clearUnregisteredToken($token);
                }
                Log::warning("Expo push ticket error [{$errCode}] for token {$token}: {$errDetails}");
                return [
                    'success' => false,
                    'stage' => 'expo_ticket',
                    'error_code' => $errCode,
                    'error' => "{$errCode}: {$errDetails}",
                ];
            }

            $ticketId = $ticket['id'] ?? null;

            if ($checkReceipt && $ticketId && !app()->runningUnitTests()) {
                // Release the DB connection slot while waiting for Expo delivery receipt
                try {
                    DB::disconnect();
                } catch (\Throwable) {
                    // Continue receipt check even if disconnect notice occurs
                }
                sleep(3);
                $receiptRes = Http::timeout(8)
                    ->acceptJson()
                    ->post(self::EXPO_RECEIPTS_URL, [
                        'ids' => [$ticketId],
                    ]);

                if ($receiptRes->successful()) {
                    $receipt = $receiptRes->json("data.{$ticketId}");
                    if (is_array($receipt) && ($receipt['status'] ?? null) === 'error') {
                        $rMsg = $receipt['message'] ?? 'FCM delivery error';
                        $rCode = $receipt['details']['error'] ?? 'FCM_ERROR';
                        $fcmDetails = $receipt['details']['fcm']['error'] ?? '';
                        if ($rCode === 'DeviceNotRegistered') {
                            self::clearUnregisteredToken($token);
                        }
                        Log::warning("Expo push receipt error [{$rCode}] for token {$token}: {$rMsg} {$fcmDetails}");
                        return [
                            'success' => false,
                            'stage' => 'fcm_receipt',
                            'ticket_id' => $ticketId,
                            'error_code' => $rCode,
                            'error' => "{$rCode}: {$rMsg}" . ($fcmDetails ? " ({$fcmDetails})" : ''),
                        ];
                    }
                }
            }

            Log::info("Push notification delivered to {$token}: {$title}");
            return [
                'success' => true,
                'stage' => 'delivered',
                'ticket_id' => $ticketId,
            ];
        } catch (\Throwable $e) {
            Log::warning("Exception sending push notification: {$e->getMessage()}");
            return [
                'success' => false,
                'stage' => 'exception',
                'error' => $e->getMessage(),
            ];
        }
    }

    /**
     * Send the same push notification to many Expo tokens in batches of 100.
     *
     * @param  array<int, string>  $tokens
     * @return array{total_tokens: int, sent: int, failed: int}
     */
    public static function sendToTokensBatch(
        array $tokens,
        string $title,
        string $body,
        array $data = []
    ): array {
        $validTokens = [];
        foreach ($tokens as $rawToken) {
            $token = trim((string) $rawToken, " \t\n\r\0\x0B\"'");
            if (
                $token !== '' &&
                (str_starts_with($token, 'ExponentPushToken') || str_starts_with($token, 'ExpoPushToken'))
            ) {
                $validTokens[$token] = true;
            }
        }

        $uniqueTokens = array_keys($validTokens);
        $total = count($uniqueTokens);
        $sent = 0;
        $failed = 0;

        if ($total === 0) {
            return [
                'total_tokens' => 0,
                'sent' => 0,
                'failed' => 0,
            ];
        }

        $chunks = array_chunk($uniqueTokens, 100);
        foreach ($chunks as $chunk) {
            $messages = [];
            foreach ($chunk as $token) {
                $messages[] = [
                    'to' => $token,
                    'title' => $title,
                    'body' => $body,
                    'data' => (object) $data,
                    'sound' => 'default',
                    'priority' => 'high',
                    'channelId' => 'default',
                    'badge' => 1,
                ];
            }

            try {
                $response = Http::timeout(15)
                    ->withHeaders([
                        'Accept' => 'application/json',
                        'Accept-Encoding' => 'gzip, deflate',
                        'Content-Type' => 'application/json',
                    ])
                    ->post(self::EXPO_PUSH_URL, $messages);

                if (!$response->successful()) {
                    $failed += count($chunk);
                    Log::warning("Expo batch push failed with HTTP {$response->status()}: " . $response->body());
                    continue;
                }

                $tickets = $response->json('data');
                if (!is_array($tickets)) {
                    $sent += count($chunk);
                    continue;
                }

                foreach ($tickets as $idx => $ticket) {
                    if (($ticket['status'] ?? 'ok') === 'error') {
                        $failed++;
                        if (($ticket['details']['error'] ?? null) === 'DeviceNotRegistered' && isset($chunk[$idx])) {
                            self::clearUnregisteredToken($chunk[$idx]);
                        }
                    } else {
                        $sent++;
                    }
                }
            } catch (\Throwable $e) {
                $failed += count($chunk);
                Log::warning("Expo batch push exception: {$e->getMessage()}");
            }
        }

        return [
            'total_tokens' => $total,
            'sent' => $sent,
            'failed' => $failed,
        ];
    }

    /**
     * Clear stale push_token when Expo confirms the device is no longer registered.
     */
    private static function clearUnregisteredToken(string $token): void
    {
        if (app()->runningUnitTests()) {
            return;
        }

        try {
            User::where('push_token', $token)->update(['push_token' => null]);
        } catch (\Throwable) {
            // Never let token cleanup break push dispatch
        }
    }
}
