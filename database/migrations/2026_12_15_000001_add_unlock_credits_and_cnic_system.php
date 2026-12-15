<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->unsignedInteger('unlock_credits')->default(0)->after('push_token');
        });

        Schema::create('cnic_records', function (Blueprint $table) {
            $table->id();
            $table->string('cnic_hash', 64)->unique();
            $table->text('cnic_encrypted');
            $table->string('cnic_masked', 24);
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('free_credit_granted_at')->nullable();
            $table->foreignId('added_by_admin_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('last_user_deleted_at')->nullable();
            $table->string('notes', 500)->nullable();
            $table->timestamps();

            $table->index('user_id');
        });

        Schema::create('credit_transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->integer('delta');
            $table->unsignedInteger('balance_after');
            $table->string('reason', 50);
            $table->foreignId('rishta_request_id')->nullable()->constrained('rishta_requests')->nullOnDelete();
            $table->foreignId('admin_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('notes', 500)->nullable();
            $table->timestamps();

            $table->index(['user_id', 'created_at']);
        });

        Schema::create('system_settings', function (Blueprint $table) {
            $table->id();
            $table->string('key', 100)->unique();
            $table->text('value')->nullable();
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        DB::table('system_settings')->insert([
            [
                'key' => 'free_cnic_credit_mode',
                'value' => 'female_only',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'free_cnic_credit_amount',
                'value' => '1',
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);

        Schema::table('contact_unlocks', function (Blueprint $table) {
            $table->dropForeign(['payment_id']);
        });

        Schema::table('contact_unlocks', function (Blueprint $table) {
            $table->unsignedBigInteger('payment_id')->nullable()->change();
            $table->boolean('unlocked_via_credit')->default(false)->after('payment_id');
            $table->foreignId('credit_transaction_id')->nullable()->after('unlocked_via_credit')->constrained('credit_transactions')->nullOnDelete();
        });

        Schema::table('contact_unlocks', function (Blueprint $table) {
            $table->foreign('payment_id')->references('id')->on('payments')->cascadeOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('contact_unlocks', function (Blueprint $table) {
            $table->dropForeign(['credit_transaction_id']);
            $table->dropForeign(['payment_id']);
            $table->dropColumn(['unlocked_via_credit', 'credit_transaction_id']);
        });

        Schema::table('contact_unlocks', function (Blueprint $table) {
            $table->unsignedBigInteger('payment_id')->nullable(false)->change();
            $table->foreign('payment_id')->references('id')->on('payments')->cascadeOnDelete();
        });

        Schema::dropIfExists('system_settings');
        Schema::dropIfExists('credit_transactions');
        Schema::dropIfExists('cnic_records');

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('unlock_credits');
        });
    }
};
