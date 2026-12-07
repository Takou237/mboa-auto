<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\GarageAppointment;
use App\Models\User;
use App\Models\UserNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GarageController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = User::query()
            ->where('is_garage', true)
            ->select([
                'id',
                'name',
                'company_name',
                'city',
                'phone',
                'whatsapp_number',
                'is_verified',
                'is_garage',
                'garage_specialties',
                'garage_address',
                'garage_description',
                'garage_photo_path',
            ]);

        if ($request->filled('city')) {
            $query->where('city', $request->string('city'));
        }

        if ($request->filled('q')) {
            $term = '%' . mb_strtolower($request->string('q')->trim()->toString()) . '%';
            $query->where(function ($q) use ($term) {
                $q->whereRaw('LOWER(COALESCE(company_name, name)) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(COALESCE(garage_address, "")) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(COALESCE(garage_description, "")) LIKE ?', [$term]);
            });
        }

        $garages = $query->orderByDesc('is_verified')->orderBy('company_name')->get();

        if ($request->filled('specialty')) {
            $spec = $request->string('specialty')->toString();
            $garages = $garages->filter(function ($g) use ($spec) {
                return in_array($spec, $g->garage_specialties ?? [], true);
            })->values();
        }

        return response()->json(['garages' => $garages]);
    }

    public function show(User $user): JsonResponse
    {
        if (! $user->is_garage) {
            return response()->json(['message' => 'Garage introuvable'], 404);
        }

        $garage = [
            'id' => $user->id,
            'name' => $user->name,
            'company_name' => $user->company_name,
            'city' => $user->city,
            'phone' => $user->phone,
            'whatsapp_number' => $user->whatsapp_number,
            'is_verified' => (bool) $user->is_verified,
            'is_garage' => (bool) $user->is_garage,
            'garage_specialties' => $user->garage_specialties ?? [],
            'garage_address' => $user->garage_address,
            'garage_description' => $user->garage_description,
            'garage_photo_path' => $user->garage_photo_path,
            'created_at' => $user->created_at?->toISOString(),
        ];

        $vehiclesCount = \App\Models\Vehicle::where('user_id', $user->id)->where('status', 'active')->count();
        $partsCount = \App\Models\SparePart::where('user_id', $user->id)->where('status', 'active')->count();

        return response()->json([
            'garage' => $garage,
            'stats' => [
                'vehicles_count' => $vehiclesCount,
                'spare_parts_count' => $partsCount,
            ],
        ]);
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
            'garage_id' => ['required', 'exists:users,id'],
            'park_vehicle_id' => ['nullable', 'exists:park_vehicles,id'],
            'specialty' => ['required', 'string', 'max:60'],
            'preferred_date' => ['required', 'date'],
            'message' => ['nullable', 'string', 'max:1500'],
        ]);

        $appointment = GarageAppointment::create([
            'garage_id' => $validated['garage_id'],
            'client_id' => $request->user()->id,
            'park_vehicle_id' => $validated['park_vehicle_id'] ?? null,
            'specialty' => $validated['specialty'],
            'preferred_date' => $validated['preferred_date'],
            'message' => $validated['message'] ?? null,
            'status' => 'pending',
        ]);

        UserNotification::create([
            'user_id' => $validated['garage_id'],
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
