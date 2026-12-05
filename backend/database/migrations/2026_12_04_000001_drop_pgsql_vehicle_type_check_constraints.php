<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE vehicles DROP CONSTRAINT IF EXISTS vehicles_vehicle_type_check');
            DB::statement('ALTER TABLE car_models DROP CONSTRAINT IF EXISTS car_models_vehicle_type_check');
        }
    }

    public function down(): void
    {
        //
    }
};
