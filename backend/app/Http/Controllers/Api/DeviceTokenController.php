<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DeviceToken;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DeviceTokenController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'token' => ['required', 'string', 'max:512'],
            'platform' => ['nullable', 'in:android,ios,web'],
            'engagement_enabled' => ['nullable', 'boolean'],
        ]);

        $deviceToken = DeviceToken::updateOrCreate(
            ['token' => $validated['token']],
            [
                'user_id' => $request->user()->id,
                'platform' => $validated['platform'] ?? 'android',
                'engagement_enabled' => $validated['engagement_enabled'] ?? true,
                'last_seen_at' => now(),
            ]
        );

        return response()->json(['device_token' => $deviceToken], 201);
    }

    public function updatePreferences(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'engagement_enabled' => ['required', 'boolean'],
        ]);

        DeviceToken::where('user_id', $request->user()->id)->update([
            'engagement_enabled' => $validated['engagement_enabled'],
        ]);

        return response()->json(['engagement_enabled' => $validated['engagement_enabled']]);
    }

    public function destroy(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'token' => ['required', 'string', 'max:512'],
        ]);

        DeviceToken::where('user_id', $request->user()->id)
            ->where('token', $validated['token'])
            ->delete();

        return response()->json(['message' => 'Token supprimé.']);
    }
}
