<?php

namespace App\Services\Auth;

use App\Models\CandidateVerificationRequest;
use App\Models\CnicRecord;
use App\Models\Payment;
use App\Models\ProfileVerification;
use App\Models\RishtaRequest;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;

class UserDeletionService
{
    /**
     * Permanently delete a user along with dependent records, tokens, and stored private files.
     */
    public function deleteUser(User $user): void
    {
        $disk = Storage::disk('local');
        $filesToDelete = [];
        $candidateVerificationFolders = [];
        $candidateVerificationIds = [];

        $user->loadMissing(['profile', 'verifications']);

        foreach ($user->verifications as $verification) {
            foreach ([
                $verification->document_front_path,
                $verification->document_back_path,
                $verification->live_selfie_path,
            ] as $path) {
                if (!empty($path)) {
                    $filesToDelete[] = $path;
                }
            }
        }

        if ($user->profile) {
            $candidateVerifications = CandidateVerificationRequest::whereIn('candidate_type', ['candidate', 'profile'])
                ->where('candidate_id', $user->profile->id)
                ->get();

            foreach ($candidateVerifications as $cv) {
                $candidateVerificationIds[] = $cv->id;
                if (!empty($cv->token)) {
                    $candidateVerificationFolders[] = "verification_documents/links/{$cv->token}";
                }
                foreach ([
                    $cv->document_front_path,
                    $cv->document_back_path,
                    $cv->live_selfie_path,
                ] as $path) {
                    if (!empty($path)) {
                        $filesToDelete[] = $path;
                    }
                }
            }
        }

        $requests = RishtaRequest::where('sender_id', $user->id)
            ->orWhere('receiver_id', $user->id)
            ->get(['id', 'sender_photo_path', 'receiver_photo_path']);

        $requestIds = $requests->pluck('id')->all();

        foreach ($requests as $req) {
            foreach ([$req->sender_photo_path, $req->receiver_photo_path] as $path) {
                if (!empty($path)) {
                    $filesToDelete[] = $path;
                }
            }
        }

        $paymentsQuery = Payment::where('user_id', $user->id);
        if (!empty($requestIds)) {
            $paymentsQuery->orWhereIn('rishta_request_id', $requestIds);
        }
        foreach ($paymentsQuery->get(['id', 'receipt_path']) as $payment) {
            if (!empty($payment->receipt_path)) {
                $filesToDelete[] = $payment->receipt_path;
            }
        }

        DB::transaction(function () use ($user, $candidateVerificationIds) {
            // Preserve CNIC record(s) to prevent duplicate profiles & repeat bonuses.
            // If this CNIC is also linked to other active guardian-managed sibling accounts,
            // promote one of the remaining linked users to cnic_records.user_id instead of orphaning it.
            $linkedCnicIds = DB::table('cnic_record_user')
                ->where('user_id', $user->id)
                ->pluck('cnic_record_id')
                ->all();

            DB::table('cnic_record_user')->where('user_id', $user->id)->delete();

            $directCnicRecords = CnicRecord::where('user_id', $user->id)
                ->orWhereIn('id', $linkedCnicIds)
                ->lockForUpdate()
                ->get();

            foreach ($directCnicRecords as $cnicRec) {
                $remainingLink = DB::table('cnic_record_user')
                    ->where('cnic_record_id', $cnicRec->id)
                    ->where('user_id', '!=', $user->id)
                    ->orderBy('id')
                    ->first();

                if ($remainingLink) {
                    $cnicRec->update([
                        'user_id' => $remainingLink->user_id,
                        'holder_type' => $remainingLink->holder_type ?: $cnicRec->holder_type,
                        'guardian_relation' => $remainingLink->guardian_relation,
                        'last_user_deleted_at' => now(),
                    ]);
                } else {
                    $cnicRec->update([
                        'user_id' => null,
                        'last_user_deleted_at' => now(),
                    ]);
                }
            }

            if (!empty($candidateVerificationIds)) {
                CandidateVerificationRequest::whereIn('id', $candidateVerificationIds)->delete();
            }

            ProfileVerification::where('user_id', $user->id)->delete();

            if ($user->profile) {
                $user->profile->delete();
            }

            $user->shortlists()->delete();
            $user->sentRequests()->delete();
            $user->receivedRequests()->delete();
            $user->tokens()->delete();

            if (Schema::hasTable('sessions')) {
                DB::table('sessions')->where('user_id', $user->id)->delete();
            }

            $user->delete();
        });

        // Clean physical files after DB commit so a failed transaction never loses files.
        foreach (array_unique($filesToDelete) as $path) {
            try {
                if ($disk->exists($path)) {
                    $disk->delete($path);
                }
            } catch (\Throwable) {
                // Best-effort cleanup
            }
        }

        foreach (array_unique($candidateVerificationFolders) as $folder) {
            try {
                if ($disk->exists($folder)) {
                    $disk->deleteDirectory($folder);
                }
            } catch (\Throwable) {
                // Best-effort cleanup
            }
        }
    }
}
