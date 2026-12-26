<?php

use App\Http\Controllers\Api\Auth\AuthController;
use App\Http\Controllers\Api\Auth\EmailVerificationController;
use App\Http\Controllers\Api\Auth\PasswordResetController;
use App\Http\Controllers\Api\HealthCheckController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public Routes
|--------------------------------------------------------------------------
*/
Route::get('/health', HealthCheckController::class);
Route::get('/public/pricing', [\App\Http\Controllers\Api\Admin\AdminCreditController::class, 'publicPricing']);

// In-App Safety Reporting & Feedback (Google Play Child Safety Standards compliant)
Route::post('/safety/report', [\App\Http\Controllers\Api\SafetyReportController::class, 'store'])
    ->middleware('throttle:15,1');

// Assisted Profile Confirmation (public, token-based)
Route::get('/assisted/confirm/{token}', [\App\Http\Controllers\Api\AssistedConfirmationController::class, 'show']);
Route::post('/assisted/confirm/{token}', [\App\Http\Controllers\Api\AssistedConfirmationController::class, 'confirm']);

/*
|--------------------------------------------------------------------------
| Authentication Routes (/api/auth)
|--------------------------------------------------------------------------
*/
Route::prefix('auth')->group(function () {
    // Guest authentication
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:5,1');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');
    Route::post('/forgot-password', [PasswordResetController::class, 'forgot'])->middleware('throttle:3,15');
    Route::post('/reset-password', [PasswordResetController::class, 'reset'])->middleware('throttle:5,1');

    // Email verification link (accessed from email)
    Route::get('/email/verify/{id}/{hash}', [EmailVerificationController::class, 'verify'])
        ->middleware(['throttle:6,1'])
        ->name('verification.verify');

    // Authenticated session routes
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::put('/phone', [AuthController::class, 'updatePhone']);
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::delete('/account', [AuthController::class, 'deleteAccount'])->middleware('throttle:5,10');
        Route::post('/email/verification-notification', [EmailVerificationController::class, 'resend'])
            ->middleware('throttle:3,10');
    });
});

// Alias for standard Sanctum user endpoint
Route::middleware('auth:sanctum')->get('/user', [AuthController::class, 'me']);

/*
|--------------------------------------------------------------------------
| Profile & Partner Preferences Routes (/api/profile)
|--------------------------------------------------------------------------
*/
// Canonical profile options
Route::get('/profile/options', [\App\Http\Controllers\Api\Profile\ProfileController::class, 'getOptions']);

Route::middleware('auth:sanctum')->prefix('profile')->group(function () {
    Route::get('/', [\App\Http\Controllers\Api\Profile\ProfileController::class, 'show']);
    Route::post('/', [\App\Http\Controllers\Api\Profile\ProfileController::class, 'storeOrUpdate']);
    Route::put('/', [\App\Http\Controllers\Api\Profile\ProfileController::class, 'storeOrUpdate']);

    Route::get('/preview', [\App\Http\Controllers\Api\Profile\ProfileController::class, 'preview']);
    Route::get('/preferences', [\App\Http\Controllers\Api\Profile\ProfileController::class, 'getPreferences']);
    Route::put('/preferences', [\App\Http\Controllers\Api\Profile\ProfileController::class, 'updatePreferences']);

    Route::post('/activate', [\App\Http\Controllers\Api\Profile\ProfileController::class, 'activate']);
    Route::post('/hide', [\App\Http\Controllers\Api\Profile\ProfileController::class, 'hide']);
});

