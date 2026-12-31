<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Profile;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AdminProfileController extends Controller
{
    use ApiResponse;

    /**
     * List candidate profiles with filters.
     */
    public function index(Request $request): JsonResponse
    {
        $query = Profile::query()->with(['user:id,name,email,phone,status', 'preferences']);

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('profile_code', 'like', "%{$search}%")
                  ->orWhere('country', 'like', "%{$search}%")
                  ->orWhere('city', 'like', "%{$search}%")
                  ->orWhere('profession', 'like', "%{$search}%")
                  ->orWhereHas('user', function ($uq) use ($search) {
                      $uq->where('name', 'like', "%{$search}%")
                         ->orWhere('email', 'like', "%{$search}%")
                         ->orWhere('phone', 'like', "%{$search}%");
                  });
            });
        }

        if ($gender = $request->input('gender')) {
            if (in_array($gender, ['male', 'female'])) {
                $query->where('gender', $gender);
            }
        }

        if ($status = $request->input('status')) {
            if (in_array($status, ['active', 'draft', 'suspended', 'assisted_pending'])) {
                $query->where('profile_status', $status);
            }
        }

        if ($city = $request->input('city')) {
            $query->where('city', 'like', "%{$city}%");
        }

        if ($aboutStatus = $request->input('about_status')) {
            if ($aboutStatus === 'pending') {
                $query->whereNotNull('about')
                    ->where('about', '!=', '')
                    ->whereNull('about_approved_at');
            } elseif ($aboutStatus === 'family_pending') {
                $query->whereNotNull('family_background')
                    ->where('family_background', '!=', '')
                    ->whereNull('family_background_approved_at');
            } elseif ($aboutStatus === 'any_pending') {
                $query->where(function ($q) {
                    $q->where(function ($sub) {
                        $sub->whereNotNull('about')
                            ->where('about', '!=', '')
                            ->whereNull('about_approved_at');
                    })->orWhere(function ($sub) {
                        $sub->whereNotNull('family_background')
                            ->where('family_background', '!=', '')
                            ->whereNull('family_background_approved_at');
                    });
                });
            } elseif ($aboutStatus === 'approved') {
                $query->whereNotNull('about_approved_at');
            } elseif ($aboutStatus === 'no_bio') {
                $query->where(function ($q) {
                    $q->whereNull('about')->orWhere('about', '');
                });
            }
        }

        $perPage = min((int) $request->input('per_page', 15), 50);
        $profiles = $query->latest()->paginate($perPage);

        $profiles->getCollection()->transform(function ($profile) {
            return $profile->makeVisible('user');
        });

        return $this->successResponse($profiles, 'Candidate profiles retrieved.');
    }

    /**
     * Get specific candidate profile detail.
     */
    public function show(int $id): JsonResponse
    {
        $profile = Profile::with(['user', 'preferences'])->find($id);

        if (!$profile) {
            return $this->errorResponse('Profile not found.', [], Response::HTTP_NOT_FOUND, 'PROFILE_NOT_FOUND');
        }

        $profile->makeVisible('user');

        return $this->successResponse($profile, 'Profile details retrieved.');
    }

    /**
     * Update profile moderation status (active, draft, suspended).
     */
    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $request->validate([
            'profile_status' => 'required|in:active,draft,suspended,assisted_pending',
        ]);

        $profile = Profile::find($id);

        if (!$profile) {
            return $this->errorResponse('Profile not found.', [], Response::HTTP_NOT_FOUND, 'PROFILE_NOT_FOUND');
        }

        $newStatus = $request->input('profile_status');
        $profile->update(['profile_status' => $newStatus]);

        return $this->successResponse([
            'id' => $profile->id,
            'profile_code' => $profile->profile_code,
            'profile_status' => $profile->profile_status,
        ], "Profile status updated to [{$newStatus}].");
    }

    /**
     * Approve, edit, or revoke the candidate's about bio text.
     */
    public function updateAboutApproval(Request $request, int $id): JsonResponse
    {
        $request->validate([
            'approved' => 'required|boolean',
            'about' => 'nullable|string|max:2000',
        ]);

        $profile = Profile::find($id);

        if (!$profile) {
            return $this->errorResponse('Profile not found.', [], Response::HTTP_NOT_FOUND, 'PROFILE_NOT_FOUND');
        }

        if ($request->has('about')) {
            $cleaned = trim((string) $request->input('about'));
            $profile->about = $cleaned !== '' ? $cleaned : null;
        }

        $approved = $request->boolean('approved');
        $profile->about_approved_at = ($approved && !empty($profile->about)) ? now() : null;
        $profile->save();

        return $this->successResponse([
            'id' => $profile->id,
            'profile_code' => $profile->profile_code,
            'about' => $profile->about,
            'is_about_approved' => $profile->isAboutApproved(),
            'about_approved_at' => $profile->about_approved_at?->toIso8601String(),
        ], $approved ? 'Candidate bio has been saved and approved for public display.' : 'Candidate bio updated (not publicly visible).');
    }

    /**
     * Approve, edit, or revoke the candidate's family background text for public display.
     */
    public function updateFamilyBackgroundApproval(Request $request, int $id): JsonResponse
    {
        $request->validate([
            'approved' => 'required|boolean',
            'family_background' => 'nullable|string|max:2000',
        ]);

        $profile = Profile::find($id);

        if (!$profile) {
            return $this->errorResponse('Profile not found.', [], Response::HTTP_NOT_FOUND, 'PROFILE_NOT_FOUND');
        }

        if ($request->has('family_background')) {
            $cleaned = trim((string) $request->input('family_background'));
            $profile->family_background = $cleaned !== '' ? $cleaned : null;
        }

        $approved = $request->boolean('approved');
        $profile->family_background_approved_at = ($approved && !empty($profile->family_background)) ? now() : null;
        $profile->save();

        return $this->successResponse([
            'id' => $profile->id,
            'profile_code' => $profile->profile_code,
            'family_background' => $profile->family_background,
            'is_family_background_approved' => $profile->isFamilyBackgroundApproved(),
            'family_background_approved_at' => $profile->family_background_approved_at?->toIso8601String(),
        ], $approved ? 'Family background has been saved and approved for public display.' : 'Family background updated (hidden from public view).');
    }

    /**
     * Administratively update candidate gender upon verified user request with proof.
     */
    public function updateGender(Request $request, int $id): JsonResponse
    {
        $request->validate([
            'gender' => 'required|in:male,female',
        ]);

        $profile = Profile::find($id);

        if (!$profile) {
            return $this->errorResponse('Profile not found.', [], Response::HTTP_NOT_FOUND, 'PROFILE_NOT_FOUND');
        }

        $oldGender = $profile->gender;
        $newGender = $request->input('gender');

        $profile->update(['gender' => $newGender]);

        \Illuminate\Support\Facades\Log::info("[Admin] Profile #{$profile->profile_code} gender administratively modified from {$oldGender} to {$newGender} by admin user #{$request->user()->id}");

        return $this->successResponse([
            'id' => $profile->id,
            'profile_code' => $profile->profile_code,
            'gender' => $profile->gender,
        ], "Candidate gender successfully updated to [{$newGender}].");
    }

    /**
     * Administratively update candidate locked profile field (date_of_birth, education, gender, marital_status, country, city) upon user request.
     */
    public function updateField(Request $request, int $id): JsonResponse
    {
        $field = $request->input('field');

        $rules = [
            'field' => 'required|in:date_of_birth,education,gender,marital_status,country,city',
        ];

        if ($field === 'date_of_birth') {
            $minDate = \Carbon\Carbon::now()->subYears(80)->format('Y-m-d');
            $maxDate = \Carbon\Carbon::now()->subYears(18)->format('Y-m-d');
            $rules['value'] = ['required', 'date', 'before_or_equal:' . $maxDate, 'after_or_equal:' . $minDate];
        } elseif ($field === 'gender') {
            $rules['value'] = ['required', 'in:male,female'];
        } elseif ($field === 'marital_status') {
            $rules['value'] = ['required', 'string', \Illuminate\Validation\Rule::in(array_keys(\App\Constants\ProfileOptions::MARITAL_STATUSES))];
        } elseif ($field === 'country') {
            $rules['value'] = ['required', 'string', \Illuminate\Validation\Rule::in(array_keys(\App\Constants\ProfileOptions::COUNTRIES))];
        } elseif ($field === 'city') {
            $rules['value'] = ['required', 'string', 'min:2', 'max:60'];
        } else {
            $rules['value'] = ['required', 'string'];
        }

        $request->validate($rules, [
            'value.before_or_equal' => 'Candidate must be at least 18 years of age.',
            'value.after_or_equal' => 'Please enter a realistic date of birth (maximum 80 years).',
        ]);

        $profile = Profile::find($id);

        if (!$profile) {
            return $this->errorResponse('Profile not found.', [], Response::HTTP_NOT_FOUND, 'PROFILE_NOT_FOUND');
        }

        $value = is_string($request->input('value')) ? trim($request->input('value')) : $request->input('value');
        $oldValue = (string) $profile->{$field};

        $updates = [$field => $value];
        // If Admin changes country back to Pakistan while profile had an overseas city name, ensure city falls back to a valid PK option
        if ($field === 'country' && $value === 'Pakistan' && !isset(\App\Constants\ProfileOptions::CITIES[$profile->city])) {
            $updates['city'] = 'Other';
        }

        $oldAge = $profile->age;
        $profile->update($updates);
        $profile->refresh();

        \Illuminate\Support\Facades\Log::info("[Admin] Profile #{$profile->profile_code} {$field} administratively modified from '{$oldValue}' to '{$value}' by admin user #{$request->user()->id}");

        // Notify senders of any active (pending/accepted) incoming proposals when critical demographics change
        if (in_array($field, ['date_of_birth', 'marital_status', 'country'], true) && $oldValue !== (string) $value) {
            try {
                $activeIncoming = \App\Models\RishtaRequest::where('receiver_id', $profile->user_id)
                    ->whereIn('status', [
                        \App\Models\RishtaRequest::STATUS_PENDING,
                        \App\Models\RishtaRequest::STATUS_ACCEPTED,
                    ])
                    ->get();

                if ($activeIncoming->isNotEmpty()) {
                    $changeDetail = match ($field) {
                        'date_of_birth' => "Age updated from {$oldAge} yrs to {$profile->age} yrs (verified via ID)",
                        'marital_status' => 'Marital Status updated from ' . ucwords(str_replace('_', ' ', $oldValue)) . ' to ' . ucwords(str_replace('_', ' ', (string) $value)),
                        'country' => 'Country updated from ' . ($oldValue ?: 'Pakistan') . " to {$value}",
                        default => ucwords(str_replace('_', ' ', $field)) . ' updated',
                    };

                    foreach ($activeIncoming as $req) {
                        \App\Models\Announcement::sendToUser(
                            $req->sender_id,
                            'Candidate Profile Updated ⚠️',
                            "Candidate #{$profile->profile_code} had an administrative profile update ({$changeDetail}) after you sent proposal {$req->request_code}. Please review before proceeding.",
                            'warning',
                            '/requests',
                            'Review Proposal'
                        );
                    }
                }
            } catch (\Throwable) {
                // Non-blocking notification failure
            }
        }

        return $this->successResponse([
            'id' => $profile->id,
            'profile_code' => $profile->profile_code,
            $field => $profile->{$field},
            'country' => $profile->country ?: 'Pakistan',
            'city' => $profile->city,
            'date_of_birth' => $profile->date_of_birth?->format('Y-m-d'),
            'age' => $profile->age,
        ], "Candidate {$field} successfully updated to [{$value}].");
    }

    /**
     * Permanently delete profile.
     */
    public function destroy(Request $request, int $id): JsonResponse
    {
        if (!$request->user()->isAdmin()) {
            return $this->errorResponse('Only Super Admin can delete candidate profiles.', [], Response::HTTP_FORBIDDEN, 'UNAUTHORIZED');
        }

        $profile = Profile::find($id);

        if (!$profile) {
            return $this->errorResponse('Profile not found.', [], Response::HTTP_NOT_FOUND, 'PROFILE_NOT_FOUND');
        }

        $code = $profile->profile_code;
        $profile->delete();

        return $this->successResponse(null, "Candidate profile [{$code}] has been permanently deleted.");
    }
}
