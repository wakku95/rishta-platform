<?php

namespace App\Services\Credits;

use App\Models\CnicRecord;
use App\Models\ContactUnlock;
use App\Models\CreditTransaction;
use App\Models\Payment;
use App\Models\RishtaRequest;
use App\Models\SystemSetting;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;
use RuntimeException;

class CreditAndCnicService
{
    /**
     * Save or link a 13-digit CNIC to a user with duplicate prevention across active & deleted accounts.
     *
     * @return array{record: CnicRecord, bonus_granted: bool, bonus_amount: int, relinked_from_deleted: bool}
     */
    public function saveOrLinkCnic(
        User $user,
        string $rawCnic,
        ?User $admin = null,
        bool $allowRelinkDeleted = false,
        ?string $notes = null,
        bool $grantEligibleBonus = true,
        string $holderType = 'candidate',
        ?string $guardianRelation = null
    ): array {
        $digits = CnicRecord::normalize($rawCnic);
        $hash = CnicRecord::hashDigits($digits);
        $masked = CnicRecord::maskDigits($digits);
        $encrypted = CnicRecord::encryptDigits($digits);
        $safeHolderType = $holderType === 'guardian' ? 'guardian' : 'candidate';
        $safeRelation = $safeHolderType === 'guardian' && $guardianRelation ? strtolower(trim($guardianRelation)) : null;

        return DB::transaction(function () use (
            $user,
            $hash,
            $masked,
            $encrypted,
            $admin,
            $allowRelinkDeleted,
            $notes,
            $grantEligibleBonus,
            $safeHolderType,
            $safeRelation
        ) {
            $lockedUser = User::where('id', $user->id)->with('profile')->lockForUpdate()->firstOrFail();

            $existingByUser = CnicRecord::where('user_id', $lockedUser->id)
                ->where('cnic_hash', '!=', $hash)
                ->lockForUpdate()
                ->first();

            if ($existingByUser) {
                throw new InvalidArgumentException(
                    "This user already has a different CNIC ({$existingByUser->cnic_masked}) saved on file."
                );
            }

            $existingByHash = CnicRecord::where('cnic_hash', $hash)->lockForUpdate()->first();
            $relinkedFromDeleted = false;

            if ($existingByHash) {
                if ($existingByHash->user_id !== null && $existingByHash->user_id !== $lockedUser->id) {
                    $owner = User::find($existingByHash->user_id);
                    $ownerHint = $owner ? "{$owner->name} ({$owner->email})" : "User #{$existingByHash->user_id}";
                    throw new RuntimeException(
                        "DUPLICATE_CNIC_ACTIVE_USER: This CNIC is already registered to {$ownerHint}."
                    );
                }

                if ($existingByHash->user_id === null) {
                    if (!$allowRelinkDeleted) {
                        throw new RuntimeException(
                            'DUPLICATE_CNIC_DELETED_USER: This CNIC belongs to a previously deleted account. Enable "Allow re-linking deleted account CNIC" to proceed (no duplicate free credit will be granted).'
                        );
                    }
                    $relinkedFromDeleted = true;
                }

                $existingByHash->update([
                    'user_id' => $lockedUser->id,
                    'holder_type' => $safeHolderType,
                    'guardian_relation' => $safeRelation,
                    'cnic_encrypted' => $encrypted,
                    'cnic_masked' => $masked,
                    'added_by_admin_id' => $existingByHash->added_by_admin_id ?? $admin?->id,
                    'notes' => $notes !== null ? trim($notes) : $existingByHash->notes,
                ]);
                $record = $existingByHash->fresh();
            } else {
                $record = CnicRecord::create([
                    'cnic_hash' => $hash,
                    'cnic_encrypted' => $encrypted,
                    'cnic_masked' => $masked,
                    'user_id' => $lockedUser->id,
                    'holder_type' => $safeHolderType,
                    'guardian_relation' => $safeRelation,
                    'added_by_admin_id' => $admin?->id,
                    'notes' => $notes ? trim($notes) : null,
                ]);
            }

            $bonusAmount = 0;
            $bonusGranted = false;

            if ($grantEligibleBonus) {
                $bonusAmount = $this->grantEligibleBonusIfApplicable($lockedUser, $record, $admin);
                $bonusGranted = $bonusAmount > 0;
            }

            return [
                'record' => $record->fresh(),
                'bonus_granted' => $bonusGranted,
                'bonus_amount' => $bonusAmount,
                'relinked_from_deleted' => $relinkedFromDeleted,
            ];
        });
    }

