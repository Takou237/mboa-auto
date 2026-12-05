<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('vehicles', function (Blueprint $table) {
            if (! Schema::hasColumn('vehicles', 'listing_type')) {
                $table->string('listing_type', 20)->default('sale')->index()->after('vehicle_type');
            }
            if (! Schema::hasColumn('vehicles', 'rent_period')) {
                $table->string('rent_period', 20)->nullable()->after('price_type');
            }
        });
    }

    public function down(): void
    {
        Schema::table('vehicles', function (Blueprint $table) {
            if (Schema::hasColumn('vehicles', 'rent_period')) {
                $table->dropColumn('rent_period');
            }
            if (Schema::hasColumn('vehicles', 'listing_type')) {
                $table->dropColumn('listing_type');
            }
        });
    }
};
