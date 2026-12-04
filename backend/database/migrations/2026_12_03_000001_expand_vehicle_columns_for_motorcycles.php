<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('vehicles', function (Blueprint $table) {
            $table->string('fuel_type', 30)->default('essence')->change();
            $table->string('transmission', 30)->default('automatique')->change();
            $table->string('body_type', 50)->default('berline')->change();
        });
    }

    public function down(): void
    {
        // Keep string columns on rollback to avoid truncating motorcycle sub-types.
    }
};
