<?php

namespace App\Http\Controllers\Api;

use App\Console\Commands\CheckVehicleAlertsCommand;
use App\Http\Controllers\Controller;
use App\Models\ParkVehicle;
use App\Models\QuoteItem;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ParkVehicleController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $vehicles = ParkVehicle::query()
            ->where('user_id', $request->user()->id)
            ->withCount([
                'quotes as validated_quotes_count' => fn ($q) => $q->whereIn('status', ['validated', 'completed']),
                'quotes as pending_quotes_count' => fn ($q) => $q->where('status', 'pending_validation'),
                'constats',
                'expenses',
            ])
            ->orderByDesc('created_at')
            ->get();

        return response()->json(['vehicles' => $vehicles]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'brand_name' => ['required', 'string', 'max:80'],
            'model_name' => ['required', 'string', 'max:80'],
            'plate_number' => ['nullable', 'string', 'max:30'],
            'year' => ['nullable', 'integer', 'min:1970', 'max:2028'],
            'mileage_km' => ['nullable', 'integer', 'min:0', 'max:2000000'],
            'fuel_type' => ['nullable', 'string', 'max:30'],
            'transmission' => ['nullable', 'string', 'max:30'],
            'color' => ['nullable', 'string', 'max:50'],
            'vin' => ['nullable', 'string', 'max:60'],
            'photo' => ['nullable', 'image', 'max:5120'],
            'insurance_expires_at' => ['nullable', 'date'],
            'technical_visit_expires_at' => ['nullable', 'date'],
            'vignette_expires_at' => ['nullable', 'date'],
            'next_oil_change_date' => ['nullable', 'date'],
            'next_oil_change_km' => ['nullable', 'integer', 'min:0'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $photoPath = null;
        if ($request->hasFile('photo')) {
            $path = $request->file('photo')->store('park_vehicles', 'public');
            $photoPath = Storage::url($path);
        }

        $vehicle = ParkVehicle::create([
            'user_id' => $request->user()->id,
            'brand_name' => $validated['brand_name'],
            'model_name' => $validated['model_name'],
            'plate_number' => $validated['plate_number'] ?? null,
            'year' => $validated['year'] ?? null,
            'mileage_km' => $validated['mileage_km'] ?? 0,
            'fuel_type' => $validated['fuel_type'] ?? 'essence',
            'transmission' => $validated['transmission'] ?? 'automatique',
            'color' => $validated['color'] ?? null,
            'vin' => $validated['vin'] ?? null,
            'photo_path' => $photoPath,
            'insurance_expires_at' => $validated['insurance_expires_at'] ?? null,
            'technical_visit_expires_at' => $validated['technical_visit_expires_at'] ?? null,
            'vignette_expires_at' => $validated['vignette_expires_at'] ?? null,
            'next_oil_change_date' => $validated['next_oil_change_date'] ?? null,
            'next_oil_change_km' => $validated['next_oil_change_km'] ?? null,
            'notes' => $validated['notes'] ?? null,
        ]);

        return response()->json(['vehicle' => $vehicle], 201);
    }

    public function show(Request $request, ParkVehicle $parkVehicle): JsonResponse
    {
        if ($parkVehicle->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $validatedQuotes = $parkVehicle->quotes()
            ->with([
                'items',
                'constat.author:id,name,company_name',
                'author:id,name,phone,whatsapp_number,company_name',
                'author.quoteHeader',
            ])
            ->whereIn('status', ['validated', 'completed'])
            ->latest('validated_at')
            ->get();

        $replacedParts = QuoteItem::query()
            ->whereHas('quote', function ($q) use ($parkVehicle) {
                $q->where('park_vehicle_id', $parkVehicle->id)
                    ->whereIn('status', ['validated', 'completed']);
            })
            ->where(function ($q) {
                $q->where('is_part_replaced', true)->orWhere('item_type', 'part');
            })
            ->with(['quote:id,quote_number,title,validated_at,work_category'])
            ->latest()
            ->get();

        $constats = $parkVehicle->constats()
            ->with(['author:id,name,company_name'])
            ->latest()
            ->get();

        $expenses = $parkVehicle->expenses()
            ->latest('expense_date')
            ->get();

        return response()->json([
            'vehicle' => $parkVehicle,
            'validated_quotes' => $validatedQuotes,
            'replaced_parts' => $replacedParts,
            'constats' => $constats,
            'expenses' => $expenses,
        ]);
    }

    public function update(Request $request, ParkVehicle $parkVehicle): JsonResponse
    {
        if ($parkVehicle->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $validated = $request->validate([
            'brand_name' => ['sometimes', 'string', 'max:80'],
            'model_name' => ['sometimes', 'string', 'max:80'],
            'plate_number' => ['nullable', 'string', 'max:30'],
            'year' => ['nullable', 'integer', 'min:1970', 'max:2028'],
            'mileage_km' => ['nullable', 'integer', 'min:0', 'max:2000000'],
            'fuel_type' => ['nullable', 'string', 'max:30'],
            'transmission' => ['nullable', 'string', 'max:30'],
            'color' => ['nullable', 'string', 'max:50'],
            'vin' => ['nullable', 'string', 'max:60'],
            'photo' => ['nullable', 'image', 'max:5120'],
            'insurance_expires_at' => ['nullable', 'date'],
            'technical_visit_expires_at' => ['nullable', 'date'],
            'vignette_expires_at' => ['nullable', 'date'],
            'next_oil_change_date' => ['nullable', 'date'],
            'next_oil_change_km' => ['nullable', 'integer', 'min:0'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);

        if ($request->hasFile('photo')) {
            $path = $request->file('photo')->store('park_vehicles', 'public');
            $validated['photo_path'] = Storage::url($path);
        }
        unset($validated['photo']);

        $parkVehicle->update($validated);

        return response()->json(['vehicle' => $parkVehicle->fresh()]);
    }

    public function destroy(Request $request, ParkVehicle $parkVehicle): JsonResponse
    {
        if ($parkVehicle->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $parkVehicle->delete();

        return response()->json(['message' => 'Véhicule retiré du parc.']);
    }

    public function lookup(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'client_code' => ['required', 'string', 'max:20'],
            'vehicle_code' => ['required', 'string', 'max:20'],
        ]);

        $client = User::where('client_code', strtoupper(trim($validated['client_code'])))->first();
        if (! $client) {
            return response()->json(['message' => 'Code client introuvable.'], 404);
        }

        $vehicle = ParkVehicle::where('vehicle_code', strtoupper(trim($validated['vehicle_code'])))
            ->where('user_id', $client->id)
            ->first();

        if (! $vehicle) {
            return response()->json(['message' => 'Code véhicule introuvable pour ce client.'], 404);
        }

        return response()->json([
            'client' => [
                'id' => $client->id,
                'name' => $client->name,
                'client_code' => $client->client_code,
            ],
            'vehicle' => [
                'id' => $vehicle->id,
                'vehicle_code' => $vehicle->vehicle_code,
                'brand_name' => $vehicle->brand_name,
                'model_name' => $vehicle->model_name,
                'plate_number' => $vehicle->plate_number,
                'year' => $vehicle->year,
                'mileage_km' => $vehicle->mileage_km,
            ],
        ]);
    }

    public function updateMileage(Request $request, ParkVehicle $parkVehicle): JsonResponse
    {
        if ($parkVehicle->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $validated = $request->validate([
            'mileage_km' => ['required', 'integer', 'min:0', 'max:2000000'],
            'next_oil_change_km' => ['nullable', 'integer', 'min:0', 'max:2000000'],
        ]);

        $parkVehicle->update([
            'mileage_km' => $validated['mileage_km'],
            'next_oil_change_km' => $validated['next_oil_change_km'] ?? $parkVehicle->next_oil_change_km,
        ]);

        $alertsCreated = CheckVehicleAlertsCommand::generateForUser($request->user()->id);

        return response()->json([
            'vehicle' => $parkVehicle->fresh(),
            'alerts_created' => $alertsCreated,
        ]);
    }
}
