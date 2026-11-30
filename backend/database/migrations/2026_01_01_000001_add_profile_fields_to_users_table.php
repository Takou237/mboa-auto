<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('phone', 30)->nullable()->after('email');
            $table->string('whatsapp_number', 30)->nullable()->after('phone');
            $table->string('city', 80)->default('Douala')->after('whatsapp_number');
            $table->enum('account_type', ['particulier', 'concessionnaire'])->default('particulier')->after('city');
            $table->string('company_name')->nullable()->after('account_type');
            $table->boolean('is_verified')->default(false)->after('company_name');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['phone', 'whatsapp_number', 'city', 'account_type', 'company_name', 'is_verified']);
        });
    }
};
