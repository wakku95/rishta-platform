<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Facades\Crypt;
use InvalidArgumentException;

class CnicRecord extends Model
{
    use HasFactory;

    protected $fillable = [
        'cnic_hash',
        'cnic_encrypted',
        'cnic_masked',
        'user_id',
        'holder_type',
        'guardian_relation',
        'free_credit_granted_at',
        'added_by_admin_id',
        'last_user_deleted_at',
        'notes',
    ];

    protected $hidden = [
        'cnic_hash',
        'cnic_encrypted',
    ];

    protected function casts(): array
    {
        return [
            'free_credit_granted_at' => 'datetime',
            'last_user_deleted_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * All active user accounts linked to this CNIC (supports Guardian multi-profile linking).
     */
    public function linkedUsers(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'cnic_record_user')
            ->withPivot(['holder_type', 'guardian_relation', 'linked_by_admin_id', 'notes'])
            ->withTimestamps();
    }

    public function addedByAdmin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'added_by_admin_id');
    }

    /**
     * Normalize a Pakistani CNIC string to exactly 13 digits.
     */
    public static function normalize(string $rawCnic): string
    {
        $digits = preg_replace('/\D+/', '', trim($rawCnic)) ?? '';

        if (!preg_match('/^\d{13}$/', $digits)) {
            throw new InvalidArgumentException('Please enter a valid 13-digit Pakistani CNIC number (e.g., 35202-1234567-1).');
        }

        return $digits;
    }

    /**
     * Format 13 digits into standard 00000-0000000-0 format.
     */
    public static function formatDigits(string $digits): string
    {
        return substr($digits, 0, 5) . '-' . substr($digits, 5, 7) . '-' . substr($digits, 12, 1);
    }

    /**
     * Compute deterministic SHA-256 hash for duplicate lookup.
     */
    public static function hashDigits(string $digits): string
    {
        return hash('sha256', $digits);
    }

    /**
     * Mask middle digits for safe admin table display.
     */
    public static function maskDigits(string $digits): string
    {
        return substr($digits, 0, 5) . '-*******-' . substr($digits, 12, 1);
    }

    /**
     * Encrypt normalized CNIC digits.
     */
    public static function encryptDigits(string $digits): string
    {
        return Crypt::encryptString($digits);
    }

    /**
     * Decrypt stored CNIC digits for authorized admin display.
     */
    public function decryptFormatted(): ?string
    {
        if (empty($this->cnic_encrypted)) {
            return null;
        }

        try {
            $digits = Crypt::decryptString($this->cnic_encrypted);
            return strlen($digits) === 13 ? self::formatDigits($digits) : $digits;
        } catch (\Throwable) {
            return null;
        }
    }
}
