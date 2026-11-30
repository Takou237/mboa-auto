<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Favorite;
use App\Models\Vehicle;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FavoriteController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $favorites = Favorite::query()
            ->with(['vehicle.brand:id,name,slug', 'vehicle.carModel:id,name,slug', 'vehicle.images', 'vehicle.user:id,name,city,account_type,company_name,is_verified'])
            ->where('user_id', $request->user()->id)
            ->latest()
            ->get()
            ->pluck('vehicle')
            ->filter()
            ->values();

        return response()->json(['favorites' => $favorites]);
    }

    public function toggle(Request $request, Vehicle $vehicle): JsonResponse
    {
        $existing = Favorite::where('user_id', $request->user()->id)
            ->where('vehicle_id', $vehicle->id)
            ->first();

        if ($existing) {
            $existing->delete();
            return response()->json(['favorited' => false]);
        }

        Favorite::create([
            'user_id' => $request->user()->id,
            'vehicle_id' => $vehicle->id,
        ]);

        return response()->json(['favorited' => true], 201);
    }
}