/*
|--------------------------------------------------------------------------
| Discovery & Candidate Search Routes (/api/discovery)
|--------------------------------------------------------------------------
*/
Route::prefix('discovery')->group(function () {
    Route::get('/profiles', [\App\Http\Controllers\Api\Discovery\DiscoveryController::class, 'index'])
        ->middleware('throttle:60,1');
    Route::get('/profiles/{profile_code}', [\App\Http\Controllers\Api\Discovery\DiscoveryController::class, 'show'])
        ->middleware('throttle:60,1');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/hidden-profiles', [\App\Http\Controllers\Api\Discovery\DiscoveryController::class, 'hiddenProfiles']);
        Route::post('/profiles/{profile_code}/hide', [\App\Http\Controllers\Api\Discovery\DiscoveryController::class, 'hideProfile']);
        Route::delete('/profiles/{profile_code}/hide', [\App\Http\Controllers\Api\Discovery\DiscoveryController::class, 'unhideProfile']);
    });

    Route::post('/profiles/{profile_code}/inquire', [\App\Http\Controllers\Api\ProfileInquiry\ProfileInquiryController::class, 'submit'])
        ->middleware('throttle:10,1');
});

/*
|--------------------------------------------------------------------------
| Public Assisted Listings Routes (/api/listings)
|--------------------------------------------------------------------------
*/
Route::prefix('listings')->group(function () {
    Route::get('/', [\App\Http\Controllers\Api\Listings\AssistedListingController::class, 'index'])
        ->middleware('throttle:60,1');
    Route::get('/my-inquiries', [\App\Http\Controllers\Api\Listings\AssistedListingController::class, 'myInquiries'])
        ->middleware('auth:sanctum');
    Route::get('/{listing_code}', [\App\Http\Controllers\Api\Listings\AssistedListingController::class, 'show'])
        ->middleware('throttle:60,1');
    Route::post('/{listing_code}/interest', [\App\Http\Controllers\Api\Listings\AssistedListingController::class, 'submitInterest'])
        ->middleware(['auth:sanctum', 'throttle:10,1']);
});

/*
|--------------------------------------------------------------------------
| Shortlists Routes (/api/shortlists)
|--------------------------------------------------------------------------
*/
Route::middleware('auth:sanctum')->prefix('shortlists')->group(function () {
    Route::get('/', [\App\Http\Controllers\Api\Requests\ShortlistController::class, 'index']);
    Route::post('/', [\App\Http\Controllers\Api\Requests\ShortlistController::class, 'store']);
    Route::delete('/{profile_code}', [\App\Http\Controllers\Api\Requests\ShortlistController::class, 'destroy']);
});

