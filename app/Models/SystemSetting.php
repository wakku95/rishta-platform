<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SystemSetting extends Model
{
    use HasFactory;

    public const KEY_FREE_CNIC_CREDIT_MODE = 'free_cnic_credit_mode';
    public const KEY_FREE_CNIC_CREDIT_AMOUNT = 'free_cnic_credit_amount';

    public const MODE_OFF = 'off';
    public const MODE_FEMALE_ONLY = 'female_only';
    public const MODE_ALL = 'all';

    protected $fillable = [
        'key',
        'value',
        'updated_by',
    ];

    public static function getValue(string $key, mixed $default = null): mixed
    {
        $record = self::where('key', $key)->first();
        return $record ? $record->value : $default;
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
}
