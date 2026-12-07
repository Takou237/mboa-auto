<?php

namespace App\Http\Controllers\Api;

use App\Console\Commands\CheckVehicleAlertsCommand;
use App\Http\Controllers\Controller;
use App\Models\ParkVehicle;
use App\Models\QuoteItem;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;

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

    /**
     * Search clients in database for quote creation (Code client picker).
     */
    public function searchClients(Request $request): JsonResponse
    {
        $search = trim($request->string('q')->toString());

        $query = User::query()
            ->whereNotNull('client_code')
            ->withCount('parkVehicles');

        if ($search !== '') {
            $driver = \Illuminate\Support\Facades\DB::connection()->getDriverName();
            $likeOp = $driver === 'pgsql' ? 'ilike' : 'like';
            $query->where(function ($q) use ($search, $likeOp) {
                $q->where('name', $likeOp, "%{$search}%")
                    ->orWhere('client_code', $likeOp, "%{$search}%")
                    ->orWhere('phone', $likeOp, "%{$search}%")
                    ->orWhere('company_name', $likeOp, "%{$search}%");
            });
        }

        $clients = $query
            ->orderByDesc('park_vehicles_count')
            ->orderBy('name')
            ->limit(30)
            ->get(['id', 'name', 'company_name', 'client_code', 'phone', 'city']);

        return response()->json(['clients' => $clients]);
    }

    /**
     * List/search park vehicles belonging to a given client_code (Code auto picker).
     */
    public function clientVehicles(Request $request): JsonResponse
    {
        $clientCode = strtoupper(trim($request->string('client_code')->toString()));
        $search = trim($request->string('q')->toString());

        if ($clientCode === '') {
            return response()->json(['vehicles' => [], 'client' => null]);
        }

        $client = User::whereRaw('UPPER(client_code) = ?', [$clientCode])
            ->first(['id', 'name', 'company_name', 'client_code', 'phone']);

        if (! $client) {
            return response()->json(['message' => 'Code client introuvable.', 'vehicles' => [], 'client' => null], 404);
        }

        $query = ParkVehicle::query()->where('user_id', $client->id);

        if ($search !== '') {
            $driver = \Illuminate\Support\Facades\DB::connection()->getDriverName();
            $likeOp = $driver === 'pgsql' ? 'ilike' : 'like';
            $query->where(function ($q) use ($search, $likeOp) {
                $q->where('brand_name', $likeOp, "%{$search}%")
                    ->orWhere('model_name', $likeOp, "%{$search}%")
                    ->orWhere('plate_number', $likeOp, "%{$search}%")
                    ->orWhere('vehicle_code', $likeOp, "%{$search}%");
            });
        }

        $vehicles = $query
            ->orderByDesc('created_at')
            ->get(['id', 'vehicle_code', 'brand_name', 'model_name', 'plate_number', 'year', 'mileage_km', 'fuel_type']);

        return response()->json([
            'client' => $client,
            'vehicles' => $vehicles,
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

    /**
     * Public scannable QR code history for a park vehicle.
     */
    public function publicHistory(string $vehicleCode): JsonResponse
    {
        $parkVehicle = ParkVehicle::query()
            ->whereRaw('UPPER(vehicle_code) = ?', [strtoupper(trim($vehicleCode))])
            ->with('user:id,name,city,account_type,company_name,is_verified')
            ->first();

        if (! $parkVehicle) {
            return response()->json(['message' => 'Véhicule introuvable.'], 404);
        }

        $validatedQuotes = $parkVehicle->quotes()
            ->with([
                'items',
                'constat.author:id,name,company_name',
                'author:id,name,company_name',
            ])
            ->whereIn('status', ['validated', 'completed'])
            ->latest('validated_at')
            ->get();

        $workOrders = $parkVehicle->workOrders()
            ->latest()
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

        return response()->json([
            'vehicle' => [
                'id' => $parkVehicle->id,
                'vehicle_code' => $parkVehicle->vehicle_code,
                'brand_name' => $parkVehicle->brand_name,
                'model_name' => $parkVehicle->model_name,
                'plate_number' => $parkVehicle->plate_number,
                'year' => $parkVehicle->year,
                'mileage_km' => $parkVehicle->mileage_km,
                'fuel_type' => $parkVehicle->fuel_type,
                'transmission' => $parkVehicle->transmission,
                'color' => $parkVehicle->color,
                'photo_path' => $parkVehicle->photo_path,
                'insurance_expires_at' => $parkVehicle->insurance_expires_at?->format('Y-m-d'),
                'technical_visit_expires_at' => $parkVehicle->technical_visit_expires_at?->format('Y-m-d'),
                'vignette_expires_at' => $parkVehicle->vignette_expires_at?->format('Y-m-d'),
                'next_oil_change_date' => $parkVehicle->next_oil_change_date?->format('Y-m-d'),
                'next_oil_change_km' => $parkVehicle->next_oil_change_km,
                'owner' => $parkVehicle->user ? [
                    'name' => $parkVehicle->user->company_name ?: $parkVehicle->user->name,
                    'city' => $parkVehicle->user->city,
                    'account_type' => $parkVehicle->user->account_type,
                    'is_verified' => $parkVehicle->user->is_verified,
                ] : null,
            ],
            'validated_quotes' => $validatedQuotes,
            'work_orders' => $workOrders,
            'replaced_parts' => $replacedParts,
            'constats' => $constats,
            'summary' => [
                'interventions_count' => $validatedQuotes->count() + $workOrders->count(),
                'replaced_parts_count' => $replacedParts->count(),
                'constats_count' => $constats->count(),
            ],
        ]);
    }

    public function qrPrintUrl(Request $request, ParkVehicle $parkVehicle): JsonResponse
    {
        if ($parkVehicle->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $url = URL::temporarySignedRoute(
            'park.qr-print',
            now()->addMinutes(15),
            ['parkVehicle' => $parkVehicle->id]
        );

        return response()->json(['url' => $url]);
    }

    public function qrPrint(Request $request, ParkVehicle $parkVehicle): Response
    {
        if (! $request->hasValidSignature()) {
            abort(403, 'Lien expiré ou invalide.');
        }

        $publicUrl = rtrim(config('app.frontend_url', 'https://mboaauto.cm'), '/')
            . '/parc-auto/' . rawurlencode($parkVehicle->vehicle_code);
        $qrImgUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=' . rawurlencode($publicUrl);
        $title = e(trim($parkVehicle->brand_name . ' ' . $parkVehicle->model_name . ' ' . ($parkVehicle->year ?? '')));
        $code = e($parkVehicle->vehicle_code);
        $plate = $parkVehicle->plate_number ? ' • ' . e($parkVehicle->plate_number) : '';

        $html = <<<HTML
<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>QR Code {$code} — MboaAuto</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; margin: 0; padding: 32px 16px; background: #f8fafc; color: #0f172a; text-align: center; }
    .card { max-width: 380px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 18px; padding: 28px 20px; box-shadow: 0 8px 24px rgba(15,23,42,0.06); }
    .brand { font-size: 13px; font-weight: 800; color: #f97316; letter-spacing: 0.5px; text-transform: uppercase; margin-bottom: 8px; }
    h1 { font-size: 20px; margin: 0 0 6px; }
    .meta { color: #475569; font-size: 13px; margin: 0 0 18px; }
    .qr { width: 240px; height: 240px; border: 1px solid #e2e8f0; border-radius: 12px; padding: 8px; background: #fff; }
    .hint { margin-top: 14px; font-size: 12px; color: #64748b; }
    .btn { margin-top: 18px; background: #f97316; color: #fff; border: none; border-radius: 10px; padding: 11px 20px; font-size: 14px; font-weight: 700; cursor: pointer; }
    @media print { body { background: #fff; padding: 0; } .card { box-shadow: none; border: none; } .btn { display: none; } }
  </style>
</head>
<body>
  <div class="card">
    <div class="brand">MboaAuto.cm • Carnet QR</div>
    <h1>{$title}</h1>
    <p class="meta">Code : <strong>{$code}</strong>{$plate}</p>
    <img class="qr" src="{$qrImgUrl}" alt="QR {$code}" onload="setTimeout(function(){ window.print(); }, 250);" />
    <p class="hint">Scannez ce QR Code pour consulter la fiche et tout l'historique d'entretien du véhicule.</p>
    <button class="btn" onclick="window.print()">Imprimer / Enregistrer PDF</button>
  </div>
</body>
</html>
HTML;

        return response($html, 200, ['Content-Type' => 'text/html; charset=UTF-8']);
    }
}
