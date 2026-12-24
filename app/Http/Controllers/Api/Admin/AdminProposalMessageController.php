<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ProposalMessage;
use App\Models\RishtaRequest;
use App\Models\SystemSetting;
use App\Services\Notification\PushNotificationService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AdminProposalMessageController extends Controller
{
    use ApiResponse;

    /**
     * Paginated list of proposal Q&A messages with status filters, search, and live moderation mode.
     */
    public function index(Request $request): JsonResponse
    {
        $query = ProposalMessage::query()
            ->with([
                'sender:id,name,email',
                'sender.profile:id,user_id,profile_code,gender,city',
                'rishtaRequest:id,request_code,sender_id,receiver_id,status,sender_questions',
                'rishtaRequest.sender:id,name,email',
                'rishtaRequest.sender.profile:id,user_id,profile_code,gender,city',
                'rishtaRequest.receiver:id,name,email',
                'rishtaRequest.receiver.profile:id,user_id,profile_code,gender,city',
                'reviewer:id,name',
            ]);

        $status = $request->input('status', 'pending_review');
        if ($status && $status !== 'all' && in_array($status, [
            ProposalMessage::STATUS_PENDING,
            ProposalMessage::STATUS_APPROVED,
            ProposalMessage::STATUS_REJECTED,
        ], true)) {
            $query->where('moderation_status', $status);
        }

        if ($request->boolean('flagged_only')) {
            $query->whereNotNull('flag_reason');
        }

        if ($search = trim((string) $request->input('search', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('message', 'like', "%{$search}%")
                  ->orWhere('flag_reason', 'like', "%{$search}%")
                  ->orWhereHas('sender', fn ($sq) => $sq->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"))
                  ->orWhereHas('sender.profile', fn ($pq) => $pq->where('profile_code', 'like', "%{$search}%"))
                  ->orWhereHas('rishtaRequest', fn ($rq) => $rq->where('request_code', 'like', "%{$search}%"))
                  ->orWhereHas('rishtaRequest.sender', fn ($sq) => $sq->where('name', 'like', "%{$search}%"))
                  ->orWhereHas('rishtaRequest.sender.profile', fn ($pq) => $pq->where('profile_code', 'like', "%{$search}%"))
                  ->orWhereHas('rishtaRequest.receiver', fn ($sq) => $sq->where('name', 'like', "%{$search}%"))
                  ->orWhereHas('rishtaRequest.receiver.profile', fn ($pq) => $pq->where('profile_code', 'like', "%{$search}%"));
            });
        }

        $perPage = min(max((int) $request->input('per_page', 20), 1), 50);
        $messages = $query->latest()->paginate($perPage);

        $closedStatuses = [
            RishtaRequest::STATUS_DECLINED,
            RishtaRequest::STATUS_CANCELLED,
            RishtaRequest::STATUS_EXPIRED,
        ];

        $purgeableOld60d = ProposalMessage::where('created_at', '<', now()->subDays(60))
            ->where(function ($q) use ($closedStatuses) {
                $q->where('moderation_status', ProposalMessage::STATUS_REJECTED)
                  ->orWhereDoesntHave('rishtaRequest')
                  ->orWhereHas('rishtaRequest', fn ($rq) => $rq->whereIn('status', $closedStatuses));
            })
            ->count();

        return $this->successResponse([
            'messages' => $messages,
            'moderation_mode' => SystemSetting::getProposalMessageModerationMode(),
            'counts' => [
                'pending_review' => ProposalMessage::where('moderation_status', ProposalMessage::STATUS_PENDING)->count(),
                'flagged_pending' => ProposalMessage::where('moderation_status', ProposalMessage::STATUS_PENDING)->whereNotNull('flag_reason')->count(),
                'approved' => ProposalMessage::where('moderation_status', ProposalMessage::STATUS_APPROVED)->count(),
                'rejected' => ProposalMessage::where('moderation_status', ProposalMessage::STATUS_REJECTED)->count(),
                'purgeable_old_60d' => $purgeableOld60d,
            ],
        ], 'Proposal messages retrieved.');
    }

    /**
     * Toggle proposal message moderation mode: smart_filter | review_all.
     */
    public function updateSettings(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'moderation_mode' => ['required', 'string', 'in:smart_filter,review_all'],
        ]);

        SystemSetting::setValue(
            SystemSetting::KEY_PROPOSAL_MSG_MODERATION_MODE,
            $validated['moderation_mode'],
            $request->user()?->id
        );

        return $this->successResponse([
            'moderation_mode' => SystemSetting::getProposalMessageModerationMode(),
        ], $validated['moderation_mode'] === 'smart_filter'
            ? 'Switched to Smart Filter Mode (only flagged/suspicious messages go to Admin review).'
            : 'Switched to Strict Review Mode (ALL proposal messages require Admin approval).');
    }

    /**
     * Approve (and optionally edit/sanitize) a pending proposal message and push-notify recipient.
     */
    public function approve(Request $request, int $id): JsonResponse
    {
        $msg = ProposalMessage::with(['rishtaRequest.sender.profile', 'rishtaRequest.receiver.profile', 'sender.profile'])->find($id);
        if (!$msg) {
            return $this->errorResponse('Message not found.', [], Response::HTTP_NOT_FOUND, 'MESSAGE_NOT_FOUND');
        }

        $validated = $request->validate([
            'message' => ['nullable', 'string', 'min:2', 'max:500'],
        ]);

        $wasAlreadyApproved = ($msg->moderation_status === ProposalMessage::STATUS_APPROVED);

        if (!empty($validated['message'])) {
            $msg->message = trim($validated['message']);
        }

        $msg->moderation_status = ProposalMessage::STATUS_APPROVED;
        $msg->reviewed_by = $request->user()?->id;
        $msg->reviewed_at = now();
        $msg->rejection_reason = null;
        $msg->save();

        // Push notification ONLY to the recipient when approved
        if (!$wasAlreadyApproved && $msg->rishtaRequest) {
            $req = $msg->rishtaRequest;
            $recipient = ($req->sender_id === $msg->sender_id) ? $req->receiver : $req->sender;
            if ($recipient) {
                $senderCode = $msg->sender?->profile?->profile_code ? "#{$msg->sender->profile->profile_code}" : 'a candidate';
                PushNotificationService::sendToUser(
                    $recipient,
                    'New Proposal Message 💬',
                    "You received a reply from {$senderCode} on Proposal #{$req->request_code}.",
                    [
                        'action' => 'proposal_message',
                        'screen' => 'Proposals',
                        'type' => 'proposal_message',
                        'request_code' => $req->request_code,
                    ]
                );
            }
        }

        return $this->successResponse($msg->fresh(), 'Proposal message approved and delivered.');
    }

    /**
     * Reject a pending proposal message (does NOT consume sender's 5-message quota).
     */
    public function reject(Request $request, int $id): JsonResponse
    {
        $msg = ProposalMessage::with(['rishtaRequest', 'sender'])->find($id);
        if (!$msg) {
            return $this->errorResponse('Message not found.', [], Response::HTTP_NOT_FOUND, 'MESSAGE_NOT_FOUND');
        }

        $validated = $request->validate([
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        $msg->moderation_status = ProposalMessage::STATUS_REJECTED;
        $msg->reviewed_by = $request->user()?->id;
        $msg->reviewed_at = now();
        $msg->rejection_reason = trim((string) ($validated['reason'] ?? ''))
            ?: 'Message rejected because sharing phone numbers, social handles, or direct contact info is not permitted before Contact Unlock.';
        $msg->save();

        // Optional Push notification to sender so they know why it wasn't delivered
        if ($msg->sender && $msg->rishtaRequest) {
            PushNotificationService::sendToUser(
                $msg->sender,
                'Proposal Message Not Delivered',
                "A message on Proposal #{$msg->rishtaRequest->request_code} was rejected by moderation. Your message slot was restored.",
                [
                    'action' => 'proposal_message_rejected',
                    'screen' => 'Proposals',
                    'type' => 'proposal_message_rejected',
                    'request_code' => $msg->rishtaRequest->request_code,
                ]
            );
        }

        return $this->successResponse($msg->fresh(), 'Proposal message rejected (sender slot restored).');
    }

    /**
     * Permanently delete a single proposal message.
     */
    public function destroy(int $id): JsonResponse
    {
        $msg = ProposalMessage::with('rishtaRequest:id,status,request_code')->find($id);
        if (!$msg) {
            return $this->errorResponse('Message not found.', [], Response::HTTP_NOT_FOUND, 'MESSAGE_NOT_FOUND');
        }

        $isActiveProposal = $msg->rishtaRequest && in_array($msg->rishtaRequest->status, [
            RishtaRequest::STATUS_PENDING,
            RishtaRequest::STATUS_ACCEPTED,
        ], true);
        $restoredSlot = $isActiveProposal && $msg->moderation_status !== ProposalMessage::STATUS_REJECTED;

        $msg->delete();

        return $this->successResponse([
            'deleted_id' => $id,
            'restored_slot' => $restoredSlot,
        ], $restoredSlot
            ? 'Message deleted (1 message slot restored for sender on this active proposal).'
            : 'Message permanently deleted.');
    }

    /**
     * Safely bulk-delete old messages that are Rejected OR belong to Closed proposals (declined/cancelled/expired).
     * Never deletes active (pending/accepted) approved/pending chat messages.
     */
    public function purgeOld(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'days' => ['nullable', 'integer', 'in:30,60,90,180'],
        ]);

        $days = (int) ($validated['days'] ?? 60);
        $cutoff = now()->subDays($days);
        $closedStatuses = [
            RishtaRequest::STATUS_DECLINED,
            RishtaRequest::STATUS_CANCELLED,
            RishtaRequest::STATUS_EXPIRED,
        ];

        $deletedCount = ProposalMessage::where('created_at', '<', $cutoff)
            ->where(function ($q) use ($closedStatuses) {
                $q->where('moderation_status', ProposalMessage::STATUS_REJECTED)
                  ->orWhereDoesntHave('rishtaRequest')
                  ->orWhereHas('rishtaRequest', fn ($rq) => $rq->whereIn('status', $closedStatuses));
            })
            ->delete();

        return $this->successResponse([
            'deleted_count' => $deletedCount,
            'days' => $days,
        ], $deletedCount > 0
            ? "Safely deleted {$deletedCount} old message(s) older than {$days} days (active chats untouched)."
            : "No eligible old messages found older than {$days} days (active chats are protected).");
    }
}
