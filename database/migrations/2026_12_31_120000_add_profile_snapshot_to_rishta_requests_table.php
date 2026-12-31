<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('rishta_requests', function (Blueprint $table) {
            if (!Schema::hasColumn('rishta_requests', 'receiver_snapshot_dob')) {
                $table->date('receiver_snapshot_dob')->nullable()->after('receiver_id');
            }
            if (!Schema::hasColumn('rishta_requests', 'receiver_snapshot_age')) {
                $table->unsignedTinyInteger('receiver_snapshot_age')->nullable()->after('receiver_snapshot_dob');
            }
            if (!Schema::hasColumn('rishta_requests', 'receiver_snapshot_marital_status')) {
                $table->string('receiver_snapshot_marital_status', 32)->nullable()->after('receiver_snapshot_age');
            }
            if (!Schema::hasColumn('rishta_requests', 'receiver_snapshot_country')) {
                $table->string('receiver_snapshot_country', 80)->nullable()->after('receiver_snapshot_marital_status');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('rishta_requests', function (Blueprint $table) {
            $cols = array_values(array_filter([
                Schema::hasColumn('rishta_requests', 'receiver_snapshot_dob') ? 'receiver_snapshot_dob' : null,
                Schema::hasColumn('rishta_requests', 'receiver_snapshot_age') ? 'receiver_snapshot_age' : null,
                Schema::hasColumn('rishta_requests', 'receiver_snapshot_marital_status') ? 'receiver_snapshot_marital_status' : null,
                Schema::hasColumn('rishta_requests', 'receiver_snapshot_country') ? 'receiver_snapshot_country' : null,
            ]));
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};
