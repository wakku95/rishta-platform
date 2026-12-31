<?php

namespace App\Http\Controllers\Api\Profile;

use App\Constants\ProfileOptions;
use App\Http\Controllers\Controller;
use App\Http\Requests\Profile\StoreProfileRequest;
use App\Http\Requests\Profile\UpdatePreferencesRequest;
use App\Http\Requests\Profile\UpdateProfileRequest;
use App\Http\Resources\ProfilePreferenceResource;
use App\Http\Resources\ProfileResource;
use App\Http\Resources\PublicProfileResource;
use App\Models\Profile;
use App\Models\ProfilePreference;
use App\Services\Credits\CreditAndCnicService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ProfileController extends Controller
{
    use ApiResponse;

    /**
     * Get canonical profile and partner preferences options.
     */
    public function getOptions(): JsonResponse
    {
        return $this->successResponse(
            ProfileOptions::all(),
            'Profile options retrieved successfully.'
        );
    }

    /**
     * Get the public view preview of the authenticated user's profile.
     */
    public function preview(Request $request): JsonResponse
    {
        $profile = $request->user()->profile()->first();

        if (!$profile) {
            return $this->errorResponse(
                'Please create your profile first.',
                [],
                Response::HTTP_NOT_FOUND,
                'PROFILE_NOT_FOUND'
            );
        }

        return $this->successResponse(
            new PublicProfileResource($profile),
            'Public profile preview retrieved successfully.'
        );
    }

    /**
     * Get the authenticated user's matrimonial profile with preferences.
     */
    public function show(Request $request): JsonResponse
    {
        $profile = $request->user()->profile()->with('preferences')->first();

        if (!$profile) {
            return $this->successResponse(
                null,
                'No profile created yet.',
                Response::HTTP_OK
            );
        }

        return $this->successResponse(
            new ProfileResource($profile),
            'Profile retrieved successfully.'
        );
    }

    /**
     * Create or update the authenticated user's matrimonial profile.
     */
    public function storeOrUpdate(StoreProfileRequest $request): JsonResponse
    {
        $user = $request->user();

        $data = $request->validated();
        $isNew = false;

        if (isset($data['religion']) && $data['religion'] !== 'Islam') {
            $data['sect'] = null;
        }

        $profile = $user->profile()->first();

        if (!$profile) {
            $isNew = true;
            $data['user_id'] = $user->id;
            $data['profile_status'] = 'draft';
            $profile = Profile::create($data);
        } else {
            // Gender is immutable once set. Only Admin can update gender upon verified user request.
            if (isset($data['gender']) && $data['gender'] !== $profile->gender) {
                return $this->errorResponse(
                    'Candidate gender cannot be modified once set. Please contact RaabtaNow Support if you require an administrative correction.',
                    ['gender' => ['Candidate gender cannot be modified once set.']],
                    Response::HTTP_UNPROCESSABLE_ENTITY,
                    'GENDER_LOCKED'
                );
            }

            // Country of residence is locked once profile is created. Only Admin can update country upon verified user request.
            $existingCountry = $profile->country ?: 'Pakistan';
            if (isset($data['country']) && $data['country'] !== $existingCountry) {
                return $this->errorResponse(
                    'Country of residence cannot be modified once set. Please contact RaabtaNow Support if you require an administrative update.',
                    ['country' => ['Country of residence cannot be modified once set.']],
                    Response::HTTP_UNPROCESSABLE_ENTITY,
                    'COUNTRY_LOCKED'
                );
            }

            // Date of Birth is locked once profile is created. Only Admin can update DOB upon verified user request.
            if (isset($data['date_of_birth']) && $profile->date_of_birth) {
                $currentDob = $profile->date_of_birth->toDateString();
                if ($data['date_of_birth'] !== $currentDob) {
                    return $this->errorResponse(
                        'Date of Birth cannot be modified once set. Please contact RaabtaNow Support if an administrative correction is required.',
                        ['date_of_birth' => ['Date of Birth cannot be modified once set.']],
                        Response::HTTP_UNPROCESSABLE_ENTITY,
                        'DOB_LOCKED'
                    );
                }
            }

            // Marital Status is locked once CNIC Identity Verification is approved
            if ($user->isIdentityVerified() && isset($data['marital_status']) && $profile->marital_status) {
                if ($data['marital_status'] !== $profile->marital_status) {
                    return $this->errorResponse(
                        'Marital Status cannot be modified after CNIC Identity Verification has been approved. Please contact RaabtaNow Support if an administrative correction is required.',
                        ['marital_status' => ['Marital Status is locked following approved CNIC Identity Verification.']],
                        Response::HTTP_UNPROCESSABLE_ENTITY,
                        'MARITAL_STATUS_LOCKED_AFTER_VERIFICATION'
                    );
                }
            }

            // Managed By cannot be switched to 'myself' once Parent/Guardian ID Verification is approved
            if ($user->isGuardianIdentityVerified() && isset($data['managed_by']) && $data['managed_by'] === 'myself') {
                return $this->errorResponse(
                    'This profile is verified with Parent/Guardian ID and cannot be switched to "Myself". Please contact RaabtaNow Support if the candidate wishes to submit their own ID verification.',
                    ['managed_by' => ['Managed By is locked to family/guardian while Parent/Guardian ID verification is active.']],
                    Response::HTTP_UNPROCESSABLE_ENTITY,
                    'MANAGED_BY_LOCKED_GUARDIAN_VERIFICATION'
                );
            }

            // Education level is locked once Education Verification is approved
            if ($user->isEducationVerified() && isset($data['education']) && $profile->education) {
                if ($data['education'] !== $profile->education) {
                    return $this->errorResponse(
                        'Education level cannot be modified after Education Verification has been approved. Please contact RaabtaNow Support if an administrative correction is required.',
                        ['education' => ['Education level is locked following approved Education Verification.']],
                        Response::HTTP_UNPROCESSABLE_ENTITY,
                        'EDUCATION_LOCKED_AFTER_VERIFICATION'
                    );
                }
            }

            $oldMaritalStatus = $profile->marital_status;
            $profile->update($data);

            // If an unverified candidate changes marital_status while having active incoming proposals, alert those senders
            if ($oldMaritalStatus && isset($data['marital_status']) && $data['marital_status'] !== $oldMaritalStatus) {
                try {
                    $activeIncoming = \App\Models\RishtaRequest::where('receiver_id', $user->id)
                        ->whereIn('status', [
                            \App\Models\RishtaRequest::STATUS_PENDING,
                            \App\Models\RishtaRequest::STATUS_ACCEPTED,
                        ])
                        ->get();

                    $fromLabel = ucwords(str_replace('_', ' ', $oldMaritalStatus));
                    $toLabel = ucwords(str_replace('_', ' ', (string) $data['marital_status']));

                    foreach ($activeIncoming as $req) {
                        \App\Models\Announcement::sendToUser(
                            $req->sender_id,
                            'Candidate Profile Updated ⚠️',
                            "Candidate #{$profile->profile_code} updated their Marital Status from {$fromLabel} to {$toLabel} after your proposal ({$req->request_code}). Please review before proceeding.",
                            'warning',
                            '/requests',
                            'Review Proposal'
                        );
                    }
                } catch (\Throwable) {
                    // Never fail profile update on notification issues
                }
            }
        }

        $profile->load('preferences');
        $profile->maybeAutoActivate();

        if ($isNew && $profile->gender === 'female' && $user->isIdentityVerified()) {
            app(CreditAndCnicService::class)->grantEligibleBonusIfApplicable($user->fresh('profile'));
        }

        return $this->successResponse(
            new ProfileResource($profile),
            $isNew ? ($profile->profile_status === 'active' ? 'Profile created and activated successfully.' : 'Profile created successfully as draft.') : 'Profile updated successfully.',
            $isNew ? Response::HTTP_CREATED : Response::HTTP_OK
        );
    }

    /**
     * Get the authenticated user's partner preferences.
     */
    public function getPreferences(Request $request): JsonResponse
    {
        $profile = $request->user()->profile;

        if (!$profile) {
            return $this->errorResponse(
                'Please create your profile before managing partner preferences.',
                [],
                Response::HTTP_NOT_FOUND,
                'PROFILE_NOT_FOUND'
            );
        }

        $preferences = $profile->preferences;

        if (!$preferences) {
            return $this->successResponse(
                null,
                'No partner preferences set yet.'
            );
        }

        return $this->successResponse(
            new ProfilePreferenceResource($preferences),
            'Partner preferences retrieved successfully.'
        );
    }

    /**
     * Create or update the authenticated user's partner preferences.
     */
    public function updatePreferences(UpdatePreferencesRequest $request): JsonResponse
    {
        $profile = $request->user()->profile;

        if (!$profile) {
            return $this->errorResponse(
                'Please create your profile before setting partner preferences.',
                [],
                Response::HTTP_NOT_FOUND,
                'PROFILE_NOT_FOUND'
            );
        }

        $prefData = $request->validated();
        if (isset($prefData['preferred_religion']) && $prefData['preferred_religion'] !== 'Islam') {
            $prefData['preferred_sect'] = null;
        }

        $preferences = $profile->preferences()->updateOrCreate(
            ['profile_id' => $profile->id],
            $prefData
        );

        $profile->load('preferences');
        $profile->maybeAutoActivate();

        return $this->successResponse(
            new ProfilePreferenceResource($preferences),
            'Partner preferences saved successfully.'
        );
    }

    /**
     * Activate the user's matrimonial profile.
     * Enforces mandatory server-side email verification and mandatory core fields check.
     */
    public function activate(Request $request): JsonResponse
    {
        $user = $request->user();

        // 1. Email verification check
        if (!$user->hasVerifiedEmail()) {
            return $this->errorResponse(
                'Your email address must be verified before activating your matrimonial profile.',
                ['email' => ['Email verification is required for profile activation.']],
                Response::HTTP_FORBIDDEN,
                'EMAIL_NOT_VERIFIED'
            );
        }

        // 2. Profile existence check
        $profile = $user->profile()->first();
        if (!$profile) {
            return $this->errorResponse(
                'Please create your profile before activating.',
                [],
                Response::HTTP_NOT_FOUND,
                'PROFILE_NOT_FOUND'
            );
        }

        // 3. Mandatory biodata completion check
        $mandatoryFields = [
            'gender',
            'date_of_birth',
            'religion',
            'city',
            'education',
            'profession',
            'marital_status',
            'height',
            'managed_by',
        ];

        foreach ($mandatoryFields as $field) {
            if (empty($profile->{$field})) {
                return $this->errorResponse(
                    "Cannot activate profile: The {$field} field is required.",
                    [$field => ["The {$field} field must be completed."]],
                    Response::HTTP_UNPROCESSABLE_ENTITY,
                    'INCOMPLETE_PROFILE'
                );
            }
        }

        // Sect is mandatory specifically for Islamic profiles
        if ($profile->religion === 'Islam' && empty($profile->sect)) {
            return $this->errorResponse(
                'Cannot activate profile: The sect field is required for Islamic profiles.',
                ['sect' => ['The sect field must be completed.']],
                Response::HTTP_UNPROCESSABLE_ENTITY,
                'INCOMPLETE_PROFILE'
            );
        }

        // 4. Partner preferences check (Mandatory preferences must be completed)
        $preferences = $profile->preferences;
        if (!$preferences || empty($preferences->preferred_gender) || empty($preferences->min_age) || empty($preferences->max_age)) {
            return $this->errorResponse(
                'Cannot activate profile: Please complete your partner preferences (preferred gender and age range) before activating.',
                ['preferences' => ['Partner preferences must be completed before profile activation.']],
                Response::HTTP_UNPROCESSABLE_ENTITY,
                'INCOMPLETE_PREFERENCES'
            );
        }

        $profile->profile_status = 'active';
        $profile->save();
        $profile->load('preferences');

        return $this->successResponse(
            new ProfileResource($profile),
            'Profile has been activated and is now discoverable.'
        );
    }

    /**
     * Hide the user's matrimonial profile.
     */
    public function hide(Request $request): JsonResponse
    {
        $profile = $request->user()->profile()->first();

        if (!$profile) {
            return $this->errorResponse(
                'Profile not found.',
                [],
                Response::HTTP_NOT_FOUND,
                'PROFILE_NOT_FOUND'
            );
        }

        $profile->profile_status = 'hidden';
        $profile->save();
        $profile->load('preferences');

        return $this->successResponse(
            new ProfileResource($profile),
            'Profile has been hidden from discovery.'
        );
    }
}

