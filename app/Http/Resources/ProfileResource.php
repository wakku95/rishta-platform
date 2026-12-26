<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProfileResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'profile_code' => $this->profile_code,
            'gender' => $this->gender,
            'date_of_birth' => $this->date_of_birth?->format('Y-m-d'),
            'age' => $this->age,
            'religion' => $this->religion,
            'sect' => $this->religion === 'Islam' ? $this->sect : null,
            'country' => $this->country ?: 'Pakistan',
            'is_overseas' => $this->resource instanceof \App\Models\Profile ? $this->resource->isOverseas() : (!empty($this->country) && $this->country !== 'Pakistan'),
            'location_display' => $this->resource instanceof \App\Models\Profile ? $this->resource->location_display : $this->city,
            'city' => $this->city,
            'education' => $this->education,
            'profession' => $this->profession,
            'marital_status' => $this->marital_status,
            'height' => $this->height,
            'height_formatted' => $this->height_formatted,
            'about' => $this->about,
            'about_approved_at' => $this->about_approved_at?->toIso8601String(),
            'is_about_approved' => $this->isAboutApproved(),
            'family_background' => $this->family_background,
            'family_background_approved_at' => $this->family_background_approved_at?->toIso8601String(),
            'is_family_background_approved' => $this->isFamilyBackgroundApproved(),
            'managed_by' => $this->managed_by,
            'profile_status' => $this->profile_status,
            'completion_percentage' => $this->calculateCompletionPercentage(),
            'preferences' => new ProfilePreferenceResource($this->whenLoaded('preferences')),
            'verifications' => [
                'email_verified' => $this->user ? $this->user->hasVerifiedEmail() : false,
                'identity_verified' => $this->user ? $this->user->isIdentityVerified() : false,
                'identity_holder_type' => $this->user ? $this->user->getIdentityHolderType() : null,
                'guardian_relation' => $this->user ? $this->user->getIdentityGuardianRelation() : null,
                'education_verified' => $this->user ? $this->user->isEducationVerified() : false,
            ],
            'is_assisted' => !empty($this->created_by_admin_id),
            'confirmed_at' => $this->confirmed_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
