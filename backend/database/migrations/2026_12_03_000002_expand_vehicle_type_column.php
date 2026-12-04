<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('vehicles', function (Blueprint $table) {
            $table->string('vehicle_type', 30)->default('car')->change();
        });

        Schema::table('car_models', function (Blueprint $table) {
            $table->string('vehicle_type', 30)->default('car')->change();
        });
    }

    public function down(): void
    {
        // Keep string columns on rollback to avoid truncating camper types.
    }
};
