<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProposalMessage extends Model
{
    use HasFactory;

    public const MAX_MESSAGES_PER_SIDE = 5;

    public const STATUS_APPROVED = 'approved';
    public const STATUS_PENDING = 'pending_review';
    public const STATUS_REJECTED = 'rejected';

    protected $fillable = [
        'rishta_request_id',
        'sender_id',
        'message',
        'moderation_status',
        'flag_reason',
        'reviewed_by',
        'reviewed_at',
        'rejection_reason',
        'read_at',
    ];

    protected function casts(): array
    {
        return [
            'reviewed_at' => 'datetime',
            'read_at' => 'datetime',
        ];
    }

    public function rishtaRequest(): BelongsTo
    {
        return $this->belongsTo(RishtaRequest::class);
    }

    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sender_id');
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }
}