    /**
     * Grant free CNIC verification credit if settings allow, user matches audience, and CNIC hasn't claimed before.
     */
    public function grantEligibleBonusIfApplicable(User $user, ?CnicRecord $record = null, ?User $admin = null): int
    {
        $config = SystemSetting::getFreeCnicCreditConfig();
        if ($config['mode'] === SystemSetting::MODE_OFF || $config['amount'] <= 0) {
            return 0;
        }

        $record = $record ?: CnicRecord::where('user_id', $user->id)->lockForUpdate()->first();
        if (!$record || $record->free_credit_granted_at !== null) {
            return 0;
        }

        $user->loadMissing('profile');
        if ($config['mode'] === SystemSetting::MODE_FEMALE_ONLY && $user->profile?->gender !== 'female') {
            return 0;
        }

        $this->adjustCredits(
            $user,
            $config['amount'],
            CreditTransaction::REASON_CNIC_BONUS,
            $admin,
            null,
            'Complimentary credit awarded on CNIC verification'
        );

        $record->update(['free_credit_granted_at' => now()]);

        return $config['amount'];
    }

    /**
     * Atomically add or deduct credits from a user and record a transaction ledger entry.
     */
    public function adjustCredits(
        User $user,
        int $delta,
        string $reason,
        ?User $admin = null,
        ?int $rishtaRequestId = null,
        ?string $notes = null
    ): CreditTransaction {
        if ($delta === 0) {
            throw new InvalidArgumentException('Credit adjustment amount cannot be zero.');
        }

        return DB::transaction(function () use ($user, $delta, $reason, $admin, $rishtaRequestId, $notes) {
            $lockedUser = User::where('id', $user->id)->lockForUpdate()->firstOrFail();
            $currentBalance = (int) ($lockedUser->unlock_credits ?? 0);
            $newBalance = $currentBalance + $delta;

            if ($newBalance < 0) {
                throw new InvalidArgumentException(
                    "Insufficient unlock credits. Current balance is {$currentBalance}."
                );
            }

            $lockedUser->update(['unlock_credits' => $newBalance]);

            return CreditTransaction::create([
                'user_id' => $lockedUser->id,
                'delta' => $delta,
                'balance_after' => $newBalance,
                'reason' => $reason,
                'rishta_request_id' => $rishtaRequestId,
                'admin_id' => $admin?->id,
                'notes' => $notes ? trim($notes) : null,
            ]);
        });
    }

