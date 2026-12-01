<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ParkVehicle;
use App\Models\VehicleConstat;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ConstatController extends Controller
{
    public function indexForVehicle(Request $request, ParkVehicle $parkVehicle): JsonResponse
    {
        if ($parkVehicle->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $constats = $parkVehicle->constats()
            ->with(['author:id,name,company_name'])
            ->latest()
            ->get();

        return response()->json(['constats' => $constats]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'park_vehicle_id' => ['nullable', 'exists:park_vehicles,id'],
            'title' => ['required', 'string', 'max:180'],
            'description' => ['nullable', 'string', 'max:5000'],
            'audio' => ['nullable', 'file', 'max:10240'],
            'audio_duration_sec' => ['nullable', 'integer', 'min:0', 'max:3600'],
            'mileage_at_constat' => ['nullable', 'integer', 'min:0', 'max:2000000'],
            'constat_date' => ['nullable', 'date'],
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

        $hasText = ! empty($validated['description']);
        $hasAudio = ! empty($audioPath);
        $type = $hasText && $hasAudio ? 'mixed' : ($hasAudio ? 'audio' : 'written');

        $constat = VehicleConstat::create([
            'park_vehicle_id' => $validated['park_vehicle_id'] ?? null,
            'author_id' => $request->user()->id,
            'type' => $type,
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'audio_path' => $audioPath,
            'audio_duration_sec' => $validated['audio_duration_sec'] ?? null,
            'mileage_at_constat' => $validated['mileage_at_constat'] ?? null,
            'constat_date' => $validated['constat_date'] ?? now()->toDateString(),
        ]);

        $constat->load('author:id,name,company_name');

        return response()->json(['constat' => $constat], 201);
    }

    public function destroy(Request $request, VehicleConstat $constat): JsonResponse
    {
        if ($constat->author_id !== $request->user()->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $constat->delete();

        return response()->json(['message' => 'Constat supprimé.']);
    }
}