/*
|--------------------------------------------------------------------------
| Rishta Requests Routes (/api/requests)
|--------------------------------------------------------------------------
*/
Route::middleware('auth:sanctum')->prefix('requests')->group(function () {
    Route::get('/', [\App\Http\Controllers\Api\Requests\RishtaRequestController::class, 'index']);
    Route::get('/counts', [\App\Http\Controllers\Api\Requests\RishtaRequestController::class, 'counts']);
    Route::get('/assisted-inquiries', [\App\Http\Controllers\Api\Listings\AssistedListingController::class, 'myInquiries']);
    Route::post('/assisted-inquiries/{id}/reply', [\App\Http\Controllers\Api\Listings\AssistedListingController::class, 'replyInquiry']);
    Route::post('/', [\App\Http\Controllers\Api\Requests\RishtaRequestController::class, 'store'])->middleware('throttle:10,1');
    Route::get('/sent', [\App\Http\Controllers\Api\Requests\RishtaRequestController::class, 'sent']);
    Route::get('/received', [\App\Http\Controllers\Api\Requests\RishtaRequestController::class, 'received']);
    Route::get('/chats', [\App\Http\Controllers\Api\Requests\ProposalMessageController::class, 'activeChats']);
    Route::get('/{request_code}', [\App\Http\Controllers\Api\Requests\RishtaRequestController::class, 'show']);
    Route::get('/{request_code}/messages', [\App\Http\Controllers\Api\Requests\ProposalMessageController::class, 'index']);
    Route::post('/{request_code}/messages', [\App\Http\Controllers\Api\Requests\ProposalMessageController::class, 'store'])->middleware('throttle:20,1');
    Route::post('/{request_code}/accept', [\App\Http\Controllers\Api\Requests\RishtaRequestController::class, 'accept']);
    Route::post('/{request_code}/reply', [\App\Http\Controllers\Api\Requests\RishtaRequestController::class, 'reply']);
    Route::post('/{request_code}/edit', [\App\Http\Controllers\Api\Requests\RishtaRequestController::class, 'editProposal']);
    Route::post('/{request_code}/request-verification', [\App\Http\Controllers\Api\Requests\RishtaRequestController::class, 'requestVerification']);
    Route::post('/{request_code}/upload-photo', [\App\Http\Controllers\Api\Requests\RishtaRequestController::class, 'uploadPhoto']);
    Route::get('/{request_code}/view-photo', [\App\Http\Controllers\Api\Requests\RishtaRequestController::class, 'viewPhoto']);
    Route::get('/{request_code}/view-my-photo', [\App\Http\Controllers\Api\Requests\RishtaRequestController::class, 'viewMyPhoto']);
    Route::post('/{request_code}/photo/payment/initiate', [\App\Http\Controllers\Api\Payments\PaymentController::class, 'initiatePhotoPayment']);
    Route::post('/{request_code}/photo/payment/submit-proof', [\App\Http\Controllers\Api\Payments\PaymentController::class, 'submitManualPhotoProof'])->middleware('throttle:10,1');
    Route::post('/{request_code}/share-nic', [\App\Http\Controllers\Api\Requests\RishtaRequestController::class, 'shareNic']);
    Route::post('/{request_code}/decline', [\App\Http\Controllers\Api\Requests\RishtaRequestController::class, 'decline']);
    Route::post('/{request_code}/cancel', [\App\Http\Controllers\Api\Requests\RishtaRequestController::class, 'cancel']);

    // Phase 5: Payment (Rs. 2500 initiator payment)
    Route::post('/{request_code}/payment/initiate', [\App\Http\Controllers\Api\Payments\PaymentController::class, 'initiate']);
    Route::post('/{request_code}/payment/submit-proof', [\App\Http\Controllers\Api\Payments\PaymentController::class, 'submitManualProof'])->middleware('throttle:10,1');

    // Phase 5: Mutual OTP verification & Contact details unlock
    Route::get('/{request_code}/unlock/status', [\App\Http\Controllers\Api\Unlock\ContactUnlockController::class, 'status']);
    Route::post('/{request_code}/unlock/use-credit', [\App\Http\Controllers\Api\Unlock\ContactUnlockController::class, 'useCredit']);
    Route::post('/{request_code}/otp/send', [\App\Http\Controllers\Api\Unlock\ContactUnlockController::class, 'sendOtp']);
    Route::post('/{request_code}/otp/verify', [\App\Http\Controllers\Api\Unlock\ContactUnlockController::class, 'verifyOtp']);
    Route::get('/{request_code}/contact', [\App\Http\Controllers\Api\Unlock\ContactUnlockController::class, 'showContact']);
});

/*
|--------------------------------------------------------------------------
| Payment Verification Routes (/api/payments)
|--------------------------------------------------------------------------
*/
Route::middleware('auth:sanctum')->prefix('payments')->group(function () {
    Route::post('/{payment_uuid}/verify', [\App\Http\Controllers\Api\Payments\PaymentController::class, 'verify']);
});

// Safepay Asynchronous Server Webhook
Route::post('/payments/safepay/webhook', [\App\Http\Controllers\Api\Payments\PaymentController::class, 'safepayWebhook']);

/*
|--------------------------------------------------------------------------
| User Verification Routes (/api/verifications)
|--------------------------------------------------------------------------
*/
Route::middleware('auth:sanctum')->prefix('verifications')->group(function () {
    Route::get('/', [\App\Http\Controllers\Api\Verification\VerificationController::class, 'index']);
    Route::post('/identity', [\App\Http\Controllers\Api\Verification\VerificationController::class, 'submitIdentity'])->middleware('throttle:10,1');
    Route::post('/education', [\App\Http\Controllers\Api\Verification\VerificationController::class, 'submitEducation'])->middleware('throttle:10,1');
    Route::delete('/{id}', [\App\Http\Controllers\Api\Verification\VerificationController::class, 'destroy']);
});

