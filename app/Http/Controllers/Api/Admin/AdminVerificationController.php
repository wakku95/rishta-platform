<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ProfileVerification;
use App\Services\Credits\CreditAndCnicService;
use App\Services\Verification\VerificationService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use InvalidArgumentException;
use RuntimeException;
use Symfony\Component\HttpFoundation\Response;

class AdminVerificationController extends Controller
{
    use ApiResponse;

    protected VerificationService $service;

    public function __construct(VerificationService $service)
    {
        $this->service = $service;
    }

    /**
     * List paginated verification requests with status/type filters.
     */
    public function index(Request $request): JsonResponse
    {
        $query = ProfileVerification::query()
            ->with([
                'user:id,name,email,status,unlock_credits',
                'user.profile:id,user_id,profile_code,gender,city,date_of_birth,education,managed_by',
                'user.cnicRecord:id,user_id,holder_type,guardian_relation,cnic_masked,free_credit_granted_at',
                'user.cnicRecords:id,user_id,holder_type,guardian_relation,cnic_masked,free_credit_granted_at',
                'reviewer:id,name,email',
            ]);

        if ($type = $request->input('type')) {
            if (in_array($type, [ProfileVerification::TYPE_IDENTITY, ProfileVerification::TYPE_EDUCATION])) {
                $query->where('type', $type);
            }
        }

        if ($status = $request->input('status')) {
            if (in_array($status, [ProfileVerification::STATUS_PENDING, ProfileVerification::STATUS_APPROVED, ProfileVerification::STATUS_REJECTED])) {
                $query->where('status', $status);
            }
        }

        if ($search = $request->input('search')) {
            $query->whereHas('user', function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        $perPage = min((int) $request->input('per_page', 15), 50);
        $verifications = $query->latest('submitted_at')->paginate($perPage);

        $verifications->getCollection()->each(function (ProfileVerification $item) {
            if ($item->user && !$item->user->cnicRecord && $item->user->cnicRecords->isNotEmpty()) {
                $item->user->setRelation('cnicRecord', $item->user->cnicRecords->first());
            }
        });

        return $this->successResponse($verifications, 'Verification requests retrieved.');
    }

    /**
     * Get specific verification detail with user context.
     */
    public function show(int $id): JsonResponse
    {
        $verification = ProfileVerification::with([
            'user',
            'user.profile',
            'user.cnicRecord',
            'user.cnicRecords',
            'reviewer:id,name,email',
        ])->find($id);

        if (!$verification) {
            return $this->errorResponse('Verification request not found.', [], Response::HTTP_NOT_FOUND, 'VERIFICATION_NOT_FOUND');
        }

        if ($verification->user && !$verification->user->cnicRecord && $verification->user->cnicRecords->isNotEmpty()) {
            $verification->user->setRelation('cnicRecord', $verification->user->cnicRecords->first());
        }

        return $this->successResponse($verification, 'Verification detail retrieved.');
    }

    /**
     * Securely stream private document file to authorized admin.
     */
    public function viewDocument(Request $request, int $id, string $side = 'front')
    {
        $verification = ProfileVerification::find($id);

        if (!$verification) {
            return response()->json([
                'success' => false,
                'message' => 'Verification record not found.',
                'error_code' => 'VERIFICATION_NOT_FOUND',
            ], Response::HTTP_NOT_FOUND);
        }

        $path = match ($side) {
            'back' => $verification->document_back_path,
            'selfie' => $verification->live_selfie_path,
            default => $verification->document_front_path,
        };

        if (!$path || !Storage::disk('local')->exists($path)) {
            return response()->json([
                'success' => false,
                'message' => 'Document file not found or has been deleted.',
                'error_code' => 'FILE_NOT_FOUND',
            ], Response::HTTP_NOT_FOUND);
        }

        $mimeType = Storage::disk('local')->mimeType($path) ?: 'application/octet-stream';

        return Storage::disk('local')->response($path, null, [
            'Content-Type' => $mimeType,
            'Content-Disposition' => 'inline',
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'no-store, no-cache, must-revalidate, private',
        ]);
    }

    /**
     * Approve verification request (optionally saving CNIC number and granting eligible free credit).
     */
    public function approve(Request $request, int $id, CreditAndCnicService $creditService): JsonResponse
    {
        $verification = ProfileVerification::with('user.profile')->find($id);

        if (!$verification) {
            return $this->errorResponse('Verification request not found.', [], Response::HTTP_NOT_FOUND, 'VERIFICATION_NOT_FOUND');
        }

        $validated = $request->validate([
            'cnic_number' => ['nullable', 'string', 'max:30'],
            'allow_relink_deleted' => ['nullable', 'boolean'],
            'allow_guardian_multi_link' => ['nullable', 'boolean'],
        ]);

        $cnicResult = null;
        $rawCnic = trim((string) ($validated['cnic_number'] ?? ''));

        if ($rawCnic !== '' && $verification->type === ProfileVerification::TYPE_IDENTITY && $verification->user) {
            $holderType = $verification->holder_type ?: ProfileVerification::HOLDER_CANDIDATE;
            $guardianRelation = $verification->guardian_relation;
            $cnicNote = $holderType === ProfileVerification::HOLDER_GUARDIAN
                ? 'Guardian CNIC (' . ucfirst($guardianRelation ?: 'Family') . ') — saved during identity verification approval'
                : 'Saved during identity verification approval';

            try {
                $cnicResult = $creditService->saveOrLinkCnic(
                    $verification->user,
                    $rawCnic,
                    $request->user(),
                    (bool) ($validated['allow_relink_deleted'] ?? false),
                    $cnicNote,
                    true,
                    $holderType,
                    $guardianRelation,
                    (bool) ($validated['allow_guardian_multi_link'] ?? false)
                );
            } catch (InvalidArgumentException $e) {
                return $this->errorResponse($e->getMessage(), [], Response::HTTP_UNPROCESSABLE_ENTITY, 'INVALID_CNIC');
            } catch (RuntimeException $e) {
                $raw = $e->getMessage();
                $code = 'DUPLICATE_CNIC_ACTIVE_USER';
                if (str_contains($raw, 'DUPLICATE_CNIC_DELETED_USER')) {
                    $code = 'DUPLICATE_CNIC_DELETED_USER';
                } elseif (str_contains($raw, 'DUPLICATE_CNIC_GUARDIAN_LINKABLE')) {
                    $code = 'DUPLICATE_CNIC_GUARDIAN_LINKABLE';
                } elseif (str_contains($raw, 'DUPLICATE_CNIC_GUARDIAN_LIMIT')) {
                    $code = 'DUPLICATE_CNIC_GUARDIAN_LIMIT';
                }
                $cleanMessage = preg_replace('/^[A-Z0-9_]+:\s*/', '', $raw) ?? $raw;
                return $this->errorResponse($cleanMessage, [], Response::HTTP_UNPROCESSABLE_ENTITY, $code);
            }
        }

        $this->service->approve($verification, $request->user());

        // Ensure Guardian-verified profiles cannot remain marked as managed_by = 'myself'
        if (
            $verification->type === ProfileVerification::TYPE_IDENTITY &&
            $verification->isGuardianHolder() &&
            $verification->user?->profile &&
            $verification->user->profile->managed_by === 'myself'
        ) {
            $mappedManagedBy = match ($verification->guardian_relation) {
                'father', 'mother' => 'parent',
                'brother', 'sister' => 'sibling',
                default => 'guardian',
            };
            $verification->user->profile->update(['managed_by' => $mappedManagedBy]);
        }

        $bonusNote = '';
        if ($cnicResult) {
            if ($cnicResult['bonus_granted']) {
                $bonusNote = " CNIC saved & +{$cnicResult['bonus_amount']} free credit granted.";
            } elseif (!empty($cnicResult['guardian_multi_linked'])) {
                $bonusNote = " Linked to existing Guardian CNIC ({$cnicResult['linked_users_count']} profiles on this CNIC; no duplicate free credit).";
            } else {
                $bonusNote = ' CNIC saved.';
            }
        }

        return $this->successResponse([
            'id' => $verification->id,
            'status' => $verification->status,
            'reviewed_at' => $verification->reviewed_at?->toIso8601String(),
            'cnic_masked' => $cnicResult['record']->cnic_masked ?? null,
            'bonus_granted' => $cnicResult['bonus_granted'] ?? false,
            'bonus_amount' => $cnicResult['bonus_amount'] ?? 0,
            'guardian_multi_linked' => $cnicResult['guardian_multi_linked'] ?? false,
            'linked_users_count' => $cnicResult['linked_users_count'] ?? null,
        ], 'Verification request approved successfully.' . $bonusNote);
    }

    /**
     * Reject verification request with reason.
     */
    public function reject(Request $request, int $id): JsonResponse
    {
        $request->validate([
            'reason' => 'required|string|min:5|max:1000',
        ], [
            'reason.required' => 'Please provide a reason explaining why the verification was rejected.',
            'reason.min' => 'Rejection reason must be at least 5 characters.',
        ]);

        $verification = ProfileVerification::find($id);

        if (!$verification) {
            return $this->errorResponse('Verification request not found.', [], Response::HTTP_NOT_FOUND, 'VERIFICATION_NOT_FOUND');
        }

        $this->service->reject($verification, $request->user(), $request->input('reason'));

        return $this->successResponse([
            'id' => $verification->id,
            'status' => $verification->status,
            'reviewed_at' => $verification->reviewed_at?->toIso8601String(),
            'rejection_reason' => $verification->rejection_reason,
        ], 'Verification request marked as rejected.');
    }

    /**
     * Purge physical document files for approved verifications older than specified days.
     */
    public function purge(Request $request): JsonResponse
    {
        if (!$request->user()?->isAdmin()) {
            return $this->errorResponse('Only Super Admin can purge documents.', [], Response::HTTP_FORBIDDEN);
        }

        $request->validate([
            'days' => 'nullable|integer|min:0|max:365',
        ]);

        $days = (int) $request->input('days', 30);
        $result = $this->service->purgeApprovedDocuments($days);

        $message = $days === 0
            ? "Purged {$result['freed_files']} physical files across {$result['purged_records']} approved verification records."
            : "Purged {$result['freed_files']} physical files for approved verifications older than {$days} days ({$result['purged_records']} records updated).";

        return $this->successResponse($result, $message);
    }

    /**
     * Admin: Delete a verification request and its stored files safely.
     */
    public function destroy(Request $request, int $id): JsonResponse
    {
        if (!$request->user()?->isAdmin()) {
            return $this->errorResponse('Only Super Admin can delete verification requests.', [], Response::HTTP_FORBIDDEN);
        }

        $verification = ProfileVerification::find($id);

        if (!$verification) {
            return $this->errorResponse('Verification request not found.', [], Response::HTTP_NOT_FOUND, 'VERIFICATION_NOT_FOUND');
        }

        $verification->deleteStoredDocuments();
        $verification->delete();

        return $this->successResponse(null, 'Verification request deleted successfully.');
    }
}
