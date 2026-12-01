<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\CarModel;
use App\Models\User;
use Database\Seeders\BrandAndModelSeeder;
use Database\Seeders\VehicleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MboaAutoApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_meta_filters_and_vehicle_listing_work(): void
    {
        $this->seed(BrandAndModelSeeder::class);
        $this->seed(VehicleSeeder::class);

        $metaResponse = $this->getJson('/api/v1/meta/filters');
        $metaResponse->assertOk()
            ->assertJsonStructure(['total_active', 'brands', 'cities', 'fuel_types', 'transmissions', 'body_types', 'conditions']);

        $listResponse = $this->getJson('/api/v1/vehicles?city=Douala&price_max=15000000');
        $listResponse->assertOk()
            ->assertJsonStructure(['data', 'total', 'current_page']);

        foreach ($listResponse->json('data') as $vehicle) {
            $this->assertSame('Douala', $vehicle['city']);
            $this->assertLessThanOrEqual(15000000, $vehicle['price_fcfa']);
        }
    }

    public function test_auth_create_vehicle_favorite_and_saved_search_flow(): void
    {
        $this->seed(BrandAndModelSeeder::class);

        $register = $this->postJson('/api/v1/auth/register', [
            'name' => 'Paul Biya Test',
            'email' => 'paul@mboaauto.cm',
            'password' => 'secret123',
            'password_confirmation' => 'secret123',
            'phone' => '+237699001122',
            'city' => 'Douala',
            'account_type' => 'particulier',
        ]);
        $register->assertCreated()->assertJsonStructure(['user', 'token']);
        $token = $register->json('token');

        $brand = Brand::first();
        $model = CarModel::where('brand_id', $brand->id)->first();

        $create = $this->withToken($token)->postJson('/api/v1/vehicles', [
            'brand_id' => $brand->id,
            'car_model_id' => $model->id,
            'vehicle_type' => 'car',
            'title' => 'Toyota Corolla 2019 Bonapriso',
            'price_fcfa' => 8500000,
            'year' => 2019,
            'mileage_km' => 65000,
            'fuel_type' => 'essence',
            'transmission' => 'automatique',
            'body_type' => 'berline',
            'condition' => 'occasion_cameroun',
            'city' => 'Douala',
            'neighborhood' => 'Bonapriso',
        ]);
        $create->assertCreated();
        $vehicleId = $create->json('vehicle.id');

        $this->withToken($token)
            ->postJson("/api/v1/favorites/{$vehicleId}/toggle")
            ->assertCreated()
            ->assertJson(['favorited' => true]);

        $this->withToken($token)
            ->getJson('/api/v1/favorites')
            ->assertOk()
            ->assertJsonCount(1, 'favorites');

        $this->withToken($token)
            ->postJson('/api/v1/saved-searches', [
                'name' => 'Toyota Douala',
                'filters_json' => ['city' => 'Douala', 'brand_id' => $brand->id],
            ])
            ->assertCreated();

        $this->postJson("/api/v1/vehicles/{$vehicleId}/inquiries", [
            'sender_name' => 'Clarisse',
            'sender_phone' => '+237677112233',
            'message' => 'Toujours disponible ?',
        ])->assertCreated();

        $this->withToken($token)
            ->getJson('/api/v1/my-inquiries')
            ->assertOk()
            ->assertJsonCount(1, 'inquiries');

        $this->withToken($token)
            ->putJson("/api/v1/vehicles/{$vehicleId}", [
                'status' => 'sold',
                'price_fcfa' => 8000000,
            ])
            ->assertOk()
            ->assertJsonPath('vehicle.status', 'sold')
            ->assertJsonPath('vehicle.price_fcfa', 8000000);

        $this->withToken($token)
            ->putJson('/api/v1/auth/profile', [
                'name' => 'Paul Test Pro',
                'phone' => '+237699001122',
                'city' => 'Yaoundé',
                'account_type' => 'concessionnaire',
                'company_name' => 'Bastos Auto Test',
            ])
            ->assertOk()
            ->assertJsonPath('user.city', 'Yaoundé')
            ->assertJsonPath('user.company_name', 'Bastos Auto Test');
    }
}
