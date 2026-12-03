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
            ->assertJsonStructure(['total_active', 'brands', 'cities', 'fuel_types', 'transmissions', 'body_types', 'moto_body_types', 'conditions'])
            ->assertJsonCount(21, 'moto_body_types');

        $motoResponse = $this->getJson('/api/v1/vehicles?vehicle_type=moto&power_min=50&power_max=150');
        $motoResponse->assertOk();
        $this->assertGreaterThan(0, $motoResponse->json('total'));
        foreach ($motoResponse->json('data') as $moto) {
            $this->assertSame('moto', $moto['vehicle_type']);
            $this->assertGreaterThanOrEqual(50, $moto['power_hp']);
            $this->assertLessThanOrEqual(150, $moto['power_hp']);
        }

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

    public function test_extended_vehicle_filters_and_motorcycle_creation_work(): void
    {
        $this->seed(BrandAndModelSeeder::class);
        $this->seed(VehicleSeeder::class);

        $toyota = Brand::where('slug', 'toyota')->firstOrFail();
        $toyotaModels = CarModel::where('brand_id', $toyota->id)
            ->whereIn('slug', ['corolla', 'rav4'])
            ->pluck('id')
            ->all();

        $multiModel = $this->getJson('/api/v1/vehicles?brand_id=' . $toyota->id . '&car_model_id=' . implode(',', $toyotaModels));
        $multiModel->assertOk();
        $this->assertGreaterThan(0, $multiModel->json('total'));
        foreach ($multiModel->json('data') as $v) {
            $this->assertContains($v['car_model_id'], $toyotaModels);
        }

        $excludedBrand = $this->getJson('/api/v1/vehicles?exclude_brand_id=' . $toyota->id);
        $excludedBrand->assertOk();
        foreach ($excludedBrand->json('data') as $v) {
            $this->assertNotSame($toyota->id, $v['brand_id']);
        }

        $multiBody = $this->getJson('/api/v1/vehicles?body_type=suv,berline');
        $multiBody->assertOk();
        $this->assertGreaterThan(0, $multiBody->json('total'));
        foreach ($multiBody->json('data') as $v) {
            $this->assertContains($v['body_type'], ['suv', 'berline']);
        }

        $accentedFeature = $this->getJson('/api/v1/vehicles?feature=' . urlencode('Caméra de recul'));
        $accentedFeature->assertOk();
        $this->assertGreaterThan(0, $accentedFeature->json('total'));

        $user = User::factory()->create();
        $motoModel = CarModel::where('vehicle_type', 'moto')->firstOrFail();
        $createMoto = $this->actingAs($user)->postJson('/api/v1/vehicles', [
            'brand_id' => $motoModel->brand_id,
            'car_model_id' => $motoModel->id,
            'vehicle_type' => 'moto',
            'title' => 'Trail Enduro Test 2024',
            'price_fcfa' => 4500000,
            'year' => 2024,
            'mileage_km' => 3500,
            'fuel_type' => 'autre',
            'transmission' => 'semi_automatique',
            'body_type' => 'enduro',
            'power_hp' => 95,
            'condition' => 'import_europe',
            'city' => 'Douala',
        ]);
        $createMoto->assertCreated()
            ->assertJsonPath('vehicle.body_type', 'enduro')
            ->assertJsonPath('vehicle.transmission', 'semi_automatique')
            ->assertJsonPath('vehicle.fuel_type', 'autre');
    }
}
