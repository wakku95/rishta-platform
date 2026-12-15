<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\CnicRecord;
use App\Models\CreditTransaction;
use App\Models\SystemSetting;
use App\Models\User;
use App\Services\Credits\CreditAndCnicService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use InvalidArgumentException;
use RuntimeException;
use Symfony\Component\HttpFoundation\Response;

class AdminCreditController extends Controller
{
    use ApiResponse;

    public function __construct(
        protected CreditAndCnicService $creditService
    ) {}

    /**
     * Get free CNIC credit policy settings and live eligibility stats.
     */
    public function settings(): JsonResponse
    {
        $config = SystemSetting::getFreeCnicCreditConfig();

        $eligibleFemaleCount = User::query()
            ->where('status', '!=', 'suspended')
            ->where('role', User::ROLE_USER)
            ->where('unlock_credits', 0)
            ->whereHas('cnicRecord', fn ($q) => $q->whereNull('free_credit_granted_at'))
            ->whereHas('profile', fn ($q) => $q->where('gender', 'female'))
            ->count();

        $eligibleAllCount = User::query()
            ->where('status', '!=', 'suspended')
            ->where('role', User::ROLE_USER)
            ->where('unlock_credits', 0)
            ->whereHas('cnicRecord', fn ($q) => $q->whereNull('free_credit_granted_at'))
            ->count();

        return $this->successResponse([
            'free_cnic_credit_mode' => $config['mode'],
            'free_cnic_credit_amount' => $config['amount'],
            'stats' => [
                'eligible_female_cnic_zero_credits' => $eligibleFemaleCount,
                'eligible_all_cnic_zero_credits' => $eligibleAllCount,
                'total_cnic_records' => CnicRecord::count(),
                'deleted_cnic_records' => CnicRecord::whereNull('user_id')->count(),
                'total_active_credits' => (int) User::where('role', User::ROLE_USER)->sum('unlock_credits'),
            ],
        ], 'Credit settings retrieved.');
    }

