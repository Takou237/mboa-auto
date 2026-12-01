<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ParkVehicle;
use App\Models\Vehicle;
use App\Models\VehicleImage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class VehicleController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Vehicle::query()
            ->with(['brand:id,name,slug', 'carModel:id,name,slug', 'images', 'user:id,name,city,account_type,company_name,is_verified,phone,whatsapp_number'])
            ->where('status', 'active');

        if ($search = $request->string('q')->trim()->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhere('city', 'like', "%{$search}%")
                    ->orWhereHas('brand', fn ($b) => $b->where('name', 'like', "%{$search}%"))
                    ->orWhereHas('carModel', fn ($m) => $m->where('name', 'like', "%{$search}%"));
            });
        }

        if ($request->filled('vehicle_type')) {
            $query->where('vehicle_type', $request->string('vehicle_type'));
        }
        if ($request->filled('brand_id')) {
            $query->where('brand_id', (int) $request->input('brand_id'));
        }
        if ($request->filled('car_model_id')) {
            $query->where('car_model_id', (int) $request->input('car_model_id'));
        }
        if ($request->filled('price_min')) {
            $query->where('price_fcfa', '>=', (int) $request->input('price_min'));
        }
        if ($request->filled('price_max')) {
            $query->where('price_fcfa', '<=', (int) $request->input('price_max'));
        }
        if ($request->filled('year_min')) {
            $query->where('year', '>=', (int) $request->input('year_min'));
        }
        if ($request->filled('year_max')) {
            $query->where('year', '<=', (int) $request->input('year_max'));
        }
        if ($request->filled('mileage_min')) {
            $query->where('mileage_km', '>=', (int) $request->input('mileage_min'));
        }
        if ($request->filled('mileage_max')) {
            $query->where('mileage_km', '<=', (int) $request->input('mileage_max'));
        }
        if ($request->filled('power_min')) {
            $query->where('power_hp', '>=', (int) $request->input('power_min'));
        }
        if ($request->filled('color')) {
            $color = $request->string('color')->trim()->toString();
            $query->where('color', 'like', "%{$color}%");
        }
        if ($request->boolean('ev')) {
            $query->whereIn('fuel_type', ['electrique', 'hybride']);
        }
        if ($request->filled('feature')) {
            $feature = $request->string('feature')->trim()->toString();
            $query->where(function ($q) use ($feature) {
                $q->where('features', 'like', "%{$feature}%")
                    ->orWhere('description', 'like', "%{$feature}%");
            });
        }
        if ($request->boolean('verified')) {
            $query->whereHas('user', fn ($u) => $u->where('is_verified', true));
        }
        if ($request->filled('fuel_type')) {
            $query->where('fuel_type', $request->string('fuel_type'));
        }
        if ($request->filled('transmission')) {
            $query->where('transmission', $request->string('transmission'));
        }
        if ($request->filled('body_type')) {
            $query->where('body_type', $request->string('body_type'));
        }
        if ($request->filled('condition')) {
            $query->where('condition', $request->string('condition'));
        }
        if ($request->filled('city')) {
            $query->where('city', $request->string('city'));
        }
        if ($request->filled('account_type')) {
            $accountType = $request->string('account_type');
            $query->whereHas('user', fn ($u) => $u->where('account_type', $accountType));
        }
        if ($request->boolean('featured')) {
            $query->where('is_featured', true);
        }

        match ($request->string('sort')->toString()) {
            'price_asc' => $query->orderBy('price_fcfa', 'asc'),
            'price_desc' => $query->orderBy('price_fcfa', 'desc'),
            'year_desc' => $query->orderBy('year', 'desc'),
            'mileage_asc' => $query->orderBy('mileage_km', 'asc'),
            default => $query->orderByDesc('is_featured')->orderByDesc('created_at'),
        };

        $perPage = min(max((int) $request->input('per_page', 12), 1), 40);

        return response()->json($query->paginate($perPage));
    }

    public function show(Vehicle $vehicle): JsonResponse
    {
        $vehicle->increment('views_count');
        $vehicle->load([
            'brand:id,name,slug',
            'carModel:id,name,slug',
            'images',
            'user:id,name,city,account_type,company_name,is_verified,phone,whatsapp_number,created_at',
        ]);

        $similar = Vehicle::query()
            ->with(['brand:id,name,slug', 'carModel:id,name,slug', 'images', 'user:id,name,city,account_type,company_name,is_verified'])
            ->where('status', 'active')
            ->where('id', '!=', $vehicle->id)
            ->where(function ($q) use ($vehicle) {
                $q->where('brand_id', $vehicle->brand_id)
                    ->orWhere('body_type', $vehicle->body_type);
            })
            ->limit(4)
            ->get();

        return response()->json([
            'vehicle' => $vehicle,
            'similar' => $similar,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'brand_id' => ['required', 'exists:brands,id'],
            'car_model_id' => ['required', 'exists:car_models,id'],
            'vehicle_type' => ['required', 'in:car,pickup,moto,utility'],
            'title' => ['required', 'string', 'max:180'],
            'description' => ['nullable', 'string', 'max:4000'],
            'price_fcfa' => ['required', 'integer', 'min:100000'],
            'year' => ['required', 'integer', 'min:1980', 'max:2027'],
            'mileage_km' => ['required', 'integer', 'min:0', 'max:2000000'],
            'fuel_type' => ['required', 'in:essence,diesel,hybride,electrique'],
            'transmission' => ['required', 'in:manuelle,automatique'],
            'body_type' => ['required', 'in:berline,suv,pickup,citadine,utilitaire,coupe,moto'],
            'power_hp' => ['nullable', 'integer', 'min:10', 'max:1500'],
            'color' => ['nullable', 'string', 'max:50'],
            'condition' => ['required', 'in:occasion_cameroun,import_europe,neuf'],
            'city' => ['required', 'string', 'max:80'],
            'neighborhood' => ['nullable', 'string', 'max:100'],
            'features' => ['nullable', 'array'],
            'images' => ['nullable', 'array', 'max:8'],
            'images.*' => ['image', 'max:5120'],
            'image_urls' => ['nullable', 'array', 'max:8'],
            'image_urls.*' => ['url'],
            'park_vehicle_id' => ['nullable', 'exists:park_vehicles,id'],
        ]);

        $parkVehicleId = null;
        $hasVerifiedHistory = false;
        if (! empty($validated['park_vehicle_id'])) {
            $pv = ParkVehicle::where('id', $validated['park_vehicle_id'])
                ->where('user_id', $request->user()->id)
                ->first();
            if ($pv) {
                $parkVehicleId = $pv->id;
                $hasVerifiedHistory = true;
            }
        }

        $vehicle = Vehicle::create([
            'user_id' => $request->user()->id,
            'park_vehicle_id' => $parkVehicleId,
            'has_verified_history' => $hasVerifiedHistory,
            'brand_id' => $validated['brand_id'],
            'car_model_id' => $validated['car_model_id'],
            'vehicle_type' => $validated['vehicle_type'],
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'price_fcfa' => $validated['price_fcfa'],
            'price_rating' => 'good',
            'year' => $validated['year'],
            'mileage_km' => $validated['mileage_km'],
            'fuel_type' => $validated['fuel_type'],
            'transmission' => $validated['transmission'],
            'body_type' => $validated['body_type'],
            'power_hp' => $validated['power_hp'] ?? null,
            'color' => $validated['color'] ?? null,
            'condition' => $validated['condition'],
            'city' => $validated['city'],
            'neighborhood' => $validated['neighborhood'] ?? null,
            'features' => $validated['features'] ?? [],
            'status' => 'active',
        ]);

        $sortOrder = 0;
        if ($request->hasFile('images')) {
            foreach ($request->file('images') as $file) {
                $path = $file->store('vehicles', 'public');
                VehicleImage::create([
                    'vehicle_id' => $vehicle->id,
                    'path' => Storage::url($path),
                    'is_primary' => $sortOrder === 0,
                    'sort_order' => $sortOrder++,
                ]);
            }
        }

        if (! empty($validated['image_urls'])) {
            foreach ($validated['image_urls'] as $url) {
                VehicleImage::create([
                    'vehicle_id' => $vehicle->id,
                    'path' => $url,
                    'is_primary' => $sortOrder === 0,
                    'sort_order' => $sortOrder++,
                ]);
            }
        }

        if ($sortOrder === 0) {
            VehicleImage::create([
                'vehicle_id' => $vehicle->id,
                'path' => 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1000&q=80',
                'is_primary' => true,
                'sort_order' => 0,
            ]);
        }

        $vehicle->load(['brand', 'carModel', 'images', 'user']);

        return response()->json(['vehicle' => $vehicle], 201);
    }

    public function update(Request $request, Vehicle $vehicle): JsonResponse
    {
        if ($vehicle->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $validated = $request->validate([
            'title' => ['sometimes', 'string', 'max:180'],
            'description' => ['nullable', 'string', 'max:4000'],
            'price_fcfa' => ['sometimes', 'integer', 'min:100000'],
            'status' => ['sometimes', 'in:active,sold,draft'],
            'city' => ['sometimes', 'string', 'max:80'],
            'neighborhood' => ['nullable', 'string', 'max:100'],
        ]);

        $vehicle->update($validated);

        return response()->json(['vehicle' => $vehicle->fresh(['brand', 'carModel', 'images'])]);
    }

    public function destroy(Request $request, Vehicle $vehicle): JsonResponse
    {
        if ($vehicle->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $vehicle->delete();

        return response()->json(['message' => 'Annonce supprimée.']);
    }

    public function myVehicles(Request $request): JsonResponse
    {
        $vehicles = Vehicle::query()
            ->with(['brand:id,name,slug', 'carModel:id,name,slug', 'images'])
            ->where('user_id', $request->user()->id)
            ->orderByDesc('created_at')
            ->get();

        return response()->json(['vehicles' => $vehicles]);
    }
}
