<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class VerificationResource extends JsonResource
{
    /**
     * Safe client representation of a user's verification.
     * NEVER exposes file storage paths, internal storage keys, or raw system disk paths.
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type,
            'holder_type' => $this->holder_type ?: 'candidate',
            'guardian_relation' => $this->guardian_relation,
            'guardian_name' => $this->guardian_name,
            'status' => $this->status,
            'document_name' => $this->document_name,
            'has_front_document' => !empty($this->document_front_path),
            'has_back_document' => !empty($this->document_back_path),
            'has_live_selfie' => !empty($this->live_selfie_path),
            'rejection_reason' => $this->rejection_reason,
            'submitted_at' => $this->submitted_at?->toIso8601String(),
            'reviewed_at' => $this->reviewed_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
