<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('profiles') && !Schema::hasColumn('profiles', 'country')) {
            Schema::table('profiles', function (Blueprint $table) {
                $table->string('country', 80)->default('Pakistan')->after('sect')->index();
            });

            DB::table('profiles')
                ->whereNull('country')
                ->orWhere('country', '')
                ->update(['country' => 'Pakistan']);
        }

        if (Schema::hasTable('profile_preferences') && !Schema::hasColumn('profile_preferences', 'preferred_countries')) {
            Schema::table('profile_preferences', function (Blueprint $table) {
                $table->json('preferred_countries')->nullable()->after('max_age');
            });
        }

        if (Schema::hasTable('contact_unlocks')) {
            Schema::table('contact_unlocks', function (Blueprint $table) {
                if (!Schema::hasColumn('contact_unlocks', 'sender_otp_channel')) {
                    $table->string('sender_otp_channel', 20)->nullable()->after('sender_phone');
                }
                if (!Schema::hasColumn('contact_unlocks', 'receiver_otp_channel')) {
                    $table->string('receiver_otp_channel', 20)->nullable()->after('receiver_phone');
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('contact_unlocks')) {
            Schema::table('contact_unlocks', function (Blueprint $table) {
                $cols = [];
                if (Schema::hasColumn('contact_unlocks', 'sender_otp_channel')) {
                    $cols[] = 'sender_otp_channel';
                }
                if (Schema::hasColumn('contact_unlocks', 'receiver_otp_channel')) {
                    $cols[] = 'receiver_otp_channel';
                }
                if (!empty($cols)) {
                    $table->dropColumn($cols);
                }
            });
        }

        if (Schema::hasTable('profile_preferences') && Schema::hasColumn('profile_preferences', 'preferred_countries')) {
            Schema::table('profile_preferences', function (Blueprint $table) {
                $table->dropColumn('preferred_countries');
            });
        }

        if (Schema::hasTable('profiles') && Schema::hasColumn('profiles', 'country')) {
            Schema::table('profiles', function (Blueprint $table) {
                $table->dropIndex(['country']);
                $table->dropColumn('country');
            });
        }
    }
};
