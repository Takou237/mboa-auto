<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('expenses', function (Blueprint $table) {
            $table->decimal('liters', 8, 2)->nullable()->after('amount_fcfa');
            $table->unsignedInteger('odometer_km')->nullable()->after('liters');
        });

        Schema::table('vehicles', function (Blueprint $table) {
            $table->foreignId('park_vehicle_id')->nullable()->after('user_id')->constrained('park_vehicles')->nullOnDelete();
            $table->boolean('has_verified_history')->default(false)->after('is_featured');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->boolean('is_garage')->default(false)->after('is_verified');
            $table->json('garage_specialties')->nullable()->after('is_garage');
            $table->string('garage_address', 200)->nullable()->after('garage_specialties');
            $table->text('garage_description')->nullable()->after('garage_address');
        });

        Schema::create('garage_appointments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('garage_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('client_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('park_vehicle_id')->nullable()->constrained('park_vehicles')->nullOnDelete();
            $table->string('specialty', 60);
            $table->dateTime('preferred_date');
            $table->text('message')->nullable();
            $table->enum('status', ['pending', 'confirmed', 'completed', 'cancelled'])->default('pending');
            $table->timestamps();
        });

        Schema::create('inspection_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('vehicle_id')->constrained('vehicles')->cascadeOnDelete();
            $table->foreignId('buyer_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('inspector_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('constat_id')->nullable()->constrained('vehicle_constats')->nullOnDelete();
            $table->enum('status', ['pending', 'in_progress', 'completed', 'cancelled'])->default('pending');
            $table->text('buyer_notes')->nullable();
            $table->enum('inspector_recommendation', ['recommended', 'with_reserves', 'not_recommended'])->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('inspection_requests');
        Schema::dropIfExists('garage_appointments');

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['is_garage', 'garage_specialties', 'garage_address', 'garage_description']);
        });

        Schema::table('vehicles', function (Blueprint $table) {
            $table->dropConstrainedForeignId('park_vehicle_id');
            $table->dropColumn('has_verified_history');
        });

        Schema::table('expenses', function (Blueprint $table) {
            $table->dropColumn(['liters', 'odometer_km']);
        });
    }
};
