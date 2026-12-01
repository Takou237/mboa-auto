<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('client_code', 20)->nullable()->unique()->after('id');
        });

        // Backfill existing users with unique client codes
        $users = DB::table('users')->whereNull('client_code')->get(['id']);
        foreach ($users as $user) {
            do {
                $code = 'CLI-' . strtoupper(Str::random(6));
            } while (DB::table('users')->where('client_code', $code)->exists());

            DB::table('users')->where('id', $user->id)->update(['client_code' => $code]);
        }

        Schema::create('park_vehicles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('vehicle_code', 20)->unique();
            $table->string('brand_name', 80);
            $table->string('model_name', 80);
            $table->string('plate_number', 30)->nullable();
            $table->unsignedSmallInteger('year')->nullable();
            $table->unsignedInteger('mileage_km')->default(0);
            $table->string('fuel_type', 30)->default('essence');
            $table->string('transmission', 30)->default('automatique');
            $table->string('color', 50)->nullable();
            $table->string('vin', 60)->nullable();
            $table->string('photo_path')->nullable();
            $table->date('insurance_expires_at')->nullable();
            $table->date('technical_visit_expires_at')->nullable();
            $table->date('vignette_expires_at')->nullable();
            $table->date('next_oil_change_date')->nullable();
            $table->unsignedInteger('next_oil_change_km')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'created_at']);
        });

        Schema::create('vehicle_constats', function (Blueprint $table) {
            $table->id();
            $table->foreignId('park_vehicle_id')->nullable()->constrained('park_vehicles')->nullOnDelete();
            $table->foreignId('author_id')->constrained('users')->cascadeOnDelete();
            $table->enum('type', ['written', 'audio', 'mixed'])->default('written');
            $table->string('title', 180);
            $table->text('description')->nullable();
            $table->string('audio_path')->nullable();
            $table->unsignedInteger('audio_duration_sec')->nullable();
            $table->unsignedInteger('mileage_at_constat')->nullable();
            $table->date('constat_date')->nullable();
            $table->json('attachments_json')->nullable();
            $table->timestamps();

            $table->index(['park_vehicle_id', 'created_at']);
        });

        Schema::create('quote_headers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('company_name', 160);
            $table->string('activity_label', 160)->nullable();
            $table->string('logo_path')->nullable();
            $table->string('phone', 40)->nullable();
            $table->string('email', 150)->nullable();
            $table->string('address', 220)->nullable();
            $table->string('city', 80)->nullable();
            $table->string('tax_id', 80)->nullable();
            $table->text('footer_note')->nullable();
            $table->timestamps();
        });

        Schema::create('quotes', function (Blueprint $table) {
            $table->id();
            $table->string('quote_number', 30)->unique();
            $table->foreignId('author_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('client_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('park_vehicle_id')->nullable()->constrained('park_vehicles')->nullOnDelete();
            $table->foreignId('constat_id')->nullable()->constrained('vehicle_constats')->nullOnDelete();
            $table->boolean('is_standalone')->default(false);
            $table->string('standalone_client_name', 150)->nullable();
            $table->string('standalone_client_phone', 40)->nullable();
            $table->string('standalone_vehicle_label', 180)->nullable();
            $table->string('title', 180);
            $table->string('work_category', 50)->default('mecanique');
            $table->enum('status', ['draft', 'pending_validation', 'validated', 'rejected', 'completed'])->default('pending_validation');
            $table->unsignedBigInteger('total_fcfa')->default(0);
            $table->unsignedBigInteger('advance_paid_fcfa')->default(0);
            $table->enum('payment_status', ['unpaid', 'partial', 'paid'])->default('unpaid');
            $table->text('notes')->nullable();
            $table->timestamp('validated_at')->nullable();
            $table->unsignedInteger('updated_count')->default(0);
            $table->timestamps();

            $table->index(['author_id', 'status']);
            $table->index(['client_id', 'status']);
            $table->index(['park_vehicle_id', 'status']);
        });

        Schema::create('quote_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('quote_id')->constrained('quotes')->cascadeOnDelete();
            $table->string('designation', 200);
            $table->enum('item_type', ['part', 'labor'])->default('part');
            $table->string('work_category', 50)->nullable();
            $table->unsignedInteger('quantity')->default(1);
            $table->unsignedBigInteger('unit_price_fcfa')->default(0);
            $table->unsignedBigInteger('total_price_fcfa')->default(0);
            $table->boolean('is_part_replaced')->default(false);
            $table->timestamps();
        });

        Schema::create('work_orders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('park_vehicle_id')->nullable()->constrained('park_vehicles')->nullOnDelete();
            $table->foreignId('quote_id')->nullable()->constrained('quotes')->nullOnDelete();
            $table->string('category', 50)->default('mecanique');
            $table->string('title', 180);
            $table->text('description')->nullable();
            $table->enum('progress_status', ['planned', 'in_progress', 'done'])->default('planned');
            $table->timestamp('started_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'category']);
        });

        Schema::create('expenses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('park_vehicle_id')->nullable()->constrained('park_vehicles')->nullOnDelete();
            $table->foreignId('quote_id')->nullable()->constrained('quotes')->nullOnDelete();
            $table->string('category', 50)->default('reparation');
            $table->string('title', 180);
            $table->unsignedBigInteger('amount_fcfa');
            $table->date('expense_date');
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'expense_date']);
        });

        Schema::create('user_notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('type', 50);
            $table->string('title', 180);
            $table->text('body');
            $table->json('data_json')->nullable();
            $table->timestamp('read_at')->nullable();
            $table->string('unique_key', 120)->nullable()->unique();
            $table->timestamps();

            $table->index(['user_id', 'read_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_notifications');
        Schema::dropIfExists('expenses');
        Schema::dropIfExists('work_orders');
        Schema::dropIfExists('quote_items');
        Schema::dropIfExists('quotes');
        Schema::dropIfExists('quote_headers');
        Schema::dropIfExists('vehicle_constats');
        Schema::dropIfExists('park_vehicles');

        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['client_code']);
            $table->dropColumn('client_code');
        });
    }
};
