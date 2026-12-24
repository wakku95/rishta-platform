<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('proposal_messages')) {
            Schema::create('proposal_messages', function (Blueprint $table) {
                $table->id();
                $table->foreignId('rishta_request_id')->constrained('rishta_requests')->cascadeOnDelete();
                $table->foreignId('sender_id')->constrained('users')->cascadeOnDelete();
                $table->text('message');
                $table->string('moderation_status', 30)->default('approved'); // approved | pending_review | rejected
                $table->string('flag_reason', 255)->nullable();
                $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamp('reviewed_at')->nullable();
                $table->string('rejection_reason', 500)->nullable();
                $table->timestamp('read_at')->nullable();
                $table->timestamps();

                $table->index(['rishta_request_id', 'moderation_status'], 'pm_req_mod_idx');
                $table->index(['rishta_request_id', 'sender_id'], 'pm_req_sender_idx');
                $table->index(['moderation_status', 'created_at'], 'pm_mod_created_idx');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('proposal_messages');
    }
};
