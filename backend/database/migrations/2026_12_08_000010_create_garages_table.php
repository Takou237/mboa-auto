<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('garages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('name', 150);
            $table->string('city', 80);
            $table->string('address', 255)->nullable();
            $table->string('phone', 40)->nullable();
            $table->string('whatsapp_number', 40)->nullable();
            $table->text('description')->nullable();
            $table->json('specialties')->nullable();
            $table->string('photo_path', 500)->nullable();
            $table->string('opening_hours', 150)->nullable();
            $table->boolean('is_verified')->default(false);
            $table->timestamps();

            $table->index(['city', 'is_verified']);
            $table->index('user_id');
        });

        // Migrer les utilisateurs déjà marqués is_garage=true vers la table garages
        $legacyGarages = DB::table('users')->where('is_garage', true)->get();
        foreach ($legacyGarages as $u) {
            DB::table('garages')->insert([
                'user_id' => $u->id,
                'name' => $u->company_name ?: $u->name,
                'city' => $u->city ?: 'Douala',
                'address' => $u->garage_address,
                'phone' => $u->phone,
                'whatsapp_number' => $u->whatsapp_number,
                'description' => $u->garage_description,
                'specialties' => $u->garage_specialties,
                'photo_path' => $u->garage_photo_path,
                'opening_hours' => 'Lun - Sam : 08h00 - 18h00',
                'is_verified' => (bool) $u->is_verified,
                'created_at' => $u->created_at ?? now(),
                'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('garages');
    }
};
