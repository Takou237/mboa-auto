<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Garage;
use App\Models\GarageAppointment;
use App\Models\ParkVehicle;
use App\Models\Quote;
use App\Models\QuoteItem;
use App\Models\SparePart;
use App\Models\User;
use App\Models\UserNotification;
use App\Models\Vehicle;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class GarageController extends Controller
{
    /** Decode JSON-encoded array fields sent via multipart FormData. */
    private function decodeJsonArrayInput(Request $request, string $field, array $default = []): void
    {
        $raw = $request->input($field);
        if (is_string($raw)) {
            $decoded = json_decode($raw, true);
            $request->merge([$field => is_array($decoded) ? $decoded : $default]);
        }
    }

    private function formatGarage(Garage $garage): array
    {
        return [
            'id' => $garage->id,
            'user_id' => $garage->user_id,
            'name' => $garage->name,
            'company_name' => $garage->name,
            'city' => $garage->city,
            'address' => $garage->address,
            'garage_address' => $garage->address,
            'phone' => $garage->phone,
            'whatsapp_number' => $garage->whatsapp_number,
            'description' => $garage->description,
            'garage_description' => $garage->description,
            'specialties' => $garage->specialties ?? [],
            'garage_specialties' => $garage->specialties ?? [],
            'vehicle_types' => $garage->vehicle_types ?? ['auto'],
            'photo_path' => $garage->photo_path,
            'garage_photo_path' => $garage->photo_path,
            'opening_hours' => $garage->opening_hours,
            'latitude' => $garage->latitude !== null ? (float) $garage->latitude : null,
            'longitude' => $garage->longitude !== null ? (float) $garage->longitude : null,
            'is_verified' => (bool) ($garage->is_verified || $garage->user?->is_verified),
            'is_garage' => true,
            'owner' => $garage->user ? [
                'id' => $garage->user->id,
                'name' => $garage->user->name,
                'client_code' => $garage->user->client_code,
            ] : null,
            'created_at' => $garage->created_at?->toISOString(),
        ];
    }

    public function index(Request $request): JsonResponse
    {
        $driver = DB::connection()->getDriverName();
        $likeOp = $driver === 'pgsql' ? 'ilike' : 'like';

        $query = Garage::query()->with(['user:id,name,client_code,is_verified']);

        if ($request->filled('city')) {
            $query->where('city', $likeOp, $request->string('city')->toString());
        }

        if ($request->filled('q')) {
            $term = '%' . $request->string('q')->trim()->toString() . '%';
            $query->where(function ($q) use ($term, $likeOp) {
                $q->where('name', $likeOp, $term)
                    ->orWhere('address', $likeOp, $term)
                    ->orWhere('description', $likeOp, $term)
                    ->orWhere('city', $likeOp, $term);
            });
        }

        $garages = $query->orderByDesc('is_verified')->orderBy('name')->get();

        if ($request->filled('specialty')) {
            $spec = $request->string('specialty')->toString();
            $garages = $garages->filter(function (Garage $g) use ($spec) {
                return in_array($spec, $g->specialties ?? [], true);
            })->values();
        }

        if ($request->filled('vehicle_type')) {
            $vType = $request->string('vehicle_type')->toString();
            $garages = $garages->filter(function (Garage $g) use ($vType) {
                $types = $g->vehicle_types ?? ['auto'];
                return in_array('auto', $types, true) || in_array($vType, $types, true);
            })->values();
        }

        return response()->json([
            'garages' => $garages->map(fn (Garage $g) => $this->formatGarage($g))->values(),
        ]);
    }

    public function show(int $id): JsonResponse
    {
        $garage = Garage::with(['user:id,name,client_code,is_verified'])->find($id);

        if (! $garage) {
            // Fallback compatibilité si un ancien lien utilisait user_id
            $garage = Garage::with(['user:id,name,client_code,is_verified'])->where('user_id', $id)->first();
        }

        if (! $garage) {
            return response()->json(['message' => 'Garage introuvable'], 404);
        }

        $ownerId = $garage->user_id;
        $vehiclesCount = Vehicle::where('user_id', $ownerId)->where('status', 'active')->count();
        $partsCount = SparePart::where('user_id', $ownerId)->where('status', 'active')->count();
        $quotesCount = Quote::where('author_id', $ownerId)->count();
        $appointmentsCount = GarageAppointment::where('garage_id', $ownerId)->count();

        return response()->json([
            'garage' => $this->formatGarage($garage),
            'stats' => [
                'vehicles_count' => $vehiclesCount,
                'spare_parts_count' => $partsCount,
                'quotes_count' => $quotesCount,
                'appointments_count' => $appointmentsCount,
            ],
        ]);
    }

    public function myGarages(Request $request): JsonResponse
    {
        $garages = Garage::query()
            ->where('user_id', $request->user()->id)
            ->with(['user:id,name,client_code,is_verified'])
            ->latest()
            ->get();

        return response()->json([
            'garages' => $garages->map(fn (Garage $g) => $this->formatGarage($g))->values(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $this->decodeJsonArrayInput($request, 'specialties', []);
        $this->decodeJsonArrayInput($request, 'vehicle_types', ['auto']);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'city' => ['required', 'string', 'max:80'],
            'address' => ['nullable', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:40'],
            'whatsapp_number' => ['nullable', 'string', 'max:40'],
            'description' => ['nullable', 'string', 'max:3000'],
            'specialties' => ['nullable', 'array'],
            'specialties.*' => ['string', 'max:60'],
            'vehicle_types' => ['nullable', 'array'],
            'vehicle_types.*' => ['string', 'max:40'],
            'opening_hours' => ['nullable', 'string', 'max:150'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'photo' => ['nullable', 'image', 'max:5120'],
            'photo_path' => ['nullable', 'string', 'max:500'],
        ]);

        $photoPath = $validated['photo_path'] ?? null;
        if ($request->hasFile('photo')) {
            $stored = $request->file('photo')->store('garages', 'public');
            $photoPath = Storage::url($stored);
        }

        $user = $request->user();

        $garage = Garage::create([
            'user_id' => $user->id,
            'name' => $validated['name'],
            'city' => $validated['city'],
            'address' => $validated['address'] ?? null,
            'phone' => $validated['phone'] ?? $user->phone,
            'whatsapp_number' => $validated['whatsapp_number'] ?? $user->whatsapp_number,
            'description' => $validated['description'] ?? null,
            'specialties' => $validated['specialties'] ?? [],
            'vehicle_types' => ! empty($validated['vehicle_types']) ? $validated['vehicle_types'] : ['auto'],
            'opening_hours' => $validated['opening_hours'] ?? 'Lun - Sam : 08h00 - 18h00',
            'latitude' => $validated['latitude'] ?? null,
            'longitude' => $validated['longitude'] ?? null,
            'photo_path' => $photoPath,
            'is_verified' => (bool) $user->is_verified,
        ]);

        if (! $user->is_garage) {
            $user->update(['is_garage' => true]);
        }

        $garage->load(['user:id,name,client_code,is_verified']);

        return response()->json(['garage' => $this->formatGarage($garage)], 201);
    }

    public function update(Request $request, Garage $garage): JsonResponse
    {
        if ($garage->user_id !== $request->user()->id && ! $request->user()->is_admin) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $this->decodeJsonArrayInput($request, 'specialties', []);
        $this->decodeJsonArrayInput($request, 'vehicle_types', ['auto']);

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:150'],
            'city' => ['sometimes', 'required', 'string', 'max:80'],
            'address' => ['nullable', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:40'],
            'whatsapp_number' => ['nullable', 'string', 'max:40'],
            'description' => ['nullable', 'string', 'max:3000'],
            'specialties' => ['nullable', 'array'],
            'specialties.*' => ['string', 'max:60'],
            'vehicle_types' => ['nullable', 'array'],
            'vehicle_types.*' => ['string', 'max:40'],
            'opening_hours' => ['nullable', 'string', 'max:150'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'photo' => ['nullable', 'image', 'max:5120'],
            'photo_path' => ['nullable', 'string', 'max:500'],
        ]);

        $photoPath = array_key_exists('photo_path', $validated) ? $validated['photo_path'] : $garage->photo_path;
        if ($request->hasFile('photo')) {
            $stored = $request->file('photo')->store('garages', 'public');
            $photoPath = Storage::url($stored);
        }

        $garage->update([
            'name' => $validated['name'] ?? $garage->name,
            'city' => $validated['city'] ?? $garage->city,
            'address' => array_key_exists('address', $validated) ? $validated['address'] : $garage->address,
            'phone' => array_key_exists('phone', $validated) ? $validated['phone'] : $garage->phone,
            'whatsapp_number' => array_key_exists('whatsapp_number', $validated) ? $validated['whatsapp_number'] : $garage->whatsapp_number,
            'description' => array_key_exists('description', $validated) ? $validated['description'] : $garage->description,
            'specialties' => array_key_exists('specialties', $validated) ? ($validated['specialties'] ?? []) : $garage->specialties,
            'vehicle_types' => array_key_exists('vehicle_types', $validated) ? (! empty($validated['vehicle_types']) ? $validated['vehicle_types'] : ['auto']) : ($garage->vehicle_types ?? ['auto']),
            'opening_hours' => array_key_exists('opening_hours', $validated) ? $validated['opening_hours'] : $garage->opening_hours,
            'latitude' => array_key_exists('latitude', $validated) ? $validated['latitude'] : $garage->latitude,
            'longitude' => array_key_exists('longitude', $validated) ? $validated['longitude'] : $garage->longitude,
            'photo_path' => $photoPath,
        ]);

        $garage->load(['user:id,name,client_code,is_verified']);

        return response()->json(['garage' => $this->formatGarage($garage)]);
    }

    public function destroy(Request $request, Garage $garage): JsonResponse
    {
        if ($garage->user_id !== $request->user()->id && ! $request->user()->is_admin) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $ownerId = $garage->user_id;
        $garage->delete();

        $remaining = Garage::where('user_id', $ownerId)->count();
        if ($remaining === 0) {
            User::where('id', $ownerId)->update(['is_garage' => false]);
        }

        return response()->json(['message' => 'Garage supprimé.']);
    }

    public function requestQuote(Request $request, int $garageId): JsonResponse
    {
        $garage = Garage::find($garageId);
        if (! $garage) {
            return response()->json(['message' => 'Garage introuvable.'], 404);
        }

        $validated = $request->validate([
            'park_vehicle_id' => ['nullable', 'exists:park_vehicles,id'],
            'standalone_vehicle_label' => ['nullable', 'string', 'max:180'],
            'work_category' => ['required', 'string', 'max:50'],
            'title' => ['required', 'string', 'max:180'],
            'description' => ['nullable', 'string', 'max:3000'],
        ]);

        $client = $request->user();
        $parkVehicle = ! empty($validated['park_vehicle_id'])
            ? ParkVehicle::where('id', $validated['park_vehicle_id'])->where('user_id', $client->id)->first()
            : null;

        $quote = DB::transaction(function () use ($garage, $client, $parkVehicle, $validated) {
            $vehicleLabel = $parkVehicle
                ? trim($parkVehicle->brand_name . ' ' . $parkVehicle->model_name . ($parkVehicle->plate_number ? ' (' . $parkVehicle->plate_number . ')' : ''))
                : ($validated['standalone_vehicle_label'] ?? 'Véhicule client');

            $notes = trim(
                "Demande de devis envoyée au garage : {$garage->name} ({$garage->city})\n" .
                (! empty($validated['description']) ? $validated['description'] : '')
            );

            $quote = Quote::create([
                'author_id' => $garage->user_id,
                'client_id' => $client->id,
                'park_vehicle_id' => $parkVehicle?->id,
                'is_standalone' => $parkVehicle === null,
                'standalone_client_name' => $client->name,
                'standalone_client_phone' => $client->phone,
                'standalone_vehicle_label' => $vehicleLabel,
                'title' => $validated['title'],
                'work_category' => $validated['work_category'],
                'status' => 'draft',
                'total_fcfa' => 0,
                'notes' => $notes,
            ]);

            QuoteItem::create([
                'quote_id' => $quote->id,
                'designation' => $validated['title'],
                'item_type' => 'labor',
                'work_category' => $validated['work_category'],
                'quantity' => 1,
                'unit_price_fcfa' => 0,
                'total_price_fcfa' => 0,
                'is_part_replaced' => false,
            ]);

            UserNotification::create([
                'user_id' => $garage->user_id,
                'type' => 'quote_requested',
                'title' => 'Nouvelle demande de devis — ' . $garage->name,
                'body' => sprintf(
                    '%s demande un devis (%s) pour %s.',
                    $client->name,
                    $validated['title'],
                    $vehicleLabel
                ),
                'data_json' => ['quote_id' => $quote->id, 'garage_id' => $garage->id],
            ]);

            return $quote;
        });

        $quote->load(['items', 'author:id,name,company_name,phone,whatsapp_number', 'client:id,name,phone,client_code', 'parkVehicle']);

        return response()->json(['quote' => $quote], 201);
    }

    public function appointments(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $appointments = GarageAppointment::query()
            ->where(function ($q) use ($userId) {
                $q->where('client_id', $userId)->orWhere('garage_id', $userId);
            })
            ->with([
                'garage:id,name,company_name,city,phone,whatsapp_number,garage_address',
                'client:id,name,phone,whatsapp_number,client_code',
                'parkVehicle:id,vehicle_code,brand_name,model_name,plate_number',
            ])
            ->latest('preferred_date')
            ->get();

        return response()->json(['appointments' => $appointments]);
    }

    public function storeAppointment(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'garage_id' => ['required', 'integer'],
            'park_vehicle_id' => ['nullable', 'exists:park_vehicles,id'],
            'specialty' => ['required', 'string', 'max:60'],
            'preferred_date' => ['required', 'date'],
            'message' => ['nullable', 'string', 'max:1500'],
        ]);

        // Résoudre garage_id (soit un Garage.id, soit directement un User.id)
        $garageRecord = Garage::find($validated['garage_id']);
        $targetOwnerId = $garageRecord ? $garageRecord->user_id : $validated['garage_id'];
        if (! User::where('id', $targetOwnerId)->exists()) {
            return response()->json(['message' => 'Garage introuvable.'], 404);
        }

        $appointment = GarageAppointment::create([
            'garage_id' => $targetOwnerId,
            'client_id' => $request->user()->id,
            'park_vehicle_id' => $validated['park_vehicle_id'] ?? null,
            'specialty' => $validated['specialty'],
            'preferred_date' => $validated['preferred_date'],
            'message' => $validated['message'] ?? null,
            'status' => 'pending',
        ]);

        UserNotification::create([
            'user_id' => $targetOwnerId,
            'type' => 'appointment_requested',
            'title' => 'Nouvelle demande de rendez-vous',
            'body' => sprintf(
                '%s souhaite un RDV (%s) le %s.',
                $request->user()->name,
                $validated['specialty'],
                date('d/m/Y H:i', strtotime($validated['preferred_date']))
            ),
            'data_json' => ['appointment_id' => $appointment->id],
        ]);

        $appointment->load([
            'garage:id,name,company_name,city,phone,whatsapp_number,garage_address',
            'client:id,name,phone,whatsapp_number,client_code',
            'parkVehicle:id,vehicle_code,brand_name,model_name,plate_number',
        ]);

        return response()->json(['appointment' => $appointment], 201);
    }

    public function updateAppointment(Request $request, GarageAppointment $appointment): JsonResponse
    {
        $userId = $request->user()->id;
        if ($appointment->garage_id !== $userId && $appointment->client_id !== $userId) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $validated = $request->validate([
            'status' => ['required', 'in:pending,confirmed,completed,cancelled'],
        ]);

        $appointment->update(['status' => $validated['status']]);

        $targetUserId = $userId === $appointment->garage_id ? $appointment->client_id : $appointment->garage_id;
        UserNotification::create([
            'user_id' => $targetUserId,
            'type' => 'appointment_updated',
            'title' => 'Mise à jour de rendez-vous',
            'body' => sprintf('Le statut du rendez-vous est passé à : %s.', $validated['status']),
            'data_json' => ['appointment_id' => $appointment->id],
        ]);

        return response()->json(['appointment' => $appointment]);
    }
}
