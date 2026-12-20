<?php

namespace App\Http\Resources;

use App\Models\SystemSetting;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    /**
     * Transform the resource into a safe array.
     * Never expose passwords, hashes, tokens, or private phone numbers.
     *
     */
    public function toArray(Request $request): array
    {
        $profile = $this->profile;
        $hasProfile = (bool) $profile;
        $preferences = $hasProfile ? $profile->preferences : null;
        $hasPreferences = $preferences && 
                          !empty($preferences->preferred_gender) && 
                          !empty($preferences->min_age) && 
                          !empty($preferences->max_age);

        $creditConfig = SystemSetting::getFreeCnicCreditConfig();
        $feeConfig = SystemSetting::getContactUnlockFeeConfig();

        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'email_verified' => $this->hasVerifiedEmail(),
            'email_verified_at' => $this->email_verified_at?->toIso8601String(),
            'role' => $this->role ?? 'user',
            'status' => $this->status ?? 'active',
            'unlock_credits' => (int) ($this->unlock_credits ?? 0),
            'has_cnic_record' => (bool) ($this->cnicRecord()->exists() || $this->cnicRecords()->exists()),
            'free_cnic_credit_mode' => $creditConfig['mode'],
            'free_cnic_credit_amount' => $creditConfig['amount'],
            'contact_unlock_fee' => $feeConfig['fee'],
            'contact_unlock_original_fee' => $feeConfig['original_fee'],
            'contact_unlock_has_discount' => $feeConfig['has_discount'],
            'gender' => $profile?->gender,
            'has_profile' => $hasProfile,
            'has_preferences' => $hasPreferences,
            'profile_status' => $hasProfile ? $profile->profile_status : null,
            'completion_score' => $hasProfile ? $profile->calculateCompletionPercentage() : 0,
            'is_identity_verified' => $this->isIdentityVerified(),
            'identity_verification_status' => $this->latestIdentityVerification()?->status ?? 'none',
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
