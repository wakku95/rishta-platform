<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Models\CommunicationLog;
use App\Models\Profile;
use App\Models\User;
use App\Services\Notification\PushNotificationService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AdminPushNotificationController extends Controller
{
    use ApiResponse;

    /**
     * Search candidate profiles to target for direct push notifications.
     */
    public function searchCandidate(Request $request): JsonResponse
    {
        $query = trim((string) $request->input('query', ''));

        if (strlen($query) < 2) {
            return $this->successResponse([], 'Please provide at least 2 characters to search.');
        }

        $candidates = Profile::query()
            ->with(['user', 'user.verifications'])
            ->where(function ($q) use ($query) {
                $q->where('profile_code', 'LIKE', "%{$query}%")
                  ->orWhere('city', 'LIKE', "%{$query}%")
                  ->orWhereHas('user', function ($uq) use ($query) {
                      $uq->where('email', 'LIKE', "%{$query}%")
                         ->orWhere('phone', 'LIKE', "%{$query}%")
                         ->orWhere('name', 'LIKE', "%{$query}%");
                  });
            })
            ->limit(10)
            ->get()
            ->map(function ($profile) {
                $user = $profile->user;
                $hasPushToken = !empty($user?->push_token);
                $maskedToken = null;

                if ($hasPushToken) {
                    $token = $user->push_token;
                    $len = strlen($token);
                    $maskedToken = $len > 24 
                        ? substr($token, 0, 18) . '...' . substr($token, -6)
                        : $token;
                }

                $pendingProposals = \App\Models\RishtaRequest::where('receiver_id', $user?->id)
                    ->where('status', 'pending')
                    ->count();

                $latestVerification = $user?->latestIdentityVerification();

                return [
                    'profile_id' => $profile->id,
                    'user_id' => $user?->id,
                    'profile_code' => $profile->profile_code,
                    'full_name' => $profile->full_name ?? $user?->name ?? 'Candidate',
                    'email' => $user?->email,
                    'phone' => $user?->phone,
                    'gender' => $profile->gender,
                    'city' => $profile->city,
                    'age' => $profile->age,
                    'has_push_token' => $hasPushToken,
                    'push_token_preview' => $maskedToken,
                    'pending_proposals_count' => $pendingProposals,
                    'verification_status' => $latestVerification?->status ?? 'none',
                ];
            });

        return $this->successResponse($candidates, 'Matching candidates retrieved.');
    }

    /**
     * Dispatch custom push notification to a specific candidate.
     */
    public function sendPush(Request $request): JsonResponse
    {
        $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'title' => ['required', 'string', 'min:3', 'max:100'],
            'message' => ['required', 'string', 'min:5', 'max:500'],
            'target_screen' => ['nullable', 'string', 'in:Proposals,Verification,MyProfile,Matches,Notifications'],
            'target_tab' => ['nullable', 'string', 'max:50'],
        ], [
            'user_id.required' => 'Please select a valid candidate user.',
            'title.required' => 'Notification title is required.',
            'message.required' => 'Notification message body is required.',
        ]);

        $admin = $request->user();
        $targetUser = User::with('profile')->find($request->input('user_id'));

        if (!$targetUser) {
            return $this->errorResponse('Target candidate not found.', [], Response::HTTP_NOT_FOUND);
        }

        $title = trim($request->input('title'));
        $message = trim($request->input('message'));
        $targetScreen = $request->input('target_screen', 'Proposals');
        $targetTab = $request->input('target_tab', 'received');

        // 1. Create personal in-app notice so user also sees it in notifications list
        Announcement::create([
            'user_id' => $targetUser->id,
            'title' => $title,
            'message' => $message,
            'type' => 'info',
            'target_audience' => Announcement::AUDIENCE_PERSONAL,
            'created_by' => $admin->id,
        ]);

        $pushDelivered = false;
        $statusNote = '';

        // 2. Dispatch push notification if device token is registered
        $diag = null;
        if (!empty($targetUser->push_token)) {
            $diag = PushNotificationService::sendWithDiagnostics(
                $targetUser->push_token,
                $title,
                $message,
                [
                    'action' => 'admin_direct',
                    'screen' => $targetScreen,
                    'params' => [
                        'tab' => $targetTab,
                    ],
                ],
                true
            );

            $pushDelivered = $diag['success'];
            $statusNote = $pushDelivered
                ? 'Mobile push notification delivered instantly to device.'
                : 'Push delivery error: ' . ($diag['error'] ?? 'Unknown error from Expo/FCM.');
        } else {
            $statusNote = 'Candidate has not logged into the mobile app yet, but in-app notification was saved.';
        }

        // 3. Log event into communication audit trail
        CommunicationLog::create([
            'admin_id' => $admin->id,
            'contactable_type' => 'profile',
            'contactable_id' => $targetUser->profile?->id,
            'channel' => 'push',
            'recipient_name' => $targetUser->profile?->full_name ?? $targetUser->name,
            'recipient_contact' => $targetUser->email,
            'subject_or_template' => "{$title} | " . mb_substr($message, 0, 150),
        ]);

        return $this->successResponse([
            'user_id' => $targetUser->id,
            'candidate_name' => $targetUser->profile?->full_name ?? $targetUser->name,
            'push_delivered' => $pushDelivered,
            'has_device_token' => !empty($targetUser->push_token),
            'note' => $statusNote,
        ], 'Notification processed successfully.');
    }

    /**
     * Get live counts of active users and registered mobile push tokens for broadcast.
     */
    public function broadcastStats(): JsonResponse
    {
        $activeUsersCount = User::where('status', '!=', 'suspended')->count();
        $activeDevicesCount = User::where('status', '!=', 'suspended')
            ->whereNotNull('push_token')
            ->where('push_token', '!=', '')
            ->count();

        return $this->successResponse([
            'active_users_count' => $activeUsersCount,
            'active_push_devices_count' => $activeDevicesCount,
        ], 'Broadcast device stats retrieved.');
    }

    /**
     * Broadcast a custom push notification (and optional in-app announcement) to all targeted active users.
     */
    public function broadcastPush(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'min:3', 'max:100'],
            'message' => ['required', 'string', 'min:5', 'max:500'],
            'target_audience' => ['nullable', 'string', 'in:all,missing_phone,unverified_cnic,gender_male,gender_female'],
            'target_screen' => ['nullable', 'string', 'in:PlayStore,Alerts,Matches,MyProfile,Proposals,Verification'],
            'action_url' => ['nullable', 'url', 'max:255'],
            'action_label' => ['nullable', 'string', 'max:60'],
            'save_announcement' => ['nullable', 'boolean'],
        ], [
            'title.required' => 'Notification title is required.',
            'message.required' => 'Notification message body is required.',
            'action_url.url' => 'Action URL must be a valid https:// link.',
        ]);

        $admin = $request->user();
        $title = trim($validated['title']);
        $message = trim($validated['message']);
        $audience = $validated['target_audience'] ?? Announcement::AUDIENCE_ALL;
        $targetScreen = $validated['target_screen'] ?? 'Alerts';
        $actionUrl = !empty($validated['action_url']) ? trim($validated['action_url']) : null;
        $actionLabel = !empty($validated['action_label']) ? trim($validated['action_label']) : null;
        $saveAnnouncement = $validated['save_announcement'] ?? true;

        // 1. Save in-app broadcast announcement so users without notifications or older app versions see the button
        if ($saveAnnouncement) {
            Announcement::create([
                'title' => $title,
                'message' => $message,
                'type' => 'info',
                'target_audience' => $audience,
                'action_url' => $actionUrl,
                'action_label' => $actionLabel ?: ($actionUrl ? 'Open Link' : null),
                'created_by' => $admin->id,
            ]);
        }

        // 2. Query matching active (non-suspended) users with registered push tokens
        $usersQuery = User::query()
            ->where('status', '!=', 'suspended')
            ->whereNotNull('push_token')
            ->where('push_token', '!=', '');

        if ($audience === Announcement::AUDIENCE_MISSING_PHONE) {
            $usersQuery->where(function ($q) {
                $q->whereNull('phone')->orWhere('phone', '');
            });
        } elseif ($audience === Announcement::AUDIENCE_GENDER_MALE) {
            $usersQuery->whereHas('profile', function ($q) {
                $q->where('gender', 'male');
            });
        } elseif ($audience === Announcement::AUDIENCE_GENDER_FEMALE) {
            $usersQuery->whereHas('profile', function ($q) {
                $q->where('gender', 'female');
            });
        }

        if ($audience === Announcement::AUDIENCE_UNVERIFIED_CNIC) {
            $tokens = $usersQuery
                ->with(['profile', 'verifications'])
                ->get()
                ->filter(fn (User $u) => !$u->isIdentityVerified())
                ->pluck('push_token')
                ->all();
        } else {
            $tokens = $usersQuery->pluck('push_token')->all();
        }

        // Map target screen cleanly to existing mobile Stack/Tab routes
        $resolvedScreen = 'MainTabs';
        $resolvedParams = ['screen' => 'Alerts'];
        if ($targetScreen === 'Matches') {
            $resolvedParams = ['screen' => 'Matches'];
        } elseif ($targetScreen === 'MyProfile') {
            $resolvedParams = ['screen' => 'Profile'];
        } elseif ($targetScreen === 'Proposals') {
            $resolvedParams = ['screen' => 'Proposals'];
        } elseif ($targetScreen === 'Verification') {
            $resolvedScreen = 'Verification';
            $resolvedParams = [];
        }

        $pushData = [
            'action' => ($targetScreen === 'PlayStore' && $actionUrl) ? 'open_url' : 'admin_broadcast',
            'url' => $actionUrl,
            'screen' => $resolvedScreen,
            'params' => $resolvedParams,
        ];

        $batchResult = PushNotificationService::sendToTokensBatch(
            $tokens,
            $title,
            $message,
            $pushData
        );

        // 3. Log broadcast event in communication audit history
        CommunicationLog::create([
            'admin_id' => $admin->id,
            'contactable_type' => 'broadcast',
            'contactable_id' => null,
            'channel' => 'push',
            'recipient_name' => "Broadcast ({$batchResult['sent']}/{$batchResult['total_tokens']} devices)",
            'recipient_contact' => "Audience: {$audience}",
            'subject_or_template' => "{$title} | " . mb_substr($message, 0, 150),
        ]);

        return $this->successResponse([
            'audience' => $audience,
            'total_tokens' => $batchResult['total_tokens'],
            'sent' => $batchResult['sent'],
            'failed' => $batchResult['failed'],
            'announcement_saved' => (bool) $saveAnnouncement,
        ], "Broadcast processed: {$batchResult['sent']} of {$batchResult['total_tokens']} mobile devices notified.");
    }

    /**
     * Get recent push notifications audit log.
     */
    public function logs(Request $request): JsonResponse
    {
        $logs = CommunicationLog::query()
            ->with(['admin:id,name,email'])
            ->where('channel', 'push')
            ->latest()
            ->paginate(15);

        return $this->successResponse($logs, 'Push notification audit logs retrieved.');
    }
}
