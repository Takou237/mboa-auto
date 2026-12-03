<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->boolean('is_admin')->default(false)->after('is_verified');
        });

        Schema::create('site_settings', function (Blueprint $table) {
            $table->id();
            $table->string('key', 100)->unique();
            $table->longText('value')->nullable();
            $table->string('type', 30)->default('text'); // text, textarea, image, boolean, json
            $table->string('group', 40)->default('general'); // general, hero, home, footer, contact
            $table->string('label', 150);
            $table->timestamps();
        });

        Schema::create('home_cards', function (Blueprint $table) {
            $table->id();
            $table->string('section', 40)->index(); // selected_category, popular_category, body_type
            $table->string('key_slug', 60)->nullable();
            $table->string('title_fr', 120);
            $table->string('title_en', 120);
            $table->string('subtitle_fr', 160)->nullable();
            $table->string('subtitle_en', 160)->nullable();
            $table->string('query_url', 255);
            $table->string('image_url', 500)->nullable();
            $table->string('tint_class', 60)->nullable();
            $table->string('icon_name', 40)->nullable();
            $table->json('tags_fr')->nullable();
            $table->json('tags_en')->nullable();
            $table->integer('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('advice_articles', function (Blueprint $table) {
            $table->id();
            $table->string('category', 40)->index(); // code_route, entretien, securite, papiers_vehicule
            $table->string('title', 180);
            $table->string('summary', 300);
            $table->longText('content');
            $table->boolean('is_published')->default(true);
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('advice_articles');
        Schema::dropIfExists('home_cards');
        Schema::dropIfExists('site_settings');

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('is_admin');
        });
    }
};
