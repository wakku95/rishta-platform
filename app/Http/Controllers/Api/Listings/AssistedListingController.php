<?php

namespace App\Http\Controllers\Api\Listings;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Constants\ProfileOptions;
use App\Models\AssistedListing;
use App\Http\Resources\AssistedListingPublicResource;
use App\Http\Requests\Listings\SubmitInterestRequest;
use App\Models\AssistedListingInterest;
use App\Models\RishtaRequest;

class AssistedListingController extends Controller
{
    public function index(Request $request)
    {
        $query = AssistedListing::query()->where('listing_status', 'published');

        if ($request->filled('profile_code')) {
            $code = ltrim(trim((string) $request->profile_code), '#');
            if ($code !== '') {
                $query->where('listing_code', 'like', "%{$code}%");
            }
        }

        if ($request->filled('listing_code')) {
            $code = ltrim(trim((string) $request->listing_code), '#');
            if ($code !== '') {
                $query->where('listing_code', 'like', "%{$code}%");
            }
        }

        if ($request->filled('gender')) {
            $query->where('gender', $request->gender);
        }

        // Assisted listings are domestic Pakistan listings unless city explicitly indicates otherwise
        if ($request->filled('country')) {
            $countryFilter = trim((string) $request->country);
            $pkCities = array_keys(ProfileOptions::CITIES);
            if ($countryFilter === 'overseas') {
                $query->whereNotIn('city', $pkCities);
            } elseif ($countryFilter !== 'Pakistan') {
                $query->where('city', 'like', "%{$countryFilter}%");
            }
        }

        if ($request->filled('city')) {
            $cityFilter = trim((string) $request->city);
            if (strcasecmp($cityFilter, 'overseas') === 0) {
                $query->whereNotIn('city', array_keys(ProfileOptions::CITIES));
            } elseif (isset(ProfileOptions::CITIES[$cityFilter])) {
                $query->where('city', $cityFilter);
            } else {
                $query->where('city', 'like', "%{$cityFilter}%");
            }
        }

        if ($request->filled('min_age')) {
            $maxDob = now()->subYears($request->min_age)->format('Y-m-d');
            $query->where('date_of_birth', '<=', $maxDob);
        }

        if ($request->filled('max_age')) {
            $minDob = now()->subYears($request->max_age + 1)->format('Y-m-d');
            $query->where('date_of_birth', '>', $minDob);
        }

        // Faith Filters
        if ($request->filled('religion')) {
            $query->where('religion', $request->religion);
        }

        if ($request->filled('sect')) {
            $sect = trim((string) $request->sect);
            if (strcasecmp($sect, 'Ahle Hadith') === 0 || strcasecmp($sect, 'Ahle-Hadith') === 0) {
                $query->whereIn('sect', ['Ahle-Hadith', 'Ahle Hadith']);
            } else {
                $query->where('sect', $sect);
            }
        }

        // Education Filter (canonical matching at or above specified level)
        if ($request->filled('education')) {
            $qualifyingEducations = ProfileOptions::getEducationsAtOrAbove($request->education);
            $query->whereIn('education', $qualifyingEducations);
        }

        // Profession & Marital Status
        if ($request->filled('profession')) {
            $query->where('profession', $request->profession);
        }

        if ($request->filled('marital_status')) {
            $query->where('marital_status', $request->marital_status);
        }

        // Height Boundaries
        if ($request->filled('min_height')) {
            $query->where('height', '>=', $request->integer('min_height'));
        }

        if ($request->filled('max_height')) {
            $query->where('height', '<=', $request->integer('max_height'));
        }

        // Filter out listings hidden by the authenticated user
        $user = $request->user('sanctum');
        if ($user && $user->profile) {
            $excludedListingIds = \App\Models\MatchExclusion::where('source_type', 'profile')
                ->where('source_id', $user->profile->id)
                ->where('target_type', 'assisted')
                ->pluck('target_id');

            if ($excludedListingIds->isNotEmpty()) {
                $query->whereNotIn('id', $excludedListingIds);
            }
        }

        $listings = $query->latest()->paginate($request->per_page ?? 15);

        return AssistedListingPublicResource::collection($listings);
    }

