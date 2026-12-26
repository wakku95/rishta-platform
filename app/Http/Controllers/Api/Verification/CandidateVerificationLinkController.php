<?php

namespace App\Http\Controllers\Api\Verification;

use App\Http\Controllers\Controller;
use App\Models\AssistedListing;
use App\Models\CandidateVerificationRequest;
use App\Models\Profile;
use App\Services\Credits\CreditAndCnicService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use InvalidArgumentException;
use RuntimeException;
use Symfony\Component\HttpFoundation\Response;

class CandidateVerificationLinkController extends Controller
{
    use ApiResponse;

    protected string $storageDisk = 'local';
    protected string $storageFolder = 'verification_documents/links';

    /**
     * Admin: Generate or retrieve an active verification link for a candidate.
     */
    public function generateLink(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'candidate_type' => 'required|string|in:assisted,profile,registered',
            'candidate_id'   => 'required|integer',
            'document_type'  => 'nullable|string|max:50',
        ]);

        $type = $validated['candidate_type'] === 'registered' ? 'profile' : $validated['candidate_type'];
        $id = (int) $validated['candidate_id'];
        $docType = $validated['document_type'] ?? 'cnic';

        $candidateCode = '';
        $candidateName = null;
        $phone = null;

        if ($type === 'assisted') {
            $listing = AssistedListing::find($id);
            if (!$listing) {
                return $this->errorResponse('Assisted listing not found.', [], Response::HTTP_NOT_FOUND);
            }
            $candidateCode = $listing->listing_code;
            $candidateName = $listing->full_name ?? "Candidate #{$listing->listing_code}";
            $phone = $listing->contact_number;
        } else {
            $profile = Profile::with('user')->find($id);
            if (!$profile) {
                return $this->errorResponse('Profile not found.', [], Response::HTTP_NOT_FOUND);
            }
            $candidateCode = $profile->profile_code;
            $candidateName = $profile->user?->name ?? "Profile #{$profile->profile_code}";
            $phone = $profile->user?->phone;
        }

        // Check if an active unexpired request already exists for this document type
        $existing = CandidateVerificationRequest::where('candidate_type', $type)
            ->where('candidate_id', $id)
            ->where('document_type', $docType)
            ->where('status', 'pending')
            ->where('expires_at', '>', now())
            ->latest()
            ->first();

        if ($existing) {
            $record = $existing;
        } else {
            $token = Str::random(48);
            $record = CandidateVerificationRequest::create([
                'token' => $token,
                'candidate_type' => $type,
                'candidate_id' => $id,
                'candidate_code' => $candidateCode,
                'candidate_name' => $candidateName,
                'phone' => $phone,
                'document_type' => $docType,
                'status' => 'pending',
                'expires_at' => now()->addDays(7),
            ]);
        }

        $appUrl = rtrim(config('app.url', url('/')), '/');
        $verifyUrl = "{$appUrl}/verify-doc/{$record->token}";

        $docLabel = match($docType) {
            'salary_slip' => 'Salary Slip / Income Proof',
            'degree' => 'Educational Degree / Certificate',
            'photo' => 'Recent Matrimonial Photograph / Tasveer',
            'other' => 'Verification Document',
            default => 'CNIC / National ID (Front & Back)',
        };

        if ($docType === 'photo') {
            $whatsappMsg = "Assalam-o-Alaikum, RaabtaNow matrimonial matchmaking ke liye baraye meherbani is secure link par candidate ki ek halia tasveer (photograph) upload karein: {$verifyUrl}\n\nNote: Yeh tasveer 100% confidential rahegi aur sirf verified proposals ke liye watermark ke sath use hogi.";
        } elseif ($docType === 'cnic') {
            $whatsappMsg = "Assalam-o-Alaikum, RaabtaNow matrimonial profile verification ke liye baraye meherbani is secure link par apna CNIC (Front & Back) aur camera se Live Selfie photo capture karein: {$verifyUrl}\n\nNote: Aapka CNIC aur selfie 100% confidential rahegi aur kisi public user ko show nahi ki jayegi.";
        } else {
            $whatsappMsg = "Assalam-o-Alaikum, RaabtaNow Matrimonial profile verification ke liye baraye meherbani is secure link par apna {$docLabel} upload karein: {$verifyUrl}\n\nNote: Aapka document 100% confidential rahega aur kisi public user ko show nahi kiya jayega.";
        }

        return $this->successResponse([
            'id' => $record->id,
            'token' => $record->token,
            'url' => $verifyUrl,
            'whatsapp_message' => $whatsappMsg,
            'phone' => $phone,
            'candidate_code' => $candidateCode,
            'candidate_name' => $candidateName,
            'document_type' => $record->document_type,
            'status' => $record->status,
            'expires_at' => $record->expires_at->toIso8601String(),
        ], 'Verification link generated successfully.');
    }

    /**
     * Admin: List verification requests with status filters.
     */
    public function listLinks(Request $request): JsonResponse
    {
        $query = CandidateVerificationRequest::with('reviewer:id,name,email');

        if ($status = $request->input('status')) {
            $query->where('status', $status);
        }

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('candidate_code', 'like', "%{$search}%")
                  ->orWhere('candidate_name', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        $perPage = min((int) $request->input('per_page', 15), 50);
        $records = $query->latest()->paginate($perPage);

        return $this->successResponse($records, 'Verification requests retrieved.');
    }

    /**
     * Admin: Stream private document.
     */
    public function viewDocument(Request $request, int $id, string $side = 'front')
    {
        $record = CandidateVerificationRequest::find($id);
        if (!$record) {
            return response()->json(['message' => 'Record not found.'], Response::HTTP_NOT_FOUND);
        }

        $path = match ($side) {
            'back' => $record->document_back_path,
            'selfie' => $record->live_selfie_path,
            default => $record->document_front_path,
        };
        if (!$path || !Storage::disk($this->storageDisk)->exists($path)) {
            return response()->json(['message' => 'Document file not found.'], Response::HTTP_NOT_FOUND);
        }

        $mimeType = Storage::disk($this->storageDisk)->mimeType($path) ?: 'application/octet-stream';

        return Storage::disk($this->storageDisk)->response($path, null, [
            'Content-Type' => $mimeType,
            'Content-Disposition' => 'inline',
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'no-store, no-cache, private',
        ]);
    }

    /**
     * Admin: Approve verification (optionally saving CNIC number and granting eligible free credit).
     */
    public function approve(Request $request, int $id, CreditAndCnicService $creditService): JsonResponse
    {
        $record = CandidateVerificationRequest::find($id);
        if (!$record) {
            return $this->errorResponse('Verification record not found.', [], Response::HTTP_NOT_FOUND);
        }

        $validated = $request->validate([
            'notes' => ['nullable', 'string', 'max:500'],
            'cnic_number' => ['nullable', 'string', 'max:30'],
            'id_type' => ['nullable', 'string', 'in:auto,cnic,passport'],
            'allow_relink_deleted' => ['nullable', 'boolean'],
        ]);

        $rawCnic = trim((string) ($validated['cnic_number'] ?? ''));
        $idType = $validated['id_type'] ?? 'auto';
        $cnicResult = null;

        if ($rawCnic !== '' && in_array($record->candidate_type, ['candidate', 'profile'], true) && $record->document_type !== 'degree') {
            $profile = Profile::with('user.profile')->find($record->candidate_id);
            if ($profile && $profile->user) {
                try {
                    $cnicResult = $creditService->saveOrLinkCnic(
                        $profile->user,
                        $rawCnic,
                        $request->user(),
                        (bool) ($validated['allow_relink_deleted'] ?? false),
                        'Saved during candidate link verification approval',
                        true,
                        'candidate',
                        null,
                        false,
                        $idType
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
            }
        }

        $record->update([
            'status' => 'approved',
            'reviewed_at' => now(),
            'reviewed_by_user_id' => $request->user()?->id,
            'notes' => $validated['notes'] ?? null,
        ]);

        if ($record->candidate_type === 'assisted') {
            $listing = AssistedListing::find($record->candidate_id);
            if ($listing) {
                if (in_array($record->document_type, ['cnic', 'identity', 'photo', null])) {
                    $listing->update(['identity_verified_at' => now()]);
                } elseif ($record->document_type === 'degree') {
                    $listing->update(['education_verified_at' => now()]);
                }
            }
        } elseif (in_array($record->candidate_type, ['candidate', 'profile'], true)) {
            $profile = Profile::find($record->candidate_id);
            if ($profile && $profile->user_id) {
                $verifType = ($record->document_type === 'degree')
                    ? \App\Models\ProfileVerification::TYPE_EDUCATION
                    : \App\Models\ProfileVerification::TYPE_IDENTITY;

                \App\Models\ProfileVerification::updateOrCreate(
                    [
                        'user_id' => $profile->user_id,
                        'type' => $verifType,
                    ],
                    [
                        'status' => \App\Models\ProfileVerification::STATUS_APPROVED,
                        'reviewed_at' => now(),
                        'reviewed_by' => $request->user()?->id,
                        'document_front_path' => $record->document_front_path,
                        'document_back_path' => $record->document_back_path,
                        'live_selfie_path' => $record->live_selfie_path,
                        'rejection_reason' => null,
                    ]
                );
            }
        }

        $bonusNote = ($cnicResult && $cnicResult['bonus_granted'])
            ? " CNIC saved & +{$cnicResult['bonus_amount']} free credit granted."
            : ($cnicResult ? ' CNIC saved.' : '');

        return $this->successResponse($record, 'Candidate verification approved successfully.' . $bonusNote);
    }

    /**
     * Admin: Reject verification.
     */
    public function reject(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'reason' => 'required|string|max:500',
        ]);

        $record = CandidateVerificationRequest::find($id);
        if (!$record) {
            return $this->errorResponse('Verification record not found.', [], Response::HTTP_NOT_FOUND);
        }

        $record->update([
            'status' => 'rejected',
            'rejection_reason' => $validated['reason'],
            'reviewed_at' => now(),
            'reviewed_by_user_id' => $request->user()?->id,
        ]);

        return $this->successResponse($record, 'Candidate verification rejected.');
    }

    /**
     * Admin: Safely delete a candidate verification request and any uploaded files.
     */
    public function destroy(Request $request, int $id): JsonResponse
    {
        if (!$request->user()?->hasAdminAccess()) {
            return $this->errorResponse('Only Admins can delete verification requests.', [], Response::HTTP_FORBIDDEN);
        }

        $record = CandidateVerificationRequest::find($id);
        if (!$record) {
            return $this->errorResponse('Verification record not found.', [], Response::HTTP_NOT_FOUND);
        }

        // Safely clean up uploaded files for this specific token/record
        $folder = "{$this->storageFolder}/{$record->token}";
        if (Storage::disk($this->storageDisk)->exists($folder)) {
            Storage::disk($this->storageDisk)->deleteDirectory($folder);
        }
        if ($record->document_front_path && Storage::disk($this->storageDisk)->exists($record->document_front_path)) {
            Storage::disk($this->storageDisk)->delete($record->document_front_path);
        }
        if ($record->document_back_path && Storage::disk($this->storageDisk)->exists($record->document_back_path)) {
            Storage::disk($this->storageDisk)->delete($record->document_back_path);
        }
        if ($record->live_selfie_path && Storage::disk($this->storageDisk)->exists($record->live_selfie_path)) {
            Storage::disk($this->storageDisk)->delete($record->live_selfie_path);
        }

        $record->delete();

        return $this->successResponse(null, 'Candidate verification request deleted successfully.');
    }

    /**
     * Admin: Directly upload a candidate photo or document (e.g. received via WhatsApp).
     */
    public function directUpload(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'candidate_type' => 'required|string|in:assisted,profile,registered',
            'candidate_id'   => 'required|integer',
            'document_type'  => 'nullable|string|max:50',
            'file'           => 'required|file|mimes:jpeg,jpg,png,webp,pdf|max:10240',
            'notes'          => 'nullable|string|max:500',
        ]);

        $type = $validated['candidate_type'] === 'registered' ? 'profile' : $validated['candidate_type'];
        $id = (int) $validated['candidate_id'];
        $docType = $validated['document_type'] ?? 'photo';

        $candidateCode = '';
        $candidateName = null;
        $phone = null;

        if ($type === 'assisted') {
            $listing = AssistedListing::find($id);
            if (!$listing) {
                return $this->errorResponse('Assisted listing not found.', [], Response::HTTP_NOT_FOUND);
            }
            $candidateCode = $listing->listing_code;
            $candidateName = $listing->full_name ?? "Candidate #{$listing->listing_code}";
            $phone = $listing->contact_number;
        } else {
            $profile = Profile::with('user')->find($id);
            if (!$profile) {
                return $this->errorResponse('Profile not found.', [], Response::HTTP_NOT_FOUND);
            }
            $candidateCode = $profile->profile_code;
            $candidateName = $profile->user?->name ?? "Profile #{$profile->profile_code}";
            $phone = $profile->user?->phone;
        }

        $token = Str::random(48);
        $folder = "{$this->storageFolder}/{$token}";

        $uploadedFile = $request->file('file');
        $ext = $uploadedFile->getClientOriginalExtension();
        $storedPath = $uploadedFile->storeAs($folder, "front_{$token}.{$ext}", $this->storageDisk);

        $record = CandidateVerificationRequest::create([
            'token' => $token,
            'candidate_type' => $type,
            'candidate_id' => $id,
            'candidate_code' => $candidateCode,
            'candidate_name' => $candidateName,
            'phone' => $phone,
            'document_type' => $docType,
            'status' => 'approved',
            'document_front_path' => $storedPath,
            'notes' => $validated['notes'] ?? 'Uploaded directly by Admin via WhatsApp submission',
            'expires_at' => now()->addYears(5),
            'submitted_at' => now(),
            'reviewed_at' => now(),
            'reviewed_by_user_id' => $request->user()?->id,
        ]);

        if ($type === 'assisted') {
            $listing = AssistedListing::find($id);
            if ($listing) {
                if (in_array($docType, ['cnic', 'identity', 'photo', null])) {
                    $listing->update(['identity_verified_at' => now()]);
                } elseif ($docType === 'degree') {
                    $listing->update(['education_verified_at' => now()]);
                }
            }
        }

        return $this->successResponse($record, 'Candidate document/photo uploaded and approved successfully.');
    }

    /**
     * Public: Get verification details by token (no login required).
     */
    public function showPublic(string $token): JsonResponse
    {
        $record = CandidateVerificationRequest::where('token', $token)->first();

        if (!$record) {
            return $this->errorResponse('Invalid or expired verification link.', [], Response::HTTP_NOT_FOUND);
        }

        return $this->successResponse([
            'candidate_code' => $record->candidate_code,
            'candidate_type' => $record->candidate_type,
            'document_type'  => $record->document_type,
            'status'         => $record->status,
            'is_expired'     => $record->isExpired(),
            'expires_at'     => $record->expires_at->toIso8601String(),
            'submitted_at'   => $record->submitted_at?->toIso8601String(),
            'rejection_reason' => $record->status === 'rejected' ? $record->rejection_reason : null,
        ], 'Verification details retrieved.');
    }

    /**
     * Public: Upload document via token (no login required).
     */
    public function submitPublic(Request $request, string $token): JsonResponse
    {
        $record = CandidateVerificationRequest::where('token', $token)->first();

        if (!$record) {
            return $this->errorResponse('Invalid verification link.', [], Response::HTTP_NOT_FOUND);
        }

        if ($record->isExpired()) {
            return $this->errorResponse('This verification link has expired. Please contact RaabtaNow matchmaker for a new link.', [], Response::HTTP_GONE);
        }

        if ($record->isApproved()) {
            return $this->errorResponse('This document has already been verified and approved.', [], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $validated = $request->validate([
            'front_image' => 'required|file|mimes:jpeg,jpg,png,webp,pdf,heic,heif|max:10240',
            'back_image'  => 'nullable|file|mimes:jpeg,jpg,png,webp,pdf,heic,heif|max:10240',
            'live_selfie' => 'nullable|file|mimes:jpeg,jpg,png,webp,heic,heif|max:10240',
            'notes'       => 'nullable|string|max:500',
        ]);

        $folder = "{$this->storageFolder}/{$record->token}";

        // Store front image
        $frontFile = $request->file('front_image');
        $frontExt = $frontFile->getClientOriginalExtension();
        $frontPath = $frontFile->storeAs($folder, "front_{$record->token}.{$frontExt}", $this->storageDisk);

        // Store back image if provided
        $backPath = null;
        if ($request->hasFile('back_image')) {
            $backFile = $request->file('back_image');
            $backExt = $backFile->getClientOriginalExtension();
            $backPath = $backFile->storeAs($folder, "back_{$record->token}.{$backExt}", $this->storageDisk);
        }

        // Store live selfie if provided
        $selfiePath = null;
        if ($request->hasFile('live_selfie')) {
            $selfieFile = $request->file('live_selfie');
            $selfieExt = $selfieFile->getClientOriginalExtension();
            $selfiePath = $selfieFile->storeAs($folder, "selfie_{$record->token}.{$selfieExt}", $this->storageDisk);
        }

        $record->update([
            'document_front_path' => $frontPath,
            'document_back_path'  => $backPath,
            'live_selfie_path'    => $selfiePath,
            'notes'               => $validated['notes'] ?? null,
            'status'              => 'submitted',
            'submitted_at'        => now(),
        ]);

        return $this->successResponse([
            'candidate_code' => $record->candidate_code,
            'status'         => 'submitted',
            'submitted_at'   => $record->submitted_at->toIso8601String(),
        ], 'Documents submitted successfully. RaabtaNow matchmakers will review them shortly.');
    }
}