    /**
     * Bulk assign credits either to specific selected user IDs or to all eligible CNIC users with 0 credits.
     *
     * @param  array<int>|null  $userIds
     * @return array{updated_count: int, skipped_count: int, total_credits_granted: int}
     */
    public function bulkGrantCredits(
        User $admin,
        int $amount = 1,
        string $mode = 'selected',
        ?array $userIds = null,
        ?string $notes = null,
        bool $markCnicBonusClaimed = false
    ): array {
        if ($amount < 1 || $amount > 100) {
            throw new InvalidArgumentException('Bulk credit amount must be between 1 and 100.');
        }

        return DB::transaction(function () use ($admin, $amount, $mode, $userIds, $notes, $markCnicBonusClaimed) {
            $query = User::query()
                ->where('status', '!=', 'suspended')
                ->where('role', User::ROLE_USER);

            if ($mode === 'selected') {
                $ids = array_values(array_unique(array_map('intval', $userIds ?? [])));
                if (empty($ids)) {
                    throw new InvalidArgumentException('Please select at least one user.');
                }
                $query->whereIn('id', $ids);
            } elseif (in_array($mode, ['cnic_zero_female', 'cnic_zero_all'], true)) {
                $query->where('unlock_credits', 0)
                    ->whereHas('cnicRecord', function ($q) {
                        $q->whereNull('free_credit_granted_at');
                    });

                if ($mode === 'cnic_zero_female') {
                    $query->whereHas('profile', function ($q) {
                        $q->where('gender', 'female');
                    });
                }
            } else {
                throw new InvalidArgumentException('Invalid bulk grant target mode.');
            }

            $users = $query->with('cnicRecord')->get();
            $updated = 0;
            $skipped = 0;
            $totalGranted = 0;

            foreach ($users as $target) {
                $txReason = in_array($mode, ['cnic_zero_female', 'cnic_zero_all'], true)
                    ? CreditTransaction::REASON_CNIC_BONUS
                    : CreditTransaction::REASON_ADMIN_BULK_GRANT;

                $this->adjustCredits(
                    $target,
                    $amount,
                    $txReason,
                    $admin,
                    null,
                    $notes ?: ($txReason === CreditTransaction::REASON_CNIC_BONUS
                        ? 'Bulk CNIC verification bonus granted by Admin'
                        : 'Bulk credit grant by Admin')
                );

                if (($markCnicBonusClaimed || $txReason === CreditTransaction::REASON_CNIC_BONUS) && $target->cnicRecord && $target->cnicRecord->free_credit_granted_at === null) {
                    $target->cnicRecord->update(['free_credit_granted_at' => now()]);
                }

                $updated++;
                $totalGranted += $amount;
            }

            return [
                'updated_count' => $updated,
                'skipped_count' => $skipped,
                'total_credits_granted' => $totalGranted,
            ];
        });
    }

    /**
     * Spend 1 credit from sender to unlock Stage 2 (SMS OTP) for an accepted Rishta request.
     */
    public function unlockContactWithCredit(User $sender, RishtaRequest $rishtaRequest): ContactUnlock
    {
        if ($rishtaRequest->status !== RishtaRequest::STATUS_ACCEPTED) {
            throw new InvalidArgumentException(
                "Contact unlock cannot proceed for a request with status '{$rishtaRequest->status}'. Request must be accepted."
            );
        }

        if ($sender->id !== $rishtaRequest->sender_id) {
            throw new RuntimeException('UNAUTHORIZED_CREDIT_UNLOCK: Only the original proposal sender can unlock contact details.');
        }

        return DB::transaction(function () use ($sender, $rishtaRequest) {
            $alreadyPaid = Payment::where('rishta_request_id', $rishtaRequest->id)
                ->where('status', Payment::STATUS_PAID)
                ->where(function ($q) {
                    $q->whereNull('purpose')->orWhere('purpose', 'contact_unlock');
                })
                ->exists();

            $unlock = ContactUnlock::where('rishta_request_id', $rishtaRequest->id)
                ->lockForUpdate()
                ->first();

            if ($alreadyPaid || $unlock?->unlocked_via_credit || $unlock?->unlocked_at) {
                throw new RuntimeException('PAYMENT_ALREADY_COMPLETED: Contact unlock has already been enabled for this connection.');
            }

            $tx = $this->adjustCredits(
                $sender,
                -1,
                CreditTransaction::REASON_CONTACT_UNLOCK,
                null,
                $rishtaRequest->id,
                "Contact unlock for proposal {$rishtaRequest->request_code}"
            );

            if ($unlock) {
                $unlock->update([
                    'unlocked_via_credit' => true,
                    'credit_transaction_id' => $tx->id,
                ]);
                return $unlock->fresh();
            }

            return ContactUnlock::create([
                'rishta_request_id' => $rishtaRequest->id,
                'payment_id' => null,
                'unlocked_via_credit' => true,
                'credit_transaction_id' => $tx->id,
            ]);
        });
    }
}
