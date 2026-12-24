<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SystemSetting extends Model
{
    use HasFactory;

    public const KEY_FREE_CNIC_CREDIT_MODE = 'free_cnic_credit_mode';
    public const KEY_FREE_CNIC_CREDIT_AMOUNT = 'free_cnic_credit_amount';
    public const KEY_CONTACT_UNLOCK_FEE = 'contact_unlock_fee';
    public const KEY_CONTACT_UNLOCK_ORIGINAL_FEE = 'contact_unlock_original_fee';
    public const KEY_PROPOSAL_MSG_MODERATION_MODE = 'proposal_message_moderation_mode';

    public const MODE_OFF = 'off';
    public const MODE_FEMALE_ONLY = 'female_only';
    public const MODE_ALL = 'all';

    public const MSG_MODE_SMART_FILTER = 'smart_filter';
    public const MSG_MODE_REVIEW_ALL = 'review_all';

    protected $fillable = [
        'key',
        'value',
        'updated_by',
    ];

    public static function getValue(string $key, mixed $default = null): mixed
    {
        try {
            $record = self::where('key', $key)->first();
            return $record ? $record->value : $default;
        } catch (\Throwable) {
            return $default;
        }
    }

    public static function setValue(string $key, mixed $value, ?int $updatedBy = null): self
    {
        return self::updateOrCreate(
            ['key' => $key],
            [
                'value' => $value !== null ? (string) $value : null,
                'updated_by' => $updatedBy,
            ]
        );
    }

    /**
     * Get the current free CNIC verification credit settings.
     *
     * @return array{mode: string, amount: int}
     */
    public static function getFreeCnicCreditConfig(): array
    {
        $mode = (string) self::getValue(self::KEY_FREE_CNIC_CREDIT_MODE, self::MODE_FEMALE_ONLY);
        if (!in_array($mode, [self::MODE_OFF, self::MODE_FEMALE_ONLY, self::MODE_ALL], true)) {
            $mode = self::MODE_FEMALE_ONLY;
        }

        $amount = max(0, (int) self::getValue(self::KEY_FREE_CNIC_CREDIT_AMOUNT, 1));

        return [
            'mode' => $mode,
            'amount' => $amount,
        ];
    }

    /**
     * Get the live Admin-configurable Contact Unlock fee & optional original (strike-through) price.
     *
     * @return array{fee: float, original_fee: float, has_discount: bool, currency: string}
     */
    public static function getContactUnlockFeeConfig(): array
    {
        $defaultFee = (float) config('payment.contact_unlock_fee', 1000.00);
        $defaultOriginal = (float) config('payment.contact_unlock_original_fee', 2500.00);

        $rawFee = self::getValue(self::KEY_CONTACT_UNLOCK_FEE, null);
        $rawOriginal = self::getValue(self::KEY_CONTACT_UNLOCK_ORIGINAL_FEE, null);

        $fee = ($rawFee !== null && is_numeric($rawFee) && (float) $rawFee > 0)
            ? round((float) $rawFee, 2)
            : $defaultFee;

        $originalFee = ($rawOriginal !== null && is_numeric($rawOriginal) && (float) $rawOriginal >= 0)
            ? round((float) $rawOriginal, 2)
            : $defaultOriginal;

        return [
            'fee' => $fee,
            'original_fee' => $originalFee,
            'has_discount' => $originalFee > $fee,
            'currency' => (string) config('payment.currency', 'PKR'),
        ];
    }

    /**
     * Get the live moderation mode for proposal Q&A messages (smart_filter | review_all).
     */
    public static function getProposalMessageModerationMode(): string
    {
        $mode = (string) self::getValue(self::KEY_PROPOSAL_MSG_MODERATION_MODE, self::MSG_MODE_SMART_FILTER);
        if (!in_array($mode, [self::MSG_MODE_SMART_FILTER, self::MSG_MODE_REVIEW_ALL], true)) {
            return self::MSG_MODE_SMART_FILTER;
        }
        return $mode;
    }
}