    public function show($listing_code)
    {
        $listing = AssistedListing::where('listing_code', $listing_code)
            ->where('listing_status', 'published')
            ->firstOrFail();

        return new AssistedListingPublicResource($listing);
    }

    public function myInquiries(Request $request)
    {
        $user = $request->user();

        $inquiries = AssistedListingInterest::with('assistedListing')
            ->where('user_id', $user->id)
            ->latest()
            ->paginate($request->integer('per_page', 12));

        $items = collect($inquiries->items())->map(function ($interest) {
            $listing = $interest->assistedListing;
            return [
                'id' => $interest->id,
                'status' => $interest->status,
                'message' => $interest->message,
                'submitter_name' => $interest->submitter_name,
                'submitter_contact' => $interest->submitter_contact,
                'admin_notes' => $interest->admin_notes,
                'admin_message' => $interest->admin_message,
                'last_sender' => $interest->last_sender,
                'can_reply' => $interest->canUserReply(),
                'conversation' => $interest->conversation ?? [],
                'admin_messaged_at' => $interest->admin_messaged_at ? $interest->admin_messaged_at->toISOString() : null,
                'user_replied_at' => $interest->user_replied_at ? $interest->user_replied_at->toISOString() : null,
                'created_at' => $interest->created_at ? $interest->created_at->toISOString() : null,
                'listing' => $listing ? [
                    'id' => $listing->id,
                    'listing_code' => $listing->listing_code,
                    'gender' => $listing->gender,
                    'age' => $listing->date_of_birth ? $listing->date_of_birth->age : null,
                    'city' => $listing->city,
                    'education' => $listing->education,
                    'profession' => $listing->profession,
                    'marital_status' => $listing->marital_status,
                    'religion' => $listing->religion,
                    'sect' => $listing->sect,
                    'public_about' => $listing->public_about,
                    'listing_status' => $listing->listing_status,
                    'identity_verified' => !is_null($listing->identity_verified_at),
                ] : null,
            ];
        });

        return response()->json([
            'success' => true,
            'data' => $items,
            'meta' => [
                'current_page' => $inquiries->currentPage(),
                'last_page' => $inquiries->lastPage(),
                'per_page' => $inquiries->perPage(),
                'total' => $inquiries->total(),
            ],
        ]);
    }

