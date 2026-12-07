<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SparePart;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Http\JsonResponse;

class SellerController extends Controller
{
    public function show(User $user): JsonResponse
    {
        $seller = [
            'id' => $user->id,
            'name' => $user->name,
            'company_name' => $user->company_name,
            'account_type' => $user->account_type,
            'city' => $user->city,
            'phone' => $user->phone,
            'whatsapp_number' => $user->whatsapp_number,
            'is_verified' => (bool) $user->is_verified,
            'is_garage' => (bool) $user->is_garage,
            'garage_specialties' => $user->garage_specialties,
            'garage_address' => $user->garage_address,
            'garage_description' => $user->garage_description,
            'garage_photo_path' => $user->garage_photo_path,
            'created_at' => $user->created_at?->toISOString(),
        ];

        $vehicles = Vehicle::query()
            ->with(['brand:id,name,slug', 'carModel:id,name,slug', 'images', 'user:id,name,city,account_type,company_name,is_verified,phone,whatsapp_number'])
            ->where('user_id', $user->id)
            ->where('status', 'active')
            ->latest()
            ->get();

        $spareParts = SparePart::query()
            ->with(['user:id,name,city,account_type,company_name,is_verified,phone,whatsapp_number'])
            ->where('user_id', $user->id)
            ->where('status', 'active')
            ->latest()
            ->get();

        return response()->json([
            'seller' => $seller,
            'vehicles' => $vehicles,
            'spare_parts' => $spareParts,
            'stats' => [
                'vehicles_count' => $vehicles->count(),
                'spare_parts_count' => $spareParts->count(),
                'total_listings' => $vehicles->count() + $spareParts->count(),
            ],
        ]);
    }
}
