<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vehicles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('brand_id')->constrained()->restrictOnDelete();
            $table->foreignId('car_model_id')->constrained()->restrictOnDelete();
            $table->enum('vehicle_type', ['car', 'pickup', 'moto', 'utility'])->default('car');
            $table->string('title');
            $table->text('description')->nullable();
            $table->unsignedBigInteger('price_fcfa');
            $table->enum('price_rating', ['very_good', 'good', 'fair'])->default('good');
            $table->unsignedSmallInteger('year');
            $table->unsignedInteger('mileage_km')->default(0);
            $table->enum('fuel_type', ['essence', 'diesel', 'hybride', 'electrique'])->default('essence');
            $table->enum('transmission', ['manuelle', 'automatique'])->default('automatique');
            $table->enum('body_type', ['berline', 'suv', 'pickup', 'citadine', 'utilitaire', 'coupe', 'moto'])->default('berline');
            $table->unsignedSmallInteger('power_hp')->nullable();
            $table->string('color', 50)->nullable();
            $table->enum('condition', ['occasion_cameroun', 'import_europe', 'neuf'])->default('occasion_cameroun');
            $table->string('city', 80);
            $table->string('neighborhood', 100)->nullable();
            $table->json('features')->nullable();
            $table->enum('status', ['active', 'sold', 'draft'])->default('active');
            $table->boolean('is_featured')->default(false);
            $table->unsignedInteger('views_count')->default(0);
            $table->timestamps();

            $table->index(['status', 'vehicle_type']);
            $table->index(['brand_id', 'car_model_id']);
            $table->index(['city', 'price_fcfa']);
            $table->index(['year', 'mileage_km']);
        });

        Schema::create('vehicle_images', function (Blueprint $table) {
            $table->id();
            $table->foreignId('vehicle_id')->constrained()->cascadeOnDelete();
            $table->string('path');
            $table->boolean('is_primary')->default(false);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('favorites', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('vehicle_id')->constrained()->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['user_id', 'vehicle_id']);
        });

        Schema::create('saved_searches', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->json('filters_json');
            $table->timestamps();
        });

        Schema::create('inquiries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('vehicle_id')->constrained()->cascadeOnDelete();
            $table->string('sender_name');
            $table->string('sender_phone', 40);
            $table->text('message');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('inquiries');
        Schema::dropIfExists('saved_searches');
        Schema::dropIfExists('favorites');
        Schema::dropIfExists('vehicle_images');
        Schema::dropIfExists('vehicles');
    }
};
