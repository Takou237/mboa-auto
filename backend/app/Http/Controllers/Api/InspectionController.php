<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\InspectionRequest;
use App\Models\UserNotification;
use App\Models\Vehicle;
use App\Models\VehicleConstat;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class InspectionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $myRequests = InspectionRequest::query()
            ->where('buyer_id', $userId)
            ->with([
                'vehicle:id,title,price_fcfa,city,year',
                'inspector:id,name,company_name,city,phone',
                'constat.author:id,name,company_name',
            ])
            ->latest()
            ->get();

        $availableOrAssigned = InspectionRequest::query()
            ->where(function ($q) use ($userId) {
                $q->where('inspector_id', $userId)
                    ->orWhere(function ($sub) use ($userId) {
                        $sub->whereNull('inspector_id')
                            ->where('status', 'pending')
                            ->where('buyer_id', '!=', $userId);
                    });
            })
            ->with([
                'vehicle:id,title,price_fcfa,city,year',
                'buyer:id,name,phone,city',
                'constat.author:id,name,company_name',
            ])
            ->latest()
            ->get();

        return response()->json([
            'my_requests' => $myRequests,
            'inspector_missions' => $availableOrAssigned,
        ]);
    }

    public function store(Request $request, Vehicle $vehicle): JsonResponse
    {
        $validated = $request->validate([
            'inspector_id' => ['nullable', 'exists:users,id'],
            'buyer_notes' => ['nullable', 'string', 'max:1500'],
        ]);

        $inspection = InspectionRequest::create([
            'vehicle_id' => $vehicle->id,
            'buyer_id' => $request->user()->id,
            'inspector_id' => $validated['inspector_id'] ?? null,
            'status' => 'pending',
            'buyer_notes' => $validated['buyer_notes'] ?? null,
        ]);

        if (! empty($validated['inspector_id'])) {
            UserNotification::create([
                'user_id' => $validated['inspector_id'],
                'type' => 'inspection_requested',
                'title' => 'Demande d’inspection pré-achat',
                'body' => sprintf(
                    '%s souhaite une inspection pré-achat pour "%s" à %s.',
                    $request->user()->name,
                    $vehicle->title,
                    $vehicle->city
                ),
                'data_json' => ['inspection_id' => $inspection->id, 'vehicle_id' => $vehicle->id],
            ]);
        }

        return response()->json(['inspection' => $inspection], 201);
    }

    public function complete(Request $request, InspectionRequest $inspection): JsonResponse
    {
        $userId = $request->user()->id;
        if ($inspection->inspector_id && $inspection->inspector_id !== $userId) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'description' => ['nullable', 'string', 'max:5000'],
            'audio' => ['nullable', 'file', 'max:10240'],
            'audio_duration_sec' => ['nullable', 'integer', 'min:0', 'max:3600'],
            'inspector_recommendation' => ['required', 'in:recommended,with_reserves,not_recommended'],
        ]);

        $audioPath = null;
        if ($request->hasFile('audio')) {
            $ext = strtolower($request->file('audio')->getClientOriginalExtension());
            if (! in_array($ext, ['webm', 'mp3', 'wav', 'ogg', 'm4a', 'mp4', 'aac'], true)) {
                return response()->json(['message' => 'Format audio non supporté.'], 422);
            }
            $path = $request->file('audio')->store('constats', 'public');
            $audioPath = Storage::url($path);
        }

        $type = $audioPath && ! empty($validated['description']) ? 'mixed' : ($audioPath ? 'audio' : 'written');

        DB::transaction(function () use ($inspection, $userId, $validated, $audioPath, $type) {
            $constat = VehicleConstat::create([
                'park_vehicle_id' => null,
                'author_id' => $userId,
                'type' => $type,
                'title' => $validated['title'],
                'description' => $validated['description'] ?? null,
                'audio_path' => $audioPath,
                'audio_duration_sec' => $validated['audio_duration_sec'] ?? null,
                'constat_date' => now()->toDateString(),
            ]);

            $inspection->update([
                'inspector_id' => $userId,
                'constat_id' => $constat->id,
                'status' => 'completed',
                'inspector_recommendation' => $validated['inspector_recommendation'],
                'completed_at' => now(),
            ]);

            UserNotification::create([
                'user_id' => $inspection->buyer_id,
                'type' => 'inspection_completed',
                'title' => 'Rapport d’inspection pré-achat disponible',
                'body' => sprintf(
                    'Votre inspection pour "%s" est terminée (%s).',
                    $inspection->vehicle?->title ?? 'Véhicule',
                    $validated['inspector_recommendation']
                ),
                'data_json' => ['inspection_id' => $inspection->id, 'vehicle_id' => $inspection->vehicle_id],
            ]);
        });

        return response()->json([
            'inspection' => $inspection->fresh(['vehicle', 'inspector', 'constat.author']),
        ]);
    }
}
