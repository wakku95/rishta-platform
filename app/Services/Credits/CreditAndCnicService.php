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
    public const MAX_GUARDIAN_PROFILES_PER_CNIC = 4;

    /**
     * Save or link a 13-digit CNIC to a user with duplicate prevention across active & deleted accounts.
     * Supports linking multiple family/sibling accounts under the same Guardian CNIC (max 1 free credit per CNIC).
     *
     * @return array{record: CnicRecord, bonus_granted: bool, bonus_amount: int, relinked_from_deleted: bool, guardian_multi_linked: bool, linked_users_count: int}
     */
    public function saveOrLinkCnic(
        User $user,
        string $rawCnic,
        ?User $admin = null,
        bool $allowRelinkDeleted = false,
        ?string $notes = null,
        bool $grantEligibleBonus = true,
        string $holderType = 'candidate',
        ?string $guardianRelation = null,
        bool $allowGuardianMultiLink = false,
        string $documentType = 'auto'
    ): array {
        $digits = CnicRecord::normalize($rawCnic, $documentType);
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
            $safeRelation,
            $allowGuardianMultiLink
        ) {
            $lockedUser = User::where('id', $user->id)->with('profile')->lockForUpdate()->firstOrFail();

            $existingByUser = CnicRecord::where(function ($q) use ($lockedUser) {
                    $q->where('user_id', $lockedUser->id)
                      ->orWhereHas('linkedUsers', fn ($lu) => $lu->where('users.id', $lockedUser->id));
                })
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
            $guardianMultiLinked = false;

            if ($existingByHash) {
                $pivotUserIds = DB::table('cnic_record_user')
                    ->where('cnic_record_id', $existingByHash->id)
                    ->where('user_id', '!=', $lockedUser->id)
                    ->pluck('user_id')
                    ->all();

                $otherLinkedIds = array_values(array_unique(array_filter(array_merge(
                    $pivotUserIds,
                    ($existingByHash->user_id !== null && $existingByHash->user_id !== $lockedUser->id)
                        ? [$existingByHash->user_id]
                        : []
                ))));

                if (count($otherLinkedIds) > 0) {
                    $owners = User::with('profile:id,user_id,profile_code')
                        ->whereIn('id', $otherLinkedIds)
                        ->get(['id', 'name', 'email']);

                    $ownerHints = $owners->map(function (User $u) {
                        $code = $u->profile?->profile_code ? " #{$u->profile->profile_code}" : '';
                        return "{$u->name}{$code} ({$u->email})";
                    })->implode(', ');

                    if ($ownerHints === '') {
                        $ownerHints = 'User #' . implode(', #', $otherLinkedIds);
                    }

                    if ($safeHolderType !== 'guardian') {
                        $otherHasCandidate = DB::table('cnic_record_user')
                            ->where('cnic_record_id', $existingByHash->id)
                            ->where('user_id', '!=', $lockedUser->id)
                            ->where('holder_type', '!=', 'guardian')
                            ->exists();

                        if (
                            !$otherHasCandidate &&
                            $existingByHash->user_id !== null &&
                            $existingByHash->user_id !== $lockedUser->id &&
                            ($existingByHash->holder_type ?: 'candidate') !== 'guardian'
                        ) {
                            $otherHasCandidate = true;
                        }

                        // Strictly enforce max 1 Self/Candidate profile per CNIC
                        if ($otherHasCandidate) {
                            throw new RuntimeException(
                                "DUPLICATE_CNIC_ACTIVE_USER: This CNIC is already registered as a Self profile to {$ownerHints}. Only 1 Self profile per CNIC is allowed."
                            );
                        }
                    }

                    if (count($otherLinkedIds) + 1 > self::MAX_GUARDIAN_PROFILES_PER_CNIC) {
                        throw new RuntimeException(
                            'DUPLICATE_CNIC_GUARDIAN_LIMIT: This CNIC already has the maximum ' . self::MAX_GUARDIAN_PROFILES_PER_CNIC . " linked accounts ({$ownerHints})."
                        );
                    }

                    if (!$allowGuardianMultiLink) {
                        if ($safeHolderType === 'candidate') {
                            throw new RuntimeException(
                                "DUPLICATE_CNIC_GUARDIAN_LINKABLE: This CNIC is currently linked only as a Guardian for {$ownerHints}. Check \"Allow linking this CNIC to an additional family/own profile\" to also link this person's own Self profile (max 1 Self profile & max 1 free credit per CNIC)."
                            );
                        }

                        throw new RuntimeException(
                            "DUPLICATE_CNIC_GUARDIAN_LINKABLE: This Guardian CNIC is already linked to {$ownerHints}. Check \"Allow linking this CNIC to an additional family/own profile\" to link it (max 1 free credit per CNIC)."
                        );
                    }

                    // Ensure primary owner also has a pivot row if missing
                    if ($existingByHash->user_id !== null) {
                        DB::table('cnic_record_user')->insertOrIgnore([
                            'cnic_record_id' => $existingByHash->id,
                            'user_id' => $existingByHash->user_id,
                            'holder_type' => $existingByHash->holder_type ?: 'candidate',
                            'guardian_relation' => $existingByHash->guardian_relation,
                            'linked_by_admin_id' => $existingByHash->added_by_admin_id,
                            'notes' => $existingByHash->notes,
                            'created_at' => $existingByHash->created_at ?? now(),
                            'updated_at' => now(),
                        ]);
                    }

                    $this->upsertPivotLink(
                        $existingByHash->id,
                        $lockedUser->id,
                        $safeHolderType,
                        $safeRelation,
                        $admin?->id,
                        $notes
                    );

                    $guardianMultiLinked = true;
                    $record = $existingByHash->fresh();
                } else {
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

                    $this->upsertPivotLink(
                        $existingByHash->id,
                        $lockedUser->id,
                        $safeHolderType,
                        $safeRelation,
                        $admin?->id,
                        $notes
                    );

                    $record = $existingByHash->fresh();
                }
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

                $this->upsertPivotLink(
                    $record->id,
                    $lockedUser->id,
                    $safeHolderType,
                    $safeRelation,
                    $admin?->id,
                    $notes
                );
            }

            $bonusAmount = 0;
            $bonusGranted = false;

            if ($grantEligibleBonus) {
                $bonusAmount = $this->grantEligibleBonusIfApplicable($lockedUser, $record, $admin);
                $bonusGranted = $bonusAmount > 0;
            }

            $linkedUsersCount = DB::table('cnic_record_user')
                ->where('cnic_record_id', $record->id)
                ->count();

            return [
                'record' => $record->fresh(),
                'bonus_granted' => $bonusGranted,
                'bonus_amount' => $bonusAmount,
                'relinked_from_deleted' => $relinkedFromDeleted,
                'guardian_multi_linked' => $guardianMultiLinked,
                'linked_users_count' => max(1, (int) $linkedUsersCount),
            ];
        });
    }

    protected function upsertPivotLink(
        int $cnicRecordId,
        int $userId,
        string $holderType,
        ?string $guardianRelation,
        ?int $adminId,
        ?string $notes
    ): void {
        $existing = DB::table('cnic_record_user')->where('user_id', $userId)->first();
        $cleanNotes = $notes !== null ? trim($notes) : null;

        if ($existing) {
            DB::table('cnic_record_user')->where('id', $existing->id)->update([
                'cnic_record_id' => $cnicRecordId,
                'holder_type' => $holderType,
                'guardian_relation' => $guardianRelation,
                'linked_by_admin_id' => $adminId ?? $existing->linked_by_admin_id,
                'notes' => $cleanNotes !== null ? $cleanNotes : $existing->notes,
                'updated_at' => now(),
            ]);
        } else {
            DB::table('cnic_record_user')->insert([
                'cnic_record_id' => $cnicRecordId,
                'user_id' => $userId,
                'holder_type' => $holderType,
                'guardian_relation' => $guardianRelation,
                'linked_by_admin_id' => $adminId,
                'notes' => $cleanNotes,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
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

        if ($record) {
            $record = CnicRecord::where('id', $record->id)->lockForUpdate()->first();
        } else {
            $record = CnicRecord::where('user_id', $user->id)
                ->orWhereHas('linkedUsers', fn ($q) => $q->where('users.id', $user->id))
                ->lockForUpdate()
                ->first();
        }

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
                    ->where(function ($w) {
                        $w->whereHas('cnicRecord', fn ($q) => $q->whereNull('free_credit_granted_at'))
                          ->orWhereHas('cnicRecords', fn ($q) => $q->whereNull('free_credit_granted_at'));
                    });

                if ($mode === 'cnic_zero_female') {
                    $query->whereHas('profile', function ($q) {
                        $q->where('gender', 'female');
                    });
                }
            } else {
                throw new InvalidArgumentException('Invalid bulk grant target mode.');
            }

            $users = $query->with(['cnicRecord', 'cnicRecords'])->get();
            $updated = 0;
            $skipped = 0;
            $totalGranted = 0;

            foreach ($users as $target) {
                $txReason = in_array($mode, ['cnic_zero_female', 'cnic_zero_all'], true)
                    ? CreditTransaction::REASON_CNIC_BONUS
                    : CreditTransaction::REASON_ADMIN_BULK_GRANT;

                $cnicRec = $target->resolvedCnicRecord();
                if ($cnicRec) {
                    $cnicRec = CnicRecord::where('id', $cnicRec->id)->lockForUpdate()->first();
                }

                // Never grant a second CNIC bonus on the same shared Guardian CNIC
                if ($txReason === CreditTransaction::REASON_CNIC_BONUS && (!$cnicRec || $cnicRec->free_credit_granted_at !== null)) {
                    $skipped++;
                    continue;
                }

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

                if (($markCnicBonusClaimed || $txReason === CreditTransaction::REASON_CNIC_BONUS) && $cnicRec && $cnicRec->free_credit_granted_at === null) {
                    $cnicRec->update(['free_credit_granted_at' => now()]);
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
     * Spend 1 credit from either participant (sender or receiver) to unlock Stage 2 (SMS OTP) for an accepted Rishta request.
     */
    public function unlockContactWithCredit(User $payer, RishtaRequest $rishtaRequest): ContactUnlock
    {
        if ($rishtaRequest->status !== RishtaRequest::STATUS_ACCEPTED) {
            throw new InvalidArgumentException(
                "Contact unlock cannot proceed for a request with status '{$rishtaRequest->status}'. Request must be accepted."
            );
        }

        if ($payer->id !== $rishtaRequest->sender_id && $payer->id !== $rishtaRequest->receiver_id) {
            throw new RuntimeException('UNAUTHORIZED_CREDIT_UNLOCK: Only participants of this accepted proposal can unlock contact details.');
        }

        return DB::transaction(function () use ($payer, $rishtaRequest) {
            $alreadyPaid = Payment::where('rishta_request_id', $rishtaRequest->id)
                ->where('status', Payment::STATUS_PAID)
                ->where(function ($q) {
                    $q->whereNull('purpose')->orWhere('purpose', 'contact_unlock');
                })
                ->exists();

            $pendingManual = Payment::where('rishta_request_id', $rishtaRequest->id)
                ->where('gateway', 'jazzcash_qr')
                ->where('status', Payment::STATUS_PENDING)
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

            if ($pendingManual) {
                throw new RuntimeException('PAYMENT_ALREADY_COMPLETED: A payment proof is already pending admin verification for this proposal.');
            }

            $tx = $this->adjustCredits(
                $payer,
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
