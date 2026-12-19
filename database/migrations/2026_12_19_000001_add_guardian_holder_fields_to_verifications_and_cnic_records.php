<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('profile_verifications', function (Blueprint $table) {
            if (!Schema::hasColumn('profile_verifications', 'holder_type')) {
                $table->string('holder_type', 20)->default('candidate')->after('type');
            }
            if (!Schema::hasColumn('profile_verifications', 'guardian_relation')) {
                $table->string('guardian_relation', 30)->nullable()->after('holder_type');
            }
            if (!Schema::hasColumn('profile_verifications', 'guardian_name')) {
                $table->string('guardian_name', 120)->nullable()->after('guardian_relation');
            }
        });

        Schema::table('cnic_records', function (Blueprint $table) {
            if (!Schema::hasColumn('cnic_records', 'holder_type')) {
                $table->string('holder_type', 20)->default('candidate')->after('user_id');
            }
            if (!Schema::hasColumn('cnic_records', 'guardian_relation')) {
                $table->string('guardian_relation', 30)->nullable()->after('holder_type');
            }
        });
    }

    public function down(): void
    {
        Schema::table('profile_verifications', function (Blueprint $table) {
            $cols = array_filter(
                ['holder_type', 'guardian_relation', 'guardian_name'],
                fn ($c) => Schema::hasColumn('profile_verifications', $c)
            );
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });

        Schema::table('cnic_records', function (Blueprint $table) {
            $cols = array_filter(
                ['holder_type', 'guardian_relation'],
                fn ($c) => Schema::hasColumn('cnic_records', $c)
            );
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};
