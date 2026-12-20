<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    public const ROLE_USER = 'user';
    public const ROLE_STAFF = 'staff';
    public const ROLE_ADMIN = 'admin';

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'phone',
        'push_token',
        'unlock_credits',
        'password',
        'role',
        'status',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'unlock_credits' => 'integer',
        ];
    }

    public function isAdmin(): bool
    {
        return $this->role === self::ROLE_ADMIN;
    }

    public function isStaff(): bool
    {
        return $this->role === self::ROLE_STAFF;
    }

    public function hasAdminAccess(): bool
    {
        return in_array($this->role, [self::ROLE_ADMIN, self::ROLE_STAFF], true);
    }

    /**
     * Get the user's matrimonial profile.
     */
    public function profile(): \Illuminate\Database\Eloquent\Relations\HasOne
    {
        return $this->hasOne(Profile::class);
    }

    /**
     * Get the shortlists saved by the user.
     */
    public function shortlists(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(Shortlist::class);
    }

    /**
     * Get the rishta requests sent by the user.
     */
    public function sentRequests(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(RishtaRequest::class, 'sender_id');
    }

    /**
     * Get the rishta requests received by the user.
     */
    public function receivedRequests(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(RishtaRequest::class, 'receiver_id');
    }

    /**
     * Get the payments made by the user.
     */
    public function payments(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(Payment::class);
    }

    /**
     * Get all profile verifications submitted by the user.
     */
    public function verifications(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(ProfileVerification::class);
    }

    /**
     * Check if user has an approved identity verification.
     */
    public function isIdentityVerified(): bool
    {
        $hasVerification = $this->verifications()
            ->where('type', ProfileVerification::TYPE_IDENTITY)
            ->where('status', ProfileVerification::STATUS_APPROVED)
            ->exists();

        if ($hasVerification) {
            return true;
        }

        // Also check if candidate verification request was approved via magic link
        if ($this->profile) {
            return CandidateVerificationRequest::where('candidate_type', 'candidate')
                ->where('candidate_id', $this->profile->id)
                ->where('status', 'approved')
                ->whereIn('document_type', ['cnic', 'identity', 'photo', null])
                ->exists();
        }

        return false;
    }

    /**
     * Check if user has an approved education verification.
     */
    public function isEducationVerified(): bool
    {
        $hasEdu = $this->verifications()
            ->where('type', ProfileVerification::TYPE_EDUCATION)
            ->where('status', ProfileVerification::STATUS_APPROVED)
            ->exists();

        if ($hasEdu) {
            return true;
        }

        if ($this->profile) {
            return CandidateVerificationRequest::where('candidate_type', 'candidate')
                ->where('candidate_id', $this->profile->id)
                ->where('status', 'approved')
                ->where('document_type', 'degree')
                ->exists();
        }

        return false;
    }

    /**
     * Get latest identity verification record.
     */
    public function latestIdentityVerification(): ?ProfileVerification
    {
        return $this->verifications()
            ->where('type', ProfileVerification::TYPE_IDENTITY)
            ->latest('id')
            ->first();
    }

    /**
     * Get the latest approved identity verification record, if any.
     */
    public function approvedIdentityVerification(): ?ProfileVerification
    {
        return $this->verifications()
            ->where('type', ProfileVerification::TYPE_IDENTITY)
            ->where('status', ProfileVerification::STATUS_APPROVED)
            ->latest('id')
            ->first();
    }

    /**
     * Return 'guardian' or 'candidate' for an identity-verified user (or null if unverified).
     */
    public function getIdentityHolderType(): ?string
    {
        $approved = $this->approvedIdentityVerification();
        if ($approved) {
            return $approved->holder_type === ProfileVerification::HOLDER_GUARDIAN
                ? ProfileVerification::HOLDER_GUARDIAN
                : ProfileVerification::HOLDER_CANDIDATE;
        }

        if ($this->isIdentityVerified()) {
            return ProfileVerification::HOLDER_CANDIDATE;
        }

        return null;
    }

    /**
     * Return guardian relation (father, mother, brother, sister, guardian) if guardian-verified.
     */
    public function getIdentityGuardianRelation(): ?string
    {
        $approved = $this->approvedIdentityVerification();
        if ($approved && $approved->isGuardianHolder()) {
            return $approved->guardian_relation;
        }

        return null;
    }

    /**
     * Check whether the user's approved identity verification was submitted by a parent/guardian.
     */
    public function isGuardianIdentityVerified(): bool
    {
        return $this->getIdentityHolderType() === ProfileVerification::HOLDER_GUARDIAN;
    }

    /**
     * Get latest education verification record.
     */
    public function latestEducationVerification(): ?ProfileVerification
    {
        return $this->verifications()
            ->where('type', ProfileVerification::TYPE_EDUCATION)
            ->latest('id')
            ->first();
    }

    /**
     * Get the assisted profiles created by this user (admin).
     */
    public function assistedProfiles(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(Profile::class, 'created_by_admin_id');
    }

    /**
     * Get the assisted listings created by this user (admin).
     */
    public function assistedListings(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(AssistedListing::class, 'created_by_admin_id');
    }

    /**
     * Get the user's primary stored CNIC record (legacy/direct user_id link).
     */
    public function cnicRecord(): \Illuminate\Database\Eloquent\Relations\HasOne
    {
        return $this->hasOne(CnicRecord::class);
    }

    /**
     * Get CNIC record(s) linked to this user via pivot table (supports Guardian multi-profile linking).
     */
    public function cnicRecords(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->belongsToMany(CnicRecord::class, 'cnic_record_user')
            ->withPivot(['holder_type', 'guardian_relation', 'linked_by_admin_id', 'notes'])
            ->withTimestamps();
    }

    /**
     * Resolve the user's active CNIC record whether linked directly or via guardian multi-profile pivot.
     */
    public function resolvedCnicRecord(): ?CnicRecord
    {
        if ($this->relationLoaded('cnicRecord') && $this->cnicRecord) {
            return $this->cnicRecord;
        }
        if ($this->relationLoaded('cnicRecords') && $this->cnicRecords->isNotEmpty()) {
            return $this->cnicRecords->first();
        }
        return $this->cnicRecord()->first() ?? $this->cnicRecords()->first();
    }

    /**
     * Get the user's unlock credit transaction ledger.
     */
    public function creditTransactions(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(CreditTransaction::class);
    }
}