    /**
     * Update free CNIC verification credit policy (off | female_only | all).
     */
    public function updateSettings(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'free_cnic_credit_mode' => ['required', 'string', 'in:off,female_only,all'],
            'free_cnic_credit_amount' => ['nullable', 'integer', 'min:0', 'max:10'],
        ]);

        $adminId = $request->user()?->id;

        SystemSetting::setValue(
            SystemSetting::KEY_FREE_CNIC_CREDIT_MODE,
            $validated['free_cnic_credit_mode'],
            $adminId
        );

        if (isset($validated['free_cnic_credit_amount'])) {
            SystemSetting::setValue(
                SystemSetting::KEY_FREE_CNIC_CREDIT_AMOUNT,
                $validated['free_cnic_credit_amount'],
                $adminId
            );
        }

        return $this->successResponse(
            SystemSetting::getFreeCnicCreditConfig(),
            'Free CNIC verification credit setting updated.'
        );
    }

    /**
     * List stored CNIC records (active & deleted accounts) with optional CNIC/user search.
     */
    public function cnicRecords(Request $request): JsonResponse
    {
        $query = CnicRecord::query()
            ->with([
                'user:id,name,email,status,unlock_credits',
                'user.profile:id,user_id,profile_code,gender',
                'addedByAdmin:id,name',
            ]);

        if ($status = $request->input('status')) {
            if ($status === 'active') {
                $query->whereNotNull('user_id');
            } elseif ($status === 'deleted') {
                $query->whereNull('user_id');
            }
        }

        if ($search = trim((string) $request->input('search', ''))) {
            $digits = preg_replace('/\D+/', '', $search) ?? '';
            $query->where(function ($q) use ($search, $digits) {
                if (strlen($digits) === 13) {
                    $q->where('cnic_hash', CnicRecord::hashDigits($digits));
                } else {
                    $q->where('cnic_masked', 'like', "%{$search}%")
                      ->orWhereHas('user', function ($uq) use ($search) {
                          $uq->where('name', 'like', "%{$search}%")
                             ->orWhere('email', 'like', "%{$search}%");
                      })
                      ->orWhereHas('user.profile', function ($pq) use ($search) {
                          $pq->where('profile_code', 'like', "%{$search}%");
                      });
                }
            });
        }

        $perPage = min((int) $request->input('per_page', 15), 50);
        $records = $query->latest()->paginate($perPage);

        $records->getCollection()->transform(function (CnicRecord $rec) {
            return [
                'id' => $rec->id,
                'cnic_masked' => $rec->cnic_masked,
                'cnic_formatted' => $rec->decryptFormatted(),
                'user_id' => $rec->user_id,
                'user' => $rec->user,
                'free_credit_granted_at' => $rec->free_credit_granted_at?->toIso8601String(),
                'last_user_deleted_at' => $rec->last_user_deleted_at?->toIso8601String(),
                'added_by' => $rec->addedByAdmin?->name,
                'notes' => $rec->notes,
                'created_at' => $rec->created_at?->toIso8601String(),
            ];
        });

        return $this->successResponse($records, 'CNIC records retrieved.');
    }

    /**
     * Save or link a CNIC number for an existing user (data entry / backfill).
     */
    public function saveUserCnic(Request $request, int $id): JsonResponse
    {
        $user = User::with('profile')->find($id);
        if (!$user) {
            return $this->errorResponse('User not found.', [], Response::HTTP_NOT_FOUND, 'USER_NOT_FOUND');
        }

        $validated = $request->validate([
            'cnic_number' => ['required', 'string', 'max:30'],
            'allow_relink_deleted' => ['nullable', 'boolean'],
            'grant_eligible_bonus' => ['nullable', 'boolean'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        try {
            $result = $this->creditService->saveOrLinkCnic(
                $user,
                $validated['cnic_number'],
                $request->user(),
                (bool) ($validated['allow_relink_deleted'] ?? false),
                $validated['notes'] ?? null,
                (bool) ($validated['grant_eligible_bonus'] ?? true)
            );
        } catch (InvalidArgumentException $e) {
            return $this->errorResponse($e->getMessage(), [], Response::HTTP_UNPROCESSABLE_ENTITY, 'INVALID_CNIC');
        } catch (RuntimeException $e) {
            $raw = $e->getMessage();
            $code = str_contains($raw, 'DUPLICATE_CNIC_DELETED_USER')
                ? 'DUPLICATE_CNIC_DELETED_USER'
                : 'DUPLICATE_CNIC_ACTIVE_USER';
            $cleanMessage = preg_replace('/^[A-Z0-9_]+:\s*/', '', $raw) ?? $raw;
            return $this->errorResponse($cleanMessage, [], Response::HTTP_UNPROCESSABLE_ENTITY, $code);
        }

        $bonusNote = $result['bonus_granted']
            ? " (+{$result['bonus_amount']} free credit granted)"
            : '';

        return $this->successResponse([
            'cnic_masked' => $result['record']->cnic_masked,
            'bonus_granted' => $result['bonus_granted'],
            'bonus_amount' => $result['bonus_amount'],
            'relinked_from_deleted' => $result['relinked_from_deleted'],
            'unlock_credits' => (int) $user->fresh()->unlock_credits,
        ], "CNIC saved for {$user->name}{$bonusNote}.");
    }

    /**
     * Adjust (grant or deduct) unlock credits for a single user.
     */
    public function adjustUserCredits(Request $request, int $id): JsonResponse
    {
        $user = User::find($id);
        if (!$user) {
            return $this->errorResponse('User not found.', [], Response::HTTP_NOT_FOUND, 'USER_NOT_FOUND');
        }

        $validated = $request->validate([
            'delta' => ['required', 'integer', 'not_in:0', 'min:-50', 'max:100'],
            'reason' => ['nullable', 'string', 'in:admin_grant,admin_deduct,refund,cnic_bonus'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $delta = (int) $validated['delta'];
        $reason = $validated['reason'] ?? ($delta > 0 ? CreditTransaction::REASON_ADMIN_GRANT : CreditTransaction::REASON_ADMIN_DEDUCT);

        try {
            $tx = $this->creditService->adjustCredits(
                $user,
                $delta,
                $reason,
                $request->user(),
                null,
                $validated['notes'] ?? ($delta > 0 ? 'Credits assigned by Admin' : 'Credits adjusted by Admin')
            );
        } catch (InvalidArgumentException $e) {
            return $this->errorResponse($e->getMessage(), [], Response::HTTP_UNPROCESSABLE_ENTITY, 'CREDIT_ADJUST_FAILED');
        }

        return $this->successResponse([
            'user_id' => $user->id,
            'unlock_credits' => $tx->balance_after,
            'transaction' => $tx,
        ], "Updated credits for {$user->name}. New balance: {$tx->balance_after}.");
    }

    /**
     * Bulk assign credits to selected users OR to eligible CNIC users with 0 credits.
     */
    public function bulkGrantCredits(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'mode' => ['required', 'string', 'in:selected,cnic_zero_female,cnic_zero_all'],
            'amount' => ['nullable', 'integer', 'min:1', 'max:100'],
            'user_ids' => ['nullable', 'array'],
            'user_ids.*' => ['integer'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        try {
            $summary = $this->creditService->bulkGrantCredits(
                $request->user(),
                (int) ($validated['amount'] ?? 1),
                $validated['mode'],
                $validated['user_ids'] ?? null,
                $validated['notes'] ?? null
            );
        } catch (InvalidArgumentException $e) {
            return $this->errorResponse($e->getMessage(), [], Response::HTTP_UNPROCESSABLE_ENTITY, 'BULK_GRANT_ERROR');
        }

        return $this->successResponse(
            $summary,
            "Granted {$summary['total_credits_granted']} credit(s) across {$summary['updated_count']} user(s)."
        );
    }
}
