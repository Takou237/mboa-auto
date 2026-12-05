<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE vehicles DROP CONSTRAINT IF EXISTS vehicles_fuel_type_check');
            DB::statement('ALTER TABLE vehicles DROP CONSTRAINT IF EXISTS vehicles_transmission_check');
            DB::statement('ALTER TABLE vehicles DROP CONSTRAINT IF EXISTS vehicles_body_type_check');
        }
    }

    public function down(): void
    {
        //
    }
};
