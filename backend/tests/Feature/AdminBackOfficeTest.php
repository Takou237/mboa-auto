<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\User;
use Database\Seeders\AdminCmsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminBackOfficeTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_login_rejects_non_admin_and_accepts_admin(): void
    {
        $this->seed(AdminCmsSeeder::class);
        $client = User::factory()->create(['is_admin' => false, 'password' => bcrypt('secret123')]);

        $this->postJson('/api/v1/admin/login', [
            'email' => $client->email,
            'password' => 'secret123',
        ])->assertStatus(403);

        $this->postJson('/api/v1/admin/login', [
            'email' => 'admin@mboaauto.cm',
            'password' => 'admin1234',
        ])
            ->assertOk()
            ->assertJsonStructure(['user', 'token'])
            ->assertJsonPath('user.is_admin', true);
    }

    public function test_non_admin_cannot_access_admin_endpoints(): void
    {
        $user = User::factory()->create(['is_admin' => false]);

        $this->actingAs($user)
            ->getJson('/api/v1/admin/dashboard')
            ->assertStatus(403);

        $this->actingAs($user)
            ->getJson('/api/v1/admin/settings')
            ->assertStatus(403);
    }

    public function test_admin_can_view_dashboard_and_manage_users_brands_advice_and_dynamic_cms(): void
    {
        $this->seed(AdminCmsSeeder::class);
        $admin = User::where('email', 'admin@mboaauto.cm')->firstOrFail();
        $client = User::factory()->create(['name' => 'Client Test', 'is_admin' => false]);

        // Dashboard
        $this->actingAs($admin)
            ->getJson('/api/v1/admin/dashboard')
            ->assertOk()
            ->assertJsonStructure([
                'kpis' => ['users_total', 'vehicles_total', 'quotes_total', 'brands_total'],
                'charts' => ['by_city', 'by_fuel', 'by_body'],
                'recent' => ['users', 'vehicles', 'appointments', 'quotes'],
            ]);

        // User management
        $this->actingAs($admin)
            ->patchJson("/api/v1/admin/users/{$client->id}", [
                'is_verified' => true,
                'is_garage' => true,
            ])
            ->assertOk()
            ->assertJsonPath('user.is_verified', true)
            ->assertJsonPath('user.is_garage', true);

        // Cannot self-demote
        $this->actingAs($admin)
            ->patchJson("/api/v1/admin/users/{$admin->id}", ['is_admin' => false])
            ->assertStatus(422);

        // Brand & model CRUD
        $brandRes = $this->actingAs($admin)
            ->postJson('/api/v1/admin/brands', [
                'name' => 'TestMotors',
                'is_popular' => true,
            ])
            ->assertStatus(201);
        $brandId = $brandRes->json('brand.id');

        $this->actingAs($admin)
            ->postJson("/api/v1/admin/brands/{$brandId}/models", [
                'name' => 'Model X1',
                'vehicle_type' => 'car',
            ])
            ->assertStatus(201);

        $this->assertDatabaseHas('brands', ['name' => 'TestMotors', 'is_popular' => true]);
        $this->assertDatabaseHas('car_models', ['brand_id' => $brandId, 'name' => 'Model X1']);

        // Advice CRUD + public reflection
        $this->actingAs($admin)
            ->postJson('/api/v1/admin/advice', [
                'category' => 'securite',
                'title' => 'Nouveau conseil admin',
                'summary' => 'Résumé test',
                'content' => 'Contenu détaillé',
                'is_published' => true,
            ])
            ->assertStatus(201);

        $this->getJson('/api/v1/advice?category=securite')
            ->assertOk()
            ->assertJsonFragment(['title' => 'Nouveau conseil admin']);

        // Dynamic site settings & home cards + public /site-config reflection
        $this->actingAs($admin)
            ->postJson('/api/v1/admin/settings', [
                'settings' => [
                    'hero_title_fr' => 'Titre Dynamique Admin',
                    'show_featured_section' => false,
                    'footer_popular_cities' => ['Douala', 'Kribi'],
                ],
            ])
            ->assertOk();

        $cardRes = $this->actingAs($admin)
            ->postJson('/api/v1/admin/home-cards', [
                'section' => 'selected_category',
                'title_fr' => 'Hybride Pro',
                'title_en' => 'Hybrid Pro',
                'subtitle_fr' => 'Nouvelle carte',
                'subtitle_en' => 'New card',
                'query_url' => '/recherche?fuel_type=hybride',
                'tint_class' => 'bg-[#1D2B53]',
                'icon_name' => 'Star',
                'sort_order' => 99,
                'is_active' => true,
            ])
            ->assertStatus(201);

        $this->getJson('/api/v1/site-config')
            ->assertOk()
            ->assertJsonPath('settings.hero_title_fr', 'Titre Dynamique Admin')
            ->assertJsonPath('settings.show_featured_section', false)
            ->assertJsonPath('settings.footer_popular_cities', ['Douala', 'Kribi'])
            ->assertJsonFragment(['title_fr' => 'Hybride Pro']);
    }
}
