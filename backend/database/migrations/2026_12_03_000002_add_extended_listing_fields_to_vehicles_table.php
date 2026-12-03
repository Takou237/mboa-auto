<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('vehicles', function (Blueprint $table) {
            $table->string('seller_type', 30)->default('particulier')->after('status');
            $table->string('price_type', 30)->default('fixe')->after('price_fcfa');
            $table->unsignedTinyInteger('first_registration_month')->nullable()->after('year');
            $table->string('doors', 10)->nullable()->after('body_type');
            $table->unsignedTinyInteger('seats')->nullable()->after('doors');
            $table->string('youtube_url', 255)->nullable()->after('description');
            $table->json('vehicle_details_json')->nullable()->after('features');
            $table->json('equipment_details_json')->nullable()->after('vehicle_details_json');
            $table->json('contact_details_json')->nullable()->after('equipment_details_json');
            $table->json('completed_steps_json')->nullable()->after('contact_details_json');
        });
    }

    public function down(): void
    {
        Schema::table('vehicles', function (Blueprint $table) {
            $table->dropColumn([
                'seller_type',
                'price_type',
                'first_registration_month',
                'doors',
                'seats',
                'youtube_url',
                'vehicle_details_json',
                'equipment_details_json',
                'contact_details_json',
                'completed_steps_json',
            ]);
        });
    }
};
