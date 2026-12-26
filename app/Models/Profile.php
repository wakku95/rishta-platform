<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Str;

class Profile extends Model
{
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'user_id',
        'profile_code',
        'gender',
        'date_of_birth',
        'religion',
        'sect',
        'country',
        'city',
        'education',
        'profession',
        'marital_status',
        'height',
        'about',
        'family_background',
        'managed_by',
        'profile_status',
        'created_by_admin_id',
        'confirmation_token',
        'confirmation_expires_at',
        'confirmed_at',
        'about_approved_at',
        'family_background_approved_at',
    ];

    /**
     * The accessors to append to the model's array and JSON forms.
     *
     * @var list<string>
     */
    protected $appends = [
        'age',
        'verifications',
    ];

    /**
     * The attributes that should be hidden for serialization.
     * Hiding 'user' prevents circular recursion when a User loads a Profile and Profile accesses User.
     *
     * @var list<string>
     */
    protected $hidden = [
        'user',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'date_of_birth' => 'date:Y-m-d',
            'height' => 'integer',
            'confirmation_expires_at' => 'datetime',
            'confirmed_at' => 'datetime',
            'about_approved_at' => 'datetime',
            'family_background_approved_at' => 'datetime',
        ];
    }

    /**
     * Boot the model to auto-generate privacy-friendly, non-sequential profile codes.
     */
    protected static function booted(): void
    {
        static::creating(function (Profile $profile) {
            if (empty($profile->profile_code)) {
                $profile->profile_code = static::generateUniqueProfileCode();
            }
            if (empty($profile->country)) {
                $profile->country = 'Pakistan';
            }
        });

        static::saving(function (Profile $profile) {
            if (empty($profile->country)) {
                $profile->country = 'Pakistan';
            }
            if ($profile->religion !== 'Islam') {
                $profile->sect = null;
            }
            if ($profile->isDirty('about') && !$profile->isDirty('about_approved_at')) {
                $profile->about_approved_at = null;
            }
            if ($profile->isDirty('family_background') && !$profile->isDirty('family_background_approved_at')) {
                $profile->family_background_approved_at = null;
            }
        });
    }

    /**
     * Generate a random alphanumeric code such as 'RK-7F4K92'.
     */
    public static function generateUniqueProfileCode(): string
    {
        do {
            $code = 'RK-' . strtoupper(Str::random(6));
        } while (static::where('profile_code', $code)->exists());

        return $code;
    }

    /**
     * Get the owning user.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the partner preferences for this profile.
     */
    public function preferences(): HasOne
    {
        return $this->hasOne(ProfilePreference::class);
    }

    /**
     * Get shortlists referencing this profile.
     */
    public function shortlists(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(Shortlist::class);
    }

    /**
     * Get matchmaker inquiries referencing this profile.
     */
    public function inquiries(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(ProfileInquiry::class);
    }

    /**
     * Whether this candidate resides outside Pakistan.
     */
    public function isOverseas(): bool
    {
        return !empty($this->country) && $this->country !== 'Pakistan';
    }

    /**
     * Human-friendly location string (e.g. "Lahore" for Pakistan, "London, United Kingdom" for overseas).
     */
    public function getLocationDisplayAttribute(): string
    {
        $city = trim((string) $this->city);
        $country = trim((string) ($this->country ?: 'Pakistan'));

        if ($country === '' || $country === 'Pakistan') {
            return $city;
        }

        if ($city === '' || strcasecmp($city, $country) === 0) {
            return $country;
        }

        if (stripos($city, $country) !== false) {
            return $city;
        }

        return "{$city}, {$country}";
    }

    /**
     * Calculate candidate's current age from date of birth.
     */
    public function getAgeAttribute(): ?int
    {
        if (!$this->date_of_birth) {
            return null;
        }

        return Carbon::parse($this->date_of_birth)->age;
    }

    /**
     * Format height from cm to feet/inches string e.g. "5'7\" (170 cm)".
     */
    public function getHeightFormattedAttribute(): ?string
    {
        if (!$this->height) {
            return null;
        }

        $totalInches = round($this->height / 2.54);
        $feet = floor($totalInches / 12);
        $inches = $totalInches % 12;

        return sprintf("%d'%d\" (%d cm)", $feet, $inches, $this->height);
    }

    /**
     * Get verifications status mapping for the profile.
     *
     * @return array{identity_verified: bool, education_verified: bool}
     */
    public function getVerificationsAttribute(): array
    {
        $user = $this->relationLoaded('user')
            ? $this->getRelation('user')
            : ($this->user_id ? \App\Models\User::find($this->user_id) : null);

        return [
            'identity_verified' => $user ? $user->isIdentityVerified() : false,
            'education_verified' => $user ? $user->isEducationVerified() : false,
        ];
    }

    /**
     * Deterministic profile completion score (0 to 100).
     * 
     * Breakdown:
     * - Basic Profile (Required for activation): 60% total (10 items @ 6% each)
     *   [gender, date_of_birth, religion, sect, city, education, profession, marital_status, height, managed_by]
     * - Private Introduction (Optional): 10% total (2 items @ 5% each)
     *   [about (5%), family_background (5%)]
     * - Partner Preferences (Required for activation): 30% total (8 items)
     *   [preferred_gender (4%), min_age & max_age (4%), preferred_cities (4%), preferred_religion (3%),
     *    preferred_sect (3%), min_height & max_height (4%), preferred_education (4%), preferred_marital_status (4%)]
     */
    public function calculateCompletionPercentage(): int
    {
        $score = 0;

        // 1. Basic Profile (60% total - 10 items @ 6% each)
        $sectCompleted = $this->religion === 'Islam' ? !empty($this->sect) : true;

        $basicItems = [
            !empty($this->gender),
            !empty($this->date_of_birth),
            !empty($this->religion),
            $sectCompleted,
            !empty($this->city),
            !empty($this->education),
            !empty($this->profession),
            !empty($this->marital_status),
            !empty($this->height) && $this->height > 0,
            !empty($this->managed_by),
        ];

        foreach ($basicItems as $completed) {
            if ($completed) {
                $score += 6;
            }
        }

        // 2. Private Introduction (10% total - 2 items @ 5% each)
        if (!empty($this->about) && mb_strlen(trim($this->about)) >= 10) {
            $score += 5;
        }
        if (!empty($this->family_background) && mb_strlen(trim($this->family_background)) >= 10) {
            $score += 5;
        }

        // 3. Partner Preferences (30% total)
        $prefs = $this->relationLoaded('preferences') ? $this->preferences : $this->preferences()->first();

        if ($prefs) {
            if (!empty($prefs->preferred_gender)) {
                $score += 4;
            }
            if (!empty($prefs->min_age) && !empty($prefs->max_age)) {
                $score += 4;
            }
            if (
                (!empty($prefs->preferred_cities) && count($prefs->preferred_cities) > 0) ||
                (!empty($prefs->preferred_countries) && count($prefs->preferred_countries) > 0)
            ) {
                $score += 4;
            }
            if (!empty($prefs->preferred_religion)) {
                $score += 3;
            }
            if (!empty($prefs->preferred_sect) || ($prefs->preferred_religion && $prefs->preferred_religion !== 'Islam')) {
                $score += 3;
            }
            if (!empty($prefs->min_height) || !empty($prefs->max_height)) {
                $score += 4;
            }
            if (!empty($prefs->preferred_education)) {
                $score += 4;
            }
            if (!empty($prefs->preferred_marital_status) && count($prefs->preferred_marital_status) > 0) {
                $score += 4;
            }
        }

        return min(100, $score);
    }

    /**
     * Get the admin who created this profile (if assisted).
     */
    public function createdByAdmin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by_admin_id');
    }

    /**
     * Check if this profile was created by an admin (Assisted Matchmaking).
     */
    public function isAssistedProfile(): bool
    {
        return !empty($this->created_by_admin_id);
    }

    /**
     * Check if this assisted profile has been confirmed by the user.
     */
    public function isConfirmed(): bool
    {
        return !empty($this->confirmed_at);
    }

    /**
     * Check if the about bio text is approved by an administrator.
     */
    public function isAboutApproved(): bool
    {
        return !empty($this->about_approved_at);
    }

    /**
     * Check if the family background text is approved by an administrator for public display.
     */
    public function isFamilyBackgroundApproved(): bool
    {
        return !empty($this->family_background_approved_at);
    }

    /**
     * Check if profile meets all 3 activation requirements:
     * 1. Email verified
     * 2. Complete biodata
     * 3. Partner preferences set
     */
    public function meetsActivationRequirements(): bool
    {
        $user = $this->relationLoaded('user') ? $this->user : $this->user()->first();
        if (!$user || !$user->hasVerifiedEmail()) {
            return false;
        }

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
            if (empty($this->{$field})) {
                return false;
            }
        }

        if ($this->religion === 'Islam' && empty($this->sect)) {
            return false;
        }

        $preferences = $this->relationLoaded('preferences') ? $this->preferences : $this->preferences()->first();
        if (!$preferences || empty($preferences->preferred_gender) || empty($preferences->min_age) || empty($preferences->max_age)) {
            return false;
        }

        return true;
    }

    /**
     * Automatically activate profile if it is currently draft and meets all requirements.
     * Note: Does NOT activate if status is 'hidden' (respects user's manual choice).
     */
    public function maybeAutoActivate(): bool
    {
        if ($this->profile_status === 'draft' && $this->meetsActivationRequirements()) {
            $this->profile_status = 'active';
            $this->save();
            return true;
        }

        return false;
    }
}

