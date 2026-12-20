<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('cnic_record_user')) {
            Schema::create('cnic_record_user', function (Blueprint $table) {
                $table->id();
                $table->foreignId('cnic_record_id')->constrained('cnic_records')->cascadeOnDelete();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->string('holder_type', 20)->default('candidate');
                $table->string('guardian_relation', 30)->nullable();
                $table->foreignId('linked_by_admin_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('notes', 500)->nullable();
                $table->timestamps();

                $table->unique('user_id', 'cnic_record_user_user_unique');
                $table->index('cnic_record_id', 'cnic_record_user_record_idx');
            });
        }

        // Backfill existing active CNIC links into the pivot table safely without altering cnic_records
        $existingRecords = DB::table('cnic_records')
            ->whereNotNull('user_id')
            ->get(['id', 'user_id', 'holder_type', 'guardian_relation', 'added_by_admin_id', 'notes', 'created_at', 'updated_at']);

        foreach ($existingRecords as $rec) {
            DB::table('cnic_record_user')->insertOrIgnore([
                'cnic_record_id' => $rec->id,
                'user_id' => $rec->user_id,
                'holder_type' => $rec->holder_type ?: 'candidate',
                'guardian_relation' => $rec->guardian_relation,
                'linked_by_admin_id' => $rec->added_by_admin_id,
                'notes' => $rec->notes,
                'created_at' => $rec->created_at ?? now(),
                'updated_at' => $rec->updated_at ?? now(),
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('cnic_record_user');
    }
};