/*
|--------------------------------------------------------------------------
| In-App User Notifications Routes (/api/notifications)
|--------------------------------------------------------------------------
*/
Route::middleware('auth:sanctum')->prefix('notifications')->group(function () {
    Route::get('/', [\App\Http\Controllers\Api\Notification\NotificationController::class, 'index']);
    Route::post('/read-all', [\App\Http\Controllers\Api\Notification\NotificationController::class, 'markAllAsRead']);
    Route::post('/mark-all-read', [\App\Http\Controllers\Api\Notification\NotificationController::class, 'markAllAsRead']);
    Route::post('/{announcement}/read', [\App\Http\Controllers\Api\Notification\NotificationController::class, 'markAsRead']);
});

/*
|--------------------------------------------------------------------------
| Admin Portal Routes (/api/admin)
|--------------------------------------------------------------------------
*/
Route::middleware(['auth:sanctum', 'admin'])->prefix('admin')->group(function () {
    // Analytics & Metrics
    Route::get('/metrics', [\App\Http\Controllers\Api\Admin\AdminDashboardController::class, 'metrics']);

    // User Management & Moderation
    Route::get('/users', [\App\Http\Controllers\Api\Admin\AdminUserController::class, 'index']);
    Route::get('/users/{id}', [\App\Http\Controllers\Api\Admin\AdminUserController::class, 'show']);
    Route::post('/users/{id}/suspend', [\App\Http\Controllers\Api\Admin\AdminUserController::class, 'suspend']);
    Route::post('/users/{id}/activate', [\App\Http\Controllers\Api\Admin\AdminUserController::class, 'activate']);
    Route::post('/users/{id}/role', [\App\Http\Controllers\Api\Admin\AdminUserController::class, 'updateRole']);
    Route::post('/users/{id}/cnic', [\App\Http\Controllers\Api\Admin\AdminCreditController::class, 'saveUserCnic']);
    Route::post('/users/{id}/credits', [\App\Http\Controllers\Api\Admin\AdminCreditController::class, 'adjustUserCredits']);
    Route::delete('/users/{id}', [\App\Http\Controllers\Api\Admin\AdminUserController::class, 'destroy']);

    // Unlock Credits Settings, CNIC Registry & Bulk Grants
    Route::get('/credits/settings', [\App\Http\Controllers\Api\Admin\AdminCreditController::class, 'settings']);
    Route::put('/credits/settings', [\App\Http\Controllers\Api\Admin\AdminCreditController::class, 'updateSettings']);
    Route::post('/credits/bulk-grant', [\App\Http\Controllers\Api\Admin\AdminCreditController::class, 'bulkGrantCredits']);
    Route::get('/cnic-records', [\App\Http\Controllers\Api\Admin\AdminCreditController::class, 'cnicRecords']);

    // Profile Moderation
    Route::get('/profiles', [\App\Http\Controllers\Api\Admin\AdminProfileController::class, 'index']);
    Route::get('/profiles/{id}', [\App\Http\Controllers\Api\Admin\AdminProfileController::class, 'show']);
    Route::post('/profiles/{id}/status', [\App\Http\Controllers\Api\Admin\AdminProfileController::class, 'updateStatus']);
    Route::post('/profiles/{id}/about-approval', [\App\Http\Controllers\Api\Admin\AdminProfileController::class, 'updateAboutApproval']);
    Route::post('/profiles/{id}/family-background-approval', [\App\Http\Controllers\Api\Admin\AdminProfileController::class, 'updateFamilyBackgroundApproval']);
    Route::post('/profiles/{id}/gender', [\App\Http\Controllers\Api\Admin\AdminProfileController::class, 'updateGender']);
    Route::post('/profiles/{id}/field', [\App\Http\Controllers\Api\Admin\AdminProfileController::class, 'updateField']);
    Route::delete('/profiles/{id}', [\App\Http\Controllers\Api\Admin\AdminProfileController::class, 'destroy']);

    // Verification Review & Document Streaming
    Route::get('/verifications', [\App\Http\Controllers\Api\Admin\AdminVerificationController::class, 'index']);
    Route::get('/verifications/{id}', [\App\Http\Controllers\Api\Admin\AdminVerificationController::class, 'show']);
    Route::get('/verifications/{id}/document/{side?}', [\App\Http\Controllers\Api\Admin\AdminVerificationController::class, 'viewDocument']);
    Route::post('/verifications/{id}/approve', [\App\Http\Controllers\Api\Admin\AdminVerificationController::class, 'approve']);
    Route::post('/verifications/{id}/reject', [\App\Http\Controllers\Api\Admin\AdminVerificationController::class, 'reject']);
    Route::post('/verifications/{id}/holder-type', [\App\Http\Controllers\Api\Admin\AdminVerificationController::class, 'updateHolderType']);
    Route::delete('/verifications/{id}', [\App\Http\Controllers\Api\Admin\AdminVerificationController::class, 'destroy']);
    Route::post('/verifications/purge', [\App\Http\Controllers\Api\Admin\AdminVerificationController::class, 'purge']);

    // Requests Oversight & Intervention
    Route::get('/requests', [\App\Http\Controllers\Api\Admin\AdminActivityController::class, 'requests']);
    Route::post('/requests/{id}/approve', [\App\Http\Controllers\Api\Admin\AdminActivityController::class, 'approveProposal']);
    Route::post('/requests/{id}/reject', [\App\Http\Controllers\Api\Admin\AdminActivityController::class, 'rejectProposal']);
    Route::post('/requests/{id}/request-revision', [\App\Http\Controllers\Api\Admin\AdminActivityController::class, 'requestRevisionProposal']);
    Route::post('/requests/{id}/approve-photo', [\App\Http\Controllers\Api\Admin\AdminActivityController::class, 'approvePhoto']);
    Route::post('/requests/{id}/reject-photo', [\App\Http\Controllers\Api\Admin\AdminActivityController::class, 'rejectPhoto']);
    Route::get('/requests/{id}/view-photo', [\App\Http\Controllers\Api\Admin\AdminActivityController::class, 'viewCandidatePhoto']);
    Route::post('/requests/{id}/cancel', [\App\Http\Controllers\Api\Admin\AdminActivityController::class, 'cancelRequest']);

    // Financial & Contact Unlock Logs
    Route::get('/payments', [\App\Http\Controllers\Api\Admin\AdminActivityController::class, 'payments']);
    Route::post('/payments/{id}/approve', [\App\Http\Controllers\Api\Admin\AdminActivityController::class, 'approvePayment']);
    Route::post('/payments/{id}/reject', [\App\Http\Controllers\Api\Admin\AdminActivityController::class, 'rejectPayment']);
    Route::get('/payments/{id}/receipt', [\App\Http\Controllers\Api\Admin\AdminActivityController::class, 'viewReceipt']);
    Route::delete('/payments/{id}/receipt', [\App\Http\Controllers\Api\Admin\AdminActivityController::class, 'deleteReceipt']);
    Route::get('/unlocks', [\App\Http\Controllers\Api\Admin\AdminActivityController::class, 'unlocks']);

    // Assisted Matchmaking
    Route::prefix('assisted')->group(function () {
        Route::post('/create-profile', [\App\Http\Controllers\Api\Admin\AdminAssistedController::class, 'createProfile']);
        Route::get('/profiles', [\App\Http\Controllers\Api\Admin\AdminAssistedController::class, 'listAssistedProfiles']);
        Route::get('/profiles/{id}', [\App\Http\Controllers\Api\Admin\AdminAssistedController::class, 'showAssistedProfile']);
        Route::put('/profiles/{id}', [\App\Http\Controllers\Api\Admin\AdminAssistedController::class, 'updateAssistedProfile']);
        Route::post('/profiles/{id}/resend-confirmation', [\App\Http\Controllers\Api\Admin\AdminAssistedController::class, 'resendConfirmation']);
        Route::post('/profiles/{id}/search-matches', [\App\Http\Controllers\Api\Admin\AdminAssistedController::class, 'searchMatches']);
        Route::post('/profiles/{id}/send-proposal', [\App\Http\Controllers\Api\Admin\AdminAssistedController::class, 'sendProposal']);
        Route::get('/profiles/{id}/proposals', [\App\Http\Controllers\Api\Admin\AdminAssistedController::class, 'listProposals']);
    });

    // Admin Assisted Listings (New non-account profiles)
    Route::prefix('listings')->group(function () {
        Route::get('/', [\App\Http\Controllers\Api\Admin\AdminAssistedListingController::class, 'index']);
        Route::post('/', [\App\Http\Controllers\Api\Admin\AdminAssistedListingController::class, 'store']);
        Route::get('/{assistedListing}', [\App\Http\Controllers\Api\Admin\AdminAssistedListingController::class, 'show']);
        Route::put('/{assistedListing}', [\App\Http\Controllers\Api\Admin\AdminAssistedListingController::class, 'update']);
        Route::delete('/{assistedListing}', [\App\Http\Controllers\Api\Admin\AdminAssistedListingController::class, 'destroy']);
        Route::post('/{assistedListing}/unpublish', [\App\Http\Controllers\Api\Admin\AdminAssistedListingController::class, 'unpublish']);
        Route::post('/{assistedListing}/otp/send', [\App\Http\Controllers\Api\Admin\AdminAssistedListingController::class, 'sendOtp']);
        Route::post('/{assistedListing}/otp/verify', [\App\Http\Controllers\Api\Admin\AdminAssistedListingController::class, 'verifyOtp']);
        Route::post('/{assistedListing}/verification', [\App\Http\Controllers\Api\Admin\AdminAssistedListingController::class, 'toggleVerification']);
        Route::post('/{assistedListing}/convert', [\App\Http\Controllers\Api\Admin\AdminAssistedListingController::class, 'convert']);

        // Listing Interests
        Route::get('/interests/awaiting-replies-count', [\App\Http\Controllers\Api\Admin\AdminListingInterestController::class, 'awaitingRepliesCount']);
        Route::get('/{assistedListing}/interests', [\App\Http\Controllers\Api\Admin\AdminListingInterestController::class, 'index']);
        Route::get('/{assistedListing}/interests/{interest}', [\App\Http\Controllers\Api\Admin\AdminListingInterestController::class, 'show']);
        Route::post('/{assistedListing}/interests/{interest}/status', [\App\Http\Controllers\Api\Admin\AdminListingInterestController::class, 'updateStatus']);
        Route::post('/{assistedListing}/interests/{interest}/notes', [\App\Http\Controllers\Api\Admin\AdminListingInterestController::class, 'addNotes']);
        Route::post('/{assistedListing}/interests/{interest}/message', [\App\Http\Controllers\Api\Admin\AdminListingInterestController::class, 'sendMessage']);
        Route::delete('/{assistedListing}/interests/{interest}', [\App\Http\Controllers\Api\Admin\AdminListingInterestController::class, 'destroy']);
    });

    // Proposal Q&A Messages Moderation
    Route::prefix('proposal-messages')->group(function () {
        Route::get('/', [\App\Http\Controllers\Api\Admin\AdminProposalMessageController::class, 'index']);
        Route::post('/settings', [\App\Http\Controllers\Api\Admin\AdminProposalMessageController::class, 'updateSettings']);
        Route::post('/purge-old', [\App\Http\Controllers\Api\Admin\AdminProposalMessageController::class, 'purgeOld']);
        Route::post('/{id}/approve', [\App\Http\Controllers\Api\Admin\AdminProposalMessageController::class, 'approve']);
        Route::post('/{id}/reject', [\App\Http\Controllers\Api\Admin\AdminProposalMessageController::class, 'reject']);
        Route::delete('/{id}', [\App\Http\Controllers\Api\Admin\AdminProposalMessageController::class, 'destroy']);
    });

    // Candidate Profile Direct Inquiries (Matchmaker Assisted)
    Route::prefix('inquiries')->group(function () {
        Route::get('/', [\App\Http\Controllers\Api\Admin\AdminProfileInquiryController::class, 'index']);
        Route::post('/{id}/status', [\App\Http\Controllers\Api\Admin\AdminProfileInquiryController::class, 'updateStatus']);
        Route::post('/{id}/notes', [\App\Http\Controllers\Api\Admin\AdminProfileInquiryController::class, 'addNotes']);
        Route::delete('/{id}', [\App\Http\Controllers\Api\Admin\AdminProfileInquiryController::class, 'destroy']);
    });

    // Assisted Profile Submissions (Customer facing)
    Route::prefix('assisted-submissions')->group(function () {
        Route::get('/', [\App\Http\Controllers\Admin\AssistedProfileSubmissionController::class, 'index']);
        Route::get('/{id}', [\App\Http\Controllers\Admin\AssistedProfileSubmissionController::class, 'show']);
        Route::post('/{id}/approve', [\App\Http\Controllers\Admin\AssistedProfileSubmissionController::class, 'approve']);
        Route::post('/{id}/reject', [\App\Http\Controllers\Admin\AssistedProfileSubmissionController::class, 'reject']);
    });

    // Social Media Publication Requests
    Route::prefix('social-media-publication-requests')->group(function () {
        Route::get('/', [\App\Http\Controllers\Admin\SocialMediaPublicationRequestController::class, 'index']);
        Route::get('/{id}', [\App\Http\Controllers\Admin\SocialMediaPublicationRequestController::class, 'show']);
        Route::post('/{id}/approve', [\App\Http\Controllers\Admin\SocialMediaPublicationRequestController::class, 'approve']);
        Route::post('/{id}/reject', [\App\Http\Controllers\Admin\SocialMediaPublicationRequestController::class, 'reject']);
        Route::post('/{id}/mark-published', [\App\Http\Controllers\Admin\SocialMediaPublicationRequestController::class, 'markPublished']);
        Route::post('/{id}/mark-removed', [\App\Http\Controllers\Admin\SocialMediaPublicationRequestController::class, 'markRemoved']);
    });

    // Portfolio CMS Admin Routes
    Route::prefix('portfolio')->group(function () {
        Route::get('/settings', [\App\Http\Controllers\Api\Admin\AdminPortfolioController::class, 'getSettings']);
        Route::post('/settings', [\App\Http\Controllers\Api\Admin\AdminPortfolioController::class, 'updateSettings']);
        Route::get('/items', [\App\Http\Controllers\Api\Admin\AdminPortfolioController::class, 'getItems']);
        Route::post('/items', [\App\Http\Controllers\Api\Admin\AdminPortfolioController::class, 'storeItem']);
        Route::put('/items/{id}', [\App\Http\Controllers\Api\Admin\AdminPortfolioController::class, 'updateItem']);
        Route::delete('/items/{id}', [\App\Http\Controllers\Api\Admin\AdminPortfolioController::class, 'destroyItem']);
    });

    // Matchmaker Engine
    Route::prefix('matchmaker')->group(function () {
        Route::get('/candidates', [\App\Http\Controllers\Api\Admin\AdminMatchmakerController::class, 'getCandidates']);
        Route::post('/matches', [\App\Http\Controllers\Api\Admin\AdminMatchmakerController::class, 'findMatches']);
        Route::post('/exclude', [\App\Http\Controllers\Api\Admin\AdminMatchmakerController::class, 'excludeMatch']);
    });

    // Admin Communications (Email & messaging)
    Route::prefix('communications')->group(function () {
        Route::post('/send-email', [\App\Http\Controllers\Api\Admin\AdminCommunicationController::class, 'sendEmail']);
        Route::post('/log-contact', [\App\Http\Controllers\Api\Admin\AdminCommunicationController::class, 'logContact']);
    });

    // System Database Backups
    Route::prefix('backup')->group(function () {
        Route::get('/info', [\App\Http\Controllers\Api\Admin\AdminBackupController::class, 'info']);
        Route::post('/create', [\App\Http\Controllers\Api\Admin\AdminBackupController::class, 'create']);
        Route::get('/download/{filename}', [\App\Http\Controllers\Api\Admin\AdminBackupController::class, 'download']);
        Route::delete('/{filename}', [\App\Http\Controllers\Api\Admin\AdminBackupController::class, 'delete']);
    });

    // Candidate Verification Links
    Route::prefix('verification-links')->group(function () {
        Route::post('/generate', [\App\Http\Controllers\Api\Verification\CandidateVerificationLinkController::class, 'generateLink']);
        Route::post('/direct-upload', [\App\Http\Controllers\Api\Verification\CandidateVerificationLinkController::class, 'directUpload']);
        Route::get('/', [\App\Http\Controllers\Api\Verification\CandidateVerificationLinkController::class, 'listLinks']);
        Route::get('/{id}/document/{side?}', [\App\Http\Controllers\Api\Verification\CandidateVerificationLinkController::class, 'viewDocument']);
        Route::post('/{id}/approve', [\App\Http\Controllers\Api\Verification\CandidateVerificationLinkController::class, 'approve']);
        Route::post('/{id}/reject', [\App\Http\Controllers\Api\Verification\CandidateVerificationLinkController::class, 'reject']);
        Route::delete('/{id}', [\App\Http\Controllers\Api\Verification\CandidateVerificationLinkController::class, 'destroy']);
    });

    // Admin In-App Announcements / Broadcasts
    Route::prefix('announcements')->group(function () {
        Route::get('/', [\App\Http\Controllers\Api\Admin\AdminAnnouncementController::class, 'index']);
        Route::post('/', [\App\Http\Controllers\Api\Admin\AdminAnnouncementController::class, 'store']);
        Route::delete('/{announcement}', [\App\Http\Controllers\Api\Admin\AdminAnnouncementController::class, 'destroy']);
    });

    // Admin Direct Mobile Push Notifications
    Route::prefix('push-notifications')->group(function () {
        Route::post('/search-candidate', [\App\Http\Controllers\Api\Admin\AdminPushNotificationController::class, 'searchCandidate']);
        Route::post('/send', [\App\Http\Controllers\Api\Admin\AdminPushNotificationController::class, 'sendPush']);
        Route::get('/broadcast-stats', [\App\Http\Controllers\Api\Admin\AdminPushNotificationController::class, 'broadcastStats']);
        Route::post('/broadcast', [\App\Http\Controllers\Api\Admin\AdminPushNotificationController::class, 'broadcastPush']);
        Route::get('/logs', [\App\Http\Controllers\Api\Admin\AdminPushNotificationController::class, 'logs']);
    });
});

