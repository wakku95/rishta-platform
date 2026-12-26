<?php

namespace App\Http\Controllers\Api\Requests;

use App\Http\Controllers\Controller;
use App\Http\Resources\RishtaRequestResource;
use App\Models\ProposalMessage;
use App\Models\RishtaRequest;
use App\Models\SystemSetting;
use App\Services\Moderation\ContactInfoDetector;
use App\Services\Notification\PushNotificationService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ProposalMessageController extends Controller
{
    use ApiResponse;

    /**
     * List all proposals for the authenticated user that have Q&A chat messages (for dedicated Chats sub-tab).
     */
    public function activeChats(Request $request): JsonResponse
    {
        $user = $request->user();
        $perPage = min(max((int) $request->input('per_page', 20), 1), 50);

        $query = RishtaRequest::query()
            ->where(function ($q) use ($user) {
                $q->where('sender_id', $user->id)
                  ->orWhere('receiver_id', $user->id);
            })
            ->where(function ($q) use ($user) {
                // Include any proposal that has at least 1 visible message (approved or sent by viewer)
                $q->whereHas('messages', function ($mq) use ($user) {
                    $mq->where('moderation_status', ProposalMessage::STATUS_APPROVED)
                       ->orWhere('sender_id', $user->id);
                });
            })
            ->with(['sender.profile', 'receiver.profile', 'messages'])
            ->withMax('messages', 'created_at')
            ->orderByDesc('messages_max_created_at')
            ->orderByDesc('updated_at');

        $paginator = $query->paginate($perPage);

        foreach ($paginator->items() as $item) {
            $item->checkAndApplyLazyExpiration();
        }

        return response()->json([
            'success' => true,
            'message' => 'Active proposal chats retrieved successfully.',
            'data' => RishtaRequestResource::collection($paginator->items()),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    /**
     * Get the Q&A message thread and remaining message quota for a specific proposal.
     */
    public function index(Request $request, string $request_code): JsonResponse
    {
        $user = $request->user();

        $rishtaRequest = RishtaRequest::with(['sender.profile', 'receiver.profile', 'messages'])
            ->where('request_code', $request_code)
            ->orWhere('id', is_numeric($request_code) ? (int) $request_code : 0)
            ->first();

        if (!$rishtaRequest) {
            return $this->errorResponse('Proposal not found.', [], Response::HTTP_NOT_FOUND, 'REQUEST_NOT_FOUND');
        }

        if ($rishtaRequest->sender_id !== $user->id && $rishtaRequest->receiver_id !== $user->id) {
            return $this->errorResponse('You are not authorized to view messages for this proposal.', [], Response::HTTP_FORBIDDEN, 'UNAUTHORIZED');
        }

        $rishtaRequest->checkAndApplyLazyExpiration();

        // Mark incoming approved messages as read when opening the chat
        ProposalMessage::where('rishta_request_id', $rishtaRequest->id)
            ->where('sender_id', '!=', $user->id)
            ->where('moderation_status', ProposalMessage::STATUS_APPROVED)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        $rishtaRequest->load('messages');

        $visibleMessages = $rishtaRequest->messages
            ->filter(function (ProposalMessage $msg) use ($user) {
                return $msg->moderation_status === ProposalMessage::STATUS_APPROVED
                    || $msg->sender_id === $user->id;
            })
            ->sortBy('created_at')
            ->values()
            ->map(function (ProposalMessage $msg) use ($user) {
                return [
                    'id' => $msg->id,
                    'sender_id' => $msg->sender_id,
                    'is_mine' => $msg->sender_id === $user->id,
                    'message' => $msg->message,
                    'moderation_status' => $msg->moderation_status,
                    'rejection_reason' => $msg->sender_id === $user->id ? $msg->rejection_reason : null,
                    'read_at' => $msg->read_at?->toIso8601String(),
                    'created_at' => $msg->created_at?->toIso8601String(),
                ];
            });

        $summary = self::buildChatSummary($rishtaRequest, $user->id);

        return $this->successResponse([
            'request_code' => $rishtaRequest->request_code,
            'status' => $rishtaRequest->status,
            'admin_status' => $rishtaRequest->admin_status,
            'is_sender' => $rishtaRequest->sender_id === $user->id,
            'chat_summary' => $summary,
            'messages' => $visibleMessages,
        ], 'Proposal messages retrieved successfully.');
    }

    /**
     * Send a pre-acceptance or post-acceptance Q&A message (max 5 per side).
     */
    public function store(Request $request, string $request_code): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'message' => ['required', 'string', 'min:2', 'max:500'],
        ], [
            'message.required' => 'Please enter a message.',
            'message.min' => 'Message must be at least 2 characters.',
            'message.max' => 'Message cannot exceed 500 characters.',
        ]);

        $rishtaRequest = RishtaRequest::with(['sender.profile', 'receiver.profile', 'messages'])
            ->where('request_code', $request_code)
            ->orWhere('id', is_numeric($request_code) ? (int) $request_code : 0)
            ->first();

        if (!$rishtaRequest) {
            return $this->errorResponse('Proposal not found.', [], Response::HTTP_NOT_FOUND, 'REQUEST_NOT_FOUND');
        }

        if ($rishtaRequest->sender_id !== $user->id && $rishtaRequest->receiver_id !== $user->id) {
            return $this->errorResponse('You are not authorized to message on this proposal.', [], Response::HTTP_FORBIDDEN, 'UNAUTHORIZED');
        }

        $rishtaRequest->checkAndApplyLazyExpiration();

        $summary = self::buildChatSummary($rishtaRequest, $user->id);

        if (!$summary['can_send_now']) {
            $reasonMap = [
                'proposal_closed' => 'This proposal is no longer active. Messaging is closed.',
                'proposal_pending_review' => 'Please wait until the initial proposal is reviewed and delivered by Admin before sending messages.',
                'waiting_for_receiver_reply' => 'Please wait for the candidate to send their first reply (or accept your proposal) before sending follow-up messages.',
                'limit_reached' => 'You have used all ' . ProposalMessage::MAX_MESSAGES_PER_SIDE . ' messages on this proposal. Accept the proposal and unlock contact to continue directly.',
            ];
            $msg = $reasonMap[$summary['blocked_reason']] ?? 'Cannot send message on this proposal right now.';
            return $this->errorResponse($msg, ['blocked_reason' => $summary['blocked_reason']], Response::HTTP_UNPROCESSABLE_ENTITY, 'MESSAGE_BLOCKED');
        }

        $cleanText = trim($validated['message']);
        $previousSenderTexts = $rishtaRequest->messages
            ->filter(fn (ProposalMessage $m) => (int) $m->sender_id === (int) $user->id && $m->moderation_status !== ProposalMessage::STATUS_REJECTED)
            ->pluck('message')
            ->all();

        $inspection = ContactInfoDetector::inspect($cleanText, $previousSenderTexts);
        $moderationMode = SystemSetting::getProposalMessageModerationMode();

        $needsReview = ($moderationMode === SystemSetting::MSG_MODE_REVIEW_ALL) || $inspection['flagged'];

        $proposalMessage = ProposalMessage::create([
            'rishta_request_id' => $rishtaRequest->id,
            'sender_id' => $user->id,
            'message' => $cleanText,
            'moderation_status' => $needsReview ? ProposalMessage::STATUS_PENDING : ProposalMessage::STATUS_APPROVED,
            'flag_reason' => $inspection['reason_summary'],
        ]);

        // Push Notification ONLY (no email spam!) when message is delivered immediately
        if (!$needsReview) {
            $recipient = $rishtaRequest->sender_id === $user->id
                ? $rishtaRequest->receiver
                : $rishtaRequest->sender;

            if ($recipient) {
                $senderCode = $user->profile?->profile_code ? "#{$user->profile->profile_code}" : 'a candidate';
                PushNotificationService::sendToUser(
                    $recipient,
                    'New Proposal Message 💬',
                    "You received a reply from {$senderCode} on Proposal #{$rishtaRequest->request_code}.",
                    [
                        'action' => 'proposal_message',
                        'screen' => 'Proposals',
                        'type' => 'proposal_message',
                        'request_code' => $rishtaRequest->request_code,
                    ]
                );
            }
        }

        $rishtaRequest->load('messages');
        $updatedSummary = self::buildChatSummary($rishtaRequest, $user->id);

        return $this->successResponse([
            'message_item' => [
                'id' => $proposalMessage->id,
                'sender_id' => $proposalMessage->sender_id,
                'is_mine' => true,
                'message' => $proposalMessage->message,
                'moderation_status' => $proposalMessage->moderation_status,
                'rejection_reason' => null,
                'read_at' => null,
                'created_at' => $proposalMessage->created_at?->toIso8601String(),
            ],
            'pending_review' => $needsReview,
            'flagged' => $inspection['flagged'],
            'chat_summary' => $updatedSummary,
        ], $needsReview
            ? 'Your message was held for quick Admin review before delivery (contact details or social links cannot be shared before Contact Unlock).'
            : 'Message sent successfully!',
            Response::HTTP_CREATED
        );
    }

    /**
     * Compute consistent per-side quota, unread badge, and anti-spam send rules.
     *
     * @return array<string, mixed>
     */
    public static function buildChatSummary(RishtaRequest $rishtaRequest, ?int $viewerId): array
    {
        $maxPerSide = ProposalMessage::MAX_MESSAGES_PER_SIDE;

        if (!$viewerId) {
            return [
                'max_per_side' => $maxPerSide,
                'my_sent_count' => 0,
                'my_remaining' => $maxPerSide,
                'other_sent_count' => 0,
                'other_remaining' => $maxPerSide,
                'unread_count' => 0,
                'total_visible_messages' => 0,
                'can_send_now' => false,
                'can_exchange_photos' => false,
                'blocked_reason' => 'unauthorized',
                'last_message_preview' => null,
                'last_message_at' => null,
            ];
        }

        $messages = $rishtaRequest->relationLoaded('messages')
            ? $rishtaRequest->messages
            : $rishtaRequest->messages()->get();

        $isSender = ($rishtaRequest->sender_id === $viewerId);

        // Quota counts approved + pending_review (rejected messages do NOT burn quota!)
        $mySentCount = $messages->filter(function (ProposalMessage $m) use ($viewerId) {
            return $m->sender_id === $viewerId && $m->moderation_status !== ProposalMessage::STATUS_REJECTED;
        })->count();

        $otherApprovedCount = $messages->filter(function (ProposalMessage $m) use ($viewerId) {
            return $m->sender_id !== $viewerId && $m->moderation_status === ProposalMessage::STATUS_APPROVED;
        })->count();

        $otherQuotaCount = $messages->filter(function (ProposalMessage $m) use ($viewerId) {
            return $m->sender_id !== $viewerId && $m->moderation_status !== ProposalMessage::STATUS_REJECTED;
        })->count();

        $unreadCount = $messages->filter(function (ProposalMessage $m) use ($viewerId) {
            return $m->sender_id !== $viewerId
                && $m->moderation_status === ProposalMessage::STATUS_APPROVED
                && $m->read_at === null;
        })->count();

        $visibleMessages = $messages->filter(function (ProposalMessage $m) use ($viewerId) {
            return $m->moderation_status === ProposalMessage::STATUS_APPROVED || $m->sender_id === $viewerId;
        })->sortBy('created_at')->values();

        $lastVisible = $visibleMessages->last();
        $myRemaining = max(0, $maxPerSide - $mySentCount);
        $otherRemaining = max(0, $maxPerSide - $otherQuotaCount);

        $isOpenStatus = in_array($rishtaRequest->status, [
            RishtaRequest::STATUS_PENDING,
            RishtaRequest::STATUS_ACCEPTED,
        ], true);

        $adminStatus = $rishtaRequest->admin_status ?? RishtaRequest::ADMIN_STATUS_APPROVED;
        $initialPendingAdmin = ($rishtaRequest->status === RishtaRequest::STATUS_PENDING
            && $adminStatus !== RishtaRequest::ADMIN_STATUS_APPROVED);

        $canSendNow = true;
        $blockedReason = null;

        if (!$isOpenStatus) {
            $canSendNow = false;
            $blockedReason = 'proposal_closed';
        } elseif ($initialPendingAdmin) {
            $canSendNow = false;
            $blockedReason = 'proposal_pending_review';
        } elseif ($myRemaining <= 0) {
            $canSendNow = false;
            $blockedReason = 'limit_reached';
        } elseif (
            $isSender
            && $rishtaRequest->status === RishtaRequest::STATUS_PENDING
            && $otherApprovedCount === 0
        ) {
            // Anti-spam lock: Sender waits until Receiver replies at least once (or accepts proposal)
            $canSendNow = false;
            $blockedReason = 'waiting_for_receiver_reply';
        }

        return [
            'max_per_side' => $maxPerSide,
            'my_sent_count' => $mySentCount,
            'my_remaining' => $myRemaining,
            'other_sent_count' => $otherApprovedCount,
            'other_remaining' => $otherRemaining,
            'unread_count' => $unreadCount,
            'total_visible_messages' => $visibleMessages->count(),
            'can_send_now' => $canSendNow,
            'can_exchange_photos' => $rishtaRequest->canExchangePhotos(),
            'blocked_reason' => $blockedReason,
            'last_message_preview' => $lastVisible ? mb_strimwidth($lastVisible->message, 0, 90, '...') : null,
            'last_message_at' => $lastVisible?->created_at?->toIso8601String(),
        ];
    }
}
