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
     * Normalize a Pakistani CNIC / NICOP (13 digits) or Overseas Passport number (6-15 alphanumeric chars).
     *
     * - 13-digit CNIC / NICOP / POC normalizes to raw 13 digits (100% backwards-compatible with existing hashes).
     * - Passport normalizes to "PASS:<UPPERCASE_ALNUM>" so its SHA-256 hash is deterministic and unique.
     *
     * @param  string  $rawInput
     * @param  string  $documentType  'auto' | 'cnic' | 'passport'
     */
    public static function normalize(string $rawInput, string $documentType = 'auto'): string
    {
        $trimmed = trim($rawInput);
        $docType = strtolower(trim($documentType));

        $hasPassportPrefix = (bool) preg_match('/^(PASS|PASSPORT)\s*[:\-]?\s*(.+)$/i', $trimmed, $prefixMatch);
        $body = $hasPassportPrefix ? trim($prefixMatch[2]) : $trimmed;

        if ($docType === 'passport' || $hasPassportPrefix) {
            $alnum = strtoupper(preg_replace('/[^A-Za-z0-9]+/', '', $body) ?? '');

            if (!preg_match('/^[A-Z0-9]{6,15}$/', $alnum) || preg_match('/^0+$/', $alnum)) {
                throw new InvalidArgumentException(
                    'Please enter a valid Passport number (6–15 letters/numbers, e.g., AB1234567).'
                );
            }

            return 'PASS:' . $alnum;
        }

        if ($docType === 'cnic') {
            $digits = preg_replace('/\D+/', '', $body) ?? '';
            if (!preg_match('/^\d{13}$/', $digits)) {
                throw new InvalidArgumentException(
                    'Please enter a valid 13-digit Pakistani CNIC or NICOP number (e.g., 35202-1234567-1).'
                );
            }

            return $digits;
        }

        // Auto-detect mode:
        // 1. If letters are present (alphanumeric passport like AB1234567), normalize as Passport.
        $alnum = strtoupper(preg_replace('/[^A-Za-z0-9]+/', '', $body) ?? '');
        if (preg_match('/[A-Z]/', $alnum)) {
            if (!preg_match('/^[A-Z0-9]{6,15}$/', $alnum) || !preg_match('/\d/', $alnum)) {
                throw new InvalidArgumentException(
                    'Please enter a valid Passport number (6–15 letters and numbers, e.g., AB1234567) or 13-digit CNIC/NICOP.'
                );
            }

            return 'PASS:' . $alnum;
        }

        // 2. Digits-only in auto mode -> standard 13-digit Pakistani CNIC / NICOP / POC
        $digits = preg_replace('/\D+/', '', $body) ?? '';
        if (!preg_match('/^\d{13}$/', $digits)) {
            throw new InvalidArgumentException(
                'Please enter a valid 13-digit CNIC / NICOP number (e.g., 35202-1234567-1), or switch ID Type to "Passport" for Overseas Passport numbers.'
            );
        }

        return $digits;
    }

    /**
     * Build candidate SHA-256 lookup hashes for an Admin Registry search term (supports both 13-digit CNIC/NICOP and Passport).
     *
     * @return array<int, string>
     */
    public static function searchHashes(string $rawSearch): array
    {
        $trimmed = trim($rawSearch);
        if ($trimmed === '') {
            return [];
        }

        $hashes = [];
        $digits = preg_replace('/\D+/', '', $trimmed) ?? '';
        if (strlen($digits) === 13) {
            $hashes[] = self::hashDigits($digits);
        }

        $strippedBody = preg_replace('/^(PASS|PASSPORT)\s*[:\-]?\s*/i', '', $trimmed) ?? $trimmed;
        $alnum = strtoupper(preg_replace('/[^A-Za-z0-9]+/', '', $strippedBody) ?? '');
        if (preg_match('/^[A-Z0-9]{6,15}$/', $alnum)) {
            $hashes[] = self::hashDigits('PASS:' . $alnum);
        }

        return array_values(array_unique($hashes));
    }

    /**
     * Format 13 digits into standard 00000-0000000-0 format, or format Passport with PASS: prefix.
     */
    public static function formatDigits(string $normalized): string
    {
        if (str_starts_with($normalized, 'PASS:')) {
            return 'PASS:' . substr($normalized, 5);
        }

        if (strlen($normalized) === 13 && ctype_digit($normalized)) {
            return substr($normalized, 0, 5) . '-' . substr($normalized, 5, 7) . '-' . substr($normalized, 12, 1);
        }

        return $normalized;
    }

    /**
     * Compute deterministic SHA-256 hash for duplicate lookup.
     */
    public static function hashDigits(string $normalized): string
    {
        return hash('sha256', $normalized);
    }

    /**
     * Mask middle characters for safe admin table display (always <= 24 chars to fit cnic_masked column).
     */
    public static function maskDigits(string $normalized): string
    {
        if (str_starts_with($normalized, 'PASS:')) {
            $code = substr($normalized, 5);
            $len = strlen($code);
            if ($len <= 4) {
                return 'PASS:****';
            }
            $stars = str_repeat('*', min(8, max(3, $len - 4)));

            return 'PASS:' . substr($code, 0, 2) . $stars . substr($code, -2);
        }

        return substr($normalized, 0, 5) . '-*******-' . substr($normalized, 12, 1);
    }

    /**
     * Encrypt normalized CNIC / NICOP / Passport value.
     */
    public static function encryptDigits(string $normalized): string
    {
        return Crypt::encryptString($normalized);
    }

    /**
     * Decrypt stored CNIC / NICOP / Passport value for authorized admin display.
     */
    public function decryptFormatted(): ?string
    {
        if (empty($this->cnic_encrypted)) {
            return null;
        }

        try {
            $decrypted = Crypt::decryptString($this->cnic_encrypted);

            return self::formatDigits($decrypted);
        } catch (\Throwable) {
            return null;
        }
    }
}