    /**
     * User submits a turn-based single reply to the admin's message.
     */
    public function replyInquiry(Request $request, $id)
    {
        $user = $request->user();
        $interest = AssistedListingInterest::where('id', $id)
            ->where('user_id', $user->id)
            ->first();

        if (!$interest) {
            return response()->json([
                'success' => false,
                'message' => 'Assisted inquiry not found.',
            ], 404);
        }

        if (!$interest->canUserReply()) {
            return response()->json([
                'success' => false,
                'message' => 'You cannot reply right now. You can only send one reply after an admin message, and must await the coordinator\'s next response.',
            ], 422);
        }

        $validated = $request->validate([
            'message' => ['required', 'string', 'min:2', 'max:2000'],
        ]);

        $replyText = trim($validated['message']);
        $conversation = is_array($interest->conversation) ? $interest->conversation : [];
        $conversation[] = [
            'sender' => 'user',
            'sender_name' => $interest->submitter_name ?: ($user->profile?->profile_code ? "Member #{$user->profile->profile_code}" : $user->name),
            'message' => $replyText,
            'created_at' => now()->toISOString(),
        ];

        $interest->update([
            'conversation' => $conversation,
            'last_sender' => 'user',
            'user_replied_at' => now(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Your reply has been sent to the matchmaker. You will be notified when they respond.',
            'data' => [
                'id' => $interest->id,
                'last_sender' => $interest->last_sender,
                'can_reply' => false,
                'conversation' => $interest->conversation,
                'user_replied_at' => $interest->user_replied_at->toISOString(),
            ],
        ]);
    }

    public function submitInterest(SubmitInterestRequest $request, $listing_code)
    {
        $listing = AssistedListing::where('listing_code', $listing_code)
            ->where('listing_status', 'published')
            ->firstOrFail();

        $user = $request->user();

        // Enforce that authenticated user has created their matrimonial profile
        if (!$user->profile) {
            return response()->json([
                'message' => 'Please create your matrimonial profile first before expressing interest, so the candidate family can review your biodata.',
                'error_code' => 'PROFILE_REQUIRED'
            ], 422);
        }

        // Enforce that authenticated user has completed identity verification (CNIC + Live Selfie)
        if (!$user->isIdentityVerified()) {
            $verification = $user->latestIdentityVerification();
            return response()->json([
                'message' => 'Identity verification (CNIC + Live Selfie) is required before expressing interest in assisted listings.',
                'error_code' => 'IDENTITY_VERIFICATION_REQUIRED',
                'verification_status' => $verification ? $verification->status : 'none',
                'rejection_reason' => $verification ? $verification->rejection_reason : null,
            ], 403);
        }

        $validated = $request->validated();
        $contactValue = trim((string) ($validated['submitter_contact'] ?? ''));

        // 1. Prevent duplicate interest on the exact same listing (active or sent within last 24h)
        $alreadyInterested = AssistedListingInterest::where('assisted_listing_id', $listing->id)
            ->where(function ($q) use ($user, $contactValue) {
                $q->where('user_id', $user->id);
                if ($contactValue !== '') {
                    $q->orWhere('submitter_contact', $contactValue);
                }
            })
            ->where(function ($q) {
                $q->whereIn('status', [
                    AssistedListingInterest::STATUS_NEW,
                    AssistedListingInterest::STATUS_CONTACTED,
                    AssistedListingInterest::STATUS_IN_PROGRESS,
                    AssistedListingInterest::STATUS_INTRODUCED,
                ])->orWhere('created_at', '>=', now()->subHours(24));
            })
            ->exists();

        if ($alreadyInterested) {
            return response()->json([
                'message' => 'You have already submitted an interest for this listing.',
                'error_code' => 'DUPLICATE_ASSISTED_INTEREST',
            ], 429);
        }

        // 2. Daily Assisted Listing limit: max 1 assisted listing interest per day
        $todayAssistedCount = AssistedListingInterest::where(function ($q) use ($user, $contactValue) {
                $q->where('user_id', $user->id);
                if ($contactValue !== '') {
                    $q->orWhere('submitter_contact', $contactValue);
                }
            })
            ->where('created_at', '>=', now()->startOfDay())
            ->count();

        if ($todayAssistedCount >= 1) {
            return response()->json([
                'message' => 'You can express interest in up to 1 assisted listing per day. Please try again tomorrow.',
                'error_code' => 'ASSISTED_DAILY_LIMIT_REACHED',
            ], 429);
        }

        // 3. Regular proposals cross-check: block assisted interest if user already sent 3 regular proposals today
        $todayRegularCount = RishtaRequest::where('sender_id', $user->id)
            ->where('created_at', '>=', now()->startOfDay())
            ->count();

        if ($todayRegularCount >= 3) {
            return response()->json([
                'message' => 'You have already reached your daily limit of 3 rishta proposals today. Please try again tomorrow.',
                'error_code' => 'DAILY_PROPOSAL_LIMIT_REACHED',
            ], 429);
        }

        $interestData = [
            'assisted_listing_id' => $listing->id,
            'user_id' => $user->id,
            'submitter_name' => $validated['submitter_name'] ?? $user->name,
            'submitter_contact' => $validated['submitter_contact'] ?? $user->phone,
            'submitter_email' => $validated['submitter_email'] ?? $user->email,
            'message' => $validated['message'] ?? null,
            'status' => AssistedListingInterest::STATUS_NEW,
        ];

        $interest = AssistedListingInterest::create($interestData);

        return response()->json([
            'message' => 'Your interest has been submitted. An admin will review and may contact you.',
            'data' => $interest,
        ], 201);
    }
}