// Public Magic Link Document Verification (Token-secured, no login needed)
Route::prefix('public/verify-doc')->group(function () {
    Route::get('/{token}', [\App\Http\Controllers\Api\Verification\CandidateVerificationLinkController::class, 'showPublic'])
        ->middleware('throttle:30,1');
    Route::post('/{token}/submit', [\App\Http\Controllers\Api\Verification\CandidateVerificationLinkController::class, 'submitPublic'])
        ->middleware('throttle:10,1');
});

// User Social Media Publication Requests
Route::middleware('auth:sanctum')->prefix('social-media-publication-requests')->group(function () {
    Route::get('/', [\App\Http\Controllers\SocialMediaPublicationRequestController::class, 'index']);
    Route::get('/latest', [\App\Http\Controllers\SocialMediaPublicationRequestController::class, 'latest']);
    Route::post('/', [\App\Http\Controllers\SocialMediaPublicationRequestController::class, 'store']);
    Route::post('/{id}/remove', [\App\Http\Controllers\SocialMediaPublicationRequestController::class, 'remove']);
});

// Public Assisted Profile Submission (No auth required)
Route::post('/assisted-submissions', [\App\Http\Controllers\AssistedProfileSubmissionController::class, 'store']);


// External Portfolio API (Public)
Route::get('/portfolio/data', [\App\Http\Controllers\Api\PortfolioController::class, 'index']);

// User Push Notification Token Registration & Testing
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/user/push-token', [\App\Http\Controllers\Api\NotificationController::class, 'updatePushToken']);
    Route::post('/user/push-token/test', [\App\Http\Controllers\Api\NotificationController::class, 'sendTestPush']);
});

