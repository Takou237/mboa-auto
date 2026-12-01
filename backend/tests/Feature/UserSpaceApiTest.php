<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\CarModel;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class UserSpaceApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_park_constat_quote_validation_update_and_standalone_flow(): void
    {
        Storage::fake('public');

        $owner = User::factory()->create(['name' => 'Owner Client']);
        $mechanic = User::factory()->create(['name' => 'Mechanic Pro']);

        $this->assertNotEmpty($owner->client_code);
        $this->assertNotEmpty($mechanic->client_code);

        // 1. Owner adds a vehicle to Mon Parc
        $parkRes = $this->actingAs($owner)->postJson('/api/v1/park/vehicles', [
            'brand_name' => 'Toyota',
            'model_name' => 'Corolla',
            'plate_number' => 'LT 123 AB',
            'year' => 2018,
            'mileage_km' => 92000,
            'insurance_expires_at' => now()->addDays(7)->toDateString(),
        ]);
        $parkRes->assertCreated();
        $vehicleId = $parkRes->json('vehicle.id');
        $vehicleCode = $parkRes->json('vehicle.vehicle_code');
        $this->assertStringStartsWith('VEH-', $vehicleCode);

        // 2. Mechanic looks up client_code + vehicle_code
        $lookupRes = $this->actingAs($mechanic)->getJson("/api/v1/park/lookup?client_code={$owner->client_code}&vehicle_code={$vehicleCode}");
        $lookupRes->assertOk()
            ->assertJsonPath('client.id', $owner->id)
            ->assertJsonPath('vehicle.id', $vehicleId);

        // 3. Mechanic configures custom quote header with logo
        $headerRes = $this->actingAs($mechanic)->post('/api/v1/quote-header', [
            'company_name' => 'Garage Excellence Douala',
            'activity_label' => 'Mécanique & Carrosserie',
            'phone' => '+237 699 00 00 00',
            'logo' => UploadedFile::fake()->image('logo.png'),
        ]);
        $headerRes->assertOk()->assertJsonPath('header.company_name', 'Garage Excellence Douala');

        // 4. Mechanic creates a quote linked to owner's vehicle WITH an inline written+audio constat
        $quoteRes = $this->actingAs($mechanic)->post('/api/v1/quotes', [
            'client_code' => $owner->client_code,
            'vehicle_code' => $vehicleCode,
            'title' => 'Réparation pare-choc et freins',
            'work_category' => 'carrosserie',
            'constat_title' => 'Choc avant droit constaté',
            'constat_description' => 'Pare-choc fissuré et plaquettes usées.',
            'constat_audio' => UploadedFile::fake()->create('constat.webm', 200, 'audio/webm'),
            'items' => json_encode([
                [
                    'designation' => 'Pare-choc avant Toyota',
                    'item_type' => 'part',
                    'quantity' => 1,
                    'unit_price_fcfa' => 120000,
                    'is_part_replaced' => true,
                ],
                [
                    'designation' => 'Peinture et pose',
                    'item_type' => 'labor',
                    'quantity' => 1,
                    'unit_price_fcfa' => 50000,
                    'is_part_replaced' => false,
                ],
            ]),
        ]);
        $quoteRes->assertCreated()
            ->assertJsonPath('quote.total_fcfa', 170000)
            ->assertJsonPath('quote.constat.type', 'mixed');
        $quoteId = $quoteRes->json('quote.id');

        // 5. Owner validates the quote with advance & work category
        $valRes = $this->actingAs($owner)->postJson("/api/v1/quotes/{$quoteId}/validate", [
            'action' => 'validate',
            'work_category' => 'carrosserie',
            'advance_paid_fcfa' => 70000,
        ]);
        $valRes->assertOk()
            ->assertJsonPath('quote.status', 'validated')
            ->assertJsonPath('quote.payment_status', 'partial')
            ->assertJsonPath('quote.advance_paid_fcfa', 70000);

        // 6. Owner checks vehicle detail: sees validated quote, replaced parts, constat, and expense
        $detailRes = $this->actingAs($owner)->getJson("/api/v1/park/vehicles/{$vehicleId}");
        $detailRes->assertOk()
            ->assertJsonCount(1, 'validated_quotes')
            ->assertJsonCount(1, 'replaced_parts')
            ->assertJsonCount(1, 'constats')
            ->assertJsonCount(1, 'expenses');

        // 7. Mechanic updates the quote -> owner receives quote_updated notification
        $updateRes = $this->actingAs($mechanic)->putJson("/api/v1/quotes/{$quoteId}", [
            'title' => 'Réparation pare-choc et freins (révisé)',
            'items' => [
                [
                    'designation' => 'Pare-choc avant Toyota',
                    'item_type' => 'part',
                    'quantity' => 1,
                    'unit_price_fcfa' => 130000,
                    'is_part_replaced' => true,
                ],
            ],
        ]);
        $updateRes->assertOk()
            ->assertJsonPath('quote.total_fcfa', 130000)
            ->assertJsonPath('quote.updated_count', 1);

        $this->assertDatabaseHas('user_notifications', [
            'user_id' => $owner->id,
            'type' => 'quote_updated',
        ]);

        // 8. Mechanic creates a standalone quote (no client_code or vehicle_code)
        $standaloneRes = $this->actingAs($mechanic)->postJson('/api/v1/quotes', [
            'is_standalone' => true,
            'standalone_client_name' => 'Client Passage',
            'standalone_client_phone' => '+237 677 11 22 33',
            'standalone_vehicle_label' => 'Hyundai Tucson 2020',
            'title' => 'Vidange complète',
            'work_category' => 'vidange',
            'items' => [
                [
                    'designation' => 'Huile moteur 5W30',
                    'item_type' => 'part',
                    'quantity' => 1,
                    'unit_price_fcfa' => 35000,
                ],
            ],
        ]);
        $standaloneRes->assertCreated()
            ->assertJsonPath('quote.is_standalone', true)
            ->assertJsonPath('quote.total_fcfa', 35000);
    }

    public function test_works_expenses_alerts_and_advice_endpoints(): void
    {
        $user = User::factory()->create();

        // Create vehicle with 3 different expiry thresholds: 25 days (1 month), 5 days (1 week), 1 day (1 day)
        $vehicleRes = $this->actingAs($user)->postJson('/api/v1/park/vehicles', [
            'brand_name' => 'Hyundai',
            'model_name' => 'Tucson',
            'plate_number' => 'CE 456 XY',
            'insurance_expires_at' => now()->addDays(25)->toDateString(),
            'technical_visit_expires_at' => now()->addDays(5)->toDateString(),
            'vignette_expires_at' => now()->addDay()->toDateString(),
        ]);
        $vehicleRes->assertCreated();
        $vehicleId = $vehicleRes->json('vehicle.id');

        // 1. Notifications endpoint generates 3 alerts (1 month, 1 week, 1 day) without duplicates on second call
        $notifRes = $this->actingAs($user)->getJson('/api/v1/notifications');
        $notifRes->assertOk()
            ->assertJsonPath('unread_count', 3)
            ->assertJsonCount(3, 'notifications');

        $this->actingAs($user)->getJson('/api/v1/notifications')
            ->assertOk()
            ->assertJsonCount(3, 'notifications');

        $this->actingAs($user)->postJson('/api/v1/notifications/read-all')->assertOk();
        $this->actingAs($user)->getJson('/api/v1/notifications')
            ->assertOk()
            ->assertJsonPath('unread_count', 0);

        // 2. Works CRUD
        $workRes = $this->actingAs($user)->postJson('/api/v1/works', [
            'park_vehicle_id' => $vehicleId,
            'category' => 'pneus',
            'title' => 'Changement 4 pneus',
        ]);
        $workRes->assertCreated()->assertJsonPath('work.category', 'pneus');
        $workId = $workRes->json('work.id');

        $this->actingAs($user)->putJson("/api/v1/works/{$workId}", ['progress_status' => 'done'])
            ->assertOk()
            ->assertJsonPath('work.progress_status', 'done');

        // 3. Expenses CRUD + summary
        $expRes = $this->actingAs($user)->postJson('/api/v1/expenses', [
            'park_vehicle_id' => $vehicleId,
            'category' => 'carburant',
            'title' => 'Plein Super',
            'amount_fcfa' => 45000,
            'expense_date' => now()->toDateString(),
        ]);
        $expRes->assertCreated();

        $this->actingAs($user)->getJson('/api/v1/expenses')
            ->assertOk()
            ->assertJsonPath('summary.total_all_fcfa', 45000);

        // 4. Advice & Code de la route
        $this->actingAs($user)->getJson('/api/v1/advice?category=code_route')
            ->assertOk()
            ->assertJsonCount(3, 'articles');
    }

    public function test_mileage_fuel_garage_and_inspection_features(): void
    {
        $owner = User::factory()->create(['city' => 'Douala']);
        $garage = User::factory()->create([
            'city' => 'Douala',
            'is_garage' => true,
            'company_name' => 'Garage Pro Akwa',
            'garage_specialties' => ['mecanique', 'climatisation'],
        ]);
        $buyer = User::factory()->create(['city' => 'Yaoundé']);

        // 1. Mileage oil-change alert
        $pvRes = $this->actingAs($owner)->postJson('/api/v1/park/vehicles', [
            'brand_name' => 'Toyota',
            'model_name' => 'Corolla',
            'mileage_km' => 98000,
            'next_oil_change_km' => 100000,
        ]);
        $pvRes->assertCreated();
        $pvId = $pvRes->json('vehicle.id');

        $this->actingAs($owner)->patchJson("/api/v1/park/vehicles/{$pvId}/mileage", [
            'mileage_km' => 99700,
        ])->assertOk()->assertJsonPath('alerts_created', 1);

        // 2. Fuel L/100km calculator
        $this->actingAs($owner)->postJson('/api/v1/expenses', [
            'park_vehicle_id' => $pvId,
            'category' => 'carburant',
            'title' => 'Plein 1',
            'amount_fcfa' => 30000,
            'liters' => 40,
            'odometer_km' => 100000,
            'expense_date' => now()->toDateString(),
        ])->assertCreated();

        $this->actingAs($owner)->postJson('/api/v1/expenses', [
            'park_vehicle_id' => $pvId,
            'category' => 'carburant',
            'title' => 'Plein 2',
            'amount_fcfa' => 35000,
            'liters' => 45,
            'odometer_km' => 100500,
            'expense_date' => now()->toDateString(),
        ])->assertCreated();

        $this->actingAs($owner)->getJson("/api/v1/expenses?park_vehicle_id={$pvId}")
            ->assertOk()
            ->assertJsonPath('fuel_stats.avg_l_per_100km', 9);

        // 3. Garage directory + RDV
        $this->getJson('/api/v1/garages?city=Douala&specialty=mecanique')
            ->assertOk()
            ->assertJsonCount(1, 'garages');

        $rdvRes = $this->actingAs($owner)->postJson('/api/v1/appointments', [
            'garage_id' => $garage->id,
            'park_vehicle_id' => $pvId,
            'specialty' => 'mecanique',
            'preferred_date' => now()->addDays(2)->toDateTimeString(),
        ]);
        $rdvRes->assertCreated();
        $rdvId = $rdvRes->json('appointment.id');

        $this->actingAs($garage)->patchJson("/api/v1/appointments/{$rdvId}", [
            'status' => 'confirmed',
        ])->assertOk()->assertJsonPath('appointment.status', 'confirmed');

        // 4. Sell from Mon Parc + Pre-purchase inspection
        $brand = Brand::create(['name' => 'Toyota', 'slug' => 'toyota']);
        $model = CarModel::create(['brand_id' => $brand->id, 'name' => 'Corolla', 'slug' => 'corolla', 'vehicle_type' => 'car']);

        $listingRes = $this->actingAs($owner)->postJson('/api/v1/vehicles', [
            'brand_id' => $brand->id,
            'car_model_id' => $model->id,
            'park_vehicle_id' => $pvId,
            'vehicle_type' => 'car',
            'title' => 'Toyota Corolla 2018',
            'price_fcfa' => 6500000,
            'year' => 2018,
            'mileage_km' => 100500,
            'fuel_type' => 'essence',
            'transmission' => 'automatique',
            'body_type' => 'berline',
            'condition' => 'occasion_cameroun',
            'city' => 'Douala',
        ]);
        $listingRes->assertCreated()->assertJsonPath('vehicle.has_verified_history', true);
        $listingId = $listingRes->json('vehicle.id');

        $inspRes = $this->actingAs($buyer)->postJson("/api/v1/vehicles/{$listingId}/inspections", [
            'inspector_id' => $garage->id,
            'buyer_notes' => 'Vérifier moteur et clim',
        ]);
        $inspRes->assertCreated();
        $inspId = $inspRes->json('inspection.id');

        $this->actingAs($garage)->postJson("/api/v1/inspections/{$inspId}/complete", [
            'title' => 'Rapport inspection Corolla',
            'description' => 'Moteur sain, clim OK.',
            'inspector_recommendation' => 'recommended',
        ])->assertOk()->assertJsonPath('inspection.status', 'completed');
    }
}
