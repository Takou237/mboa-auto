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

        return response()->json([
            'inquiries' => $inquiries,
            'unread_count' => $inquiries->whereNull('read_at')->count(),
        ]);
    }

    public function markRead(Request $request, Inquiry $inquiry): JsonResponse
    {
        $inquiry->loadMissing('vehicle:id,user_id');
        if (! $inquiry->vehicle || $inquiry->vehicle->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Accès refusé.'], 403);
        }

        if (! $inquiry->read_at) {
            $inquiry->update(['read_at' => now()]);
        }

        $unreadCount = Inquiry::query()
            ->whereNull('read_at')
            ->whereHas('vehicle', fn ($q) => $q->where('user_id', $request->user()->id))
            ->count();

        return response()->json([
            'inquiry' => $inquiry,
            'unread_count' => $unreadCount,
        ]);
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
