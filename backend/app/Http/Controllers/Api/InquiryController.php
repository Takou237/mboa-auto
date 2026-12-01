<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Inquiry;
use App\Models\Vehicle;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class InquiryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $inquiries = Inquiry::query()
            ->with(['vehicle:id,title,price_fcfa,status'])
            ->whereHas('vehicle', fn ($q) => $q->where('user_id', $request->user()->id))
            ->latest()
            ->get();

        return response()->json(['inquiries' => $inquiries]);
    }

    public function store(Request $request, Vehicle $vehicle): JsonResponse
    {
        $validated = $request->validate([
            'sender_name' => ['required', 'string', 'max:120'],
            'sender_phone' => ['required', 'string', 'max:40'],
            'message' => ['required', 'string', 'max:2000'],
        ]);

        $inquiry = Inquiry::create([
            'vehicle_id' => $vehicle->id,
            'sender_name' => $validated['sender_name'],
            'sender_phone' => $validated['sender_phone'],
            'message' => $validated['message'],
        ]);

        return response()->json([
            'message' => 'Votre message a bien été envoyé au vendeur.',
            'inquiry' => $inquiry,
        ], 201);
    }
}
