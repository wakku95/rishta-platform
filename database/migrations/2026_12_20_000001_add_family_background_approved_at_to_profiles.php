<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('profiles', function (Blueprint $table) {
            if (!Schema::hasColumn('profiles', 'family_background_approved_at')) {
                $table->timestamp('family_background_approved_at')->nullable()->after('about_approved_at');
            }
        });
    }

    public function down(): void
    {
        Schema::table('profiles', function (Blueprint $table) {
            if (Schema::hasColumn('profiles', 'family_background_approved_at')) {
                $table->dropColumn('family_background_approved_at');
            }
        });
    }
};
