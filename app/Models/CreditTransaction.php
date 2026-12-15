<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CreditTransaction extends Model
{
    use HasFactory;

    public const REASON_CNIC_BONUS = 'cnic_bonus';
    public const REASON_ADMIN_GRANT = 'admin_grant';
    public const REASON_ADMIN_BULK_GRANT = 'admin_bulk_grant';
    public const REASON_ADMIN_DEDUCT = 'admin_deduct';
    public const REASON_CONTACT_UNLOCK = 'contact_unlock';
    public const REASON_REFUND = 'refund';

    protected $fillable = [
        'user_id',
        'delta',
        'balance_after',
        'reason',
        'rishta_request_id',
        'admin_id',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'delta' => 'integer',
            'balance_after' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function admin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'admin_id');
    }

    public function rishtaRequest(): BelongsTo
    {
        return $this->belongsTo(RishtaRequest::class);
    }
}
