<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['nullable', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:150', 'unique:users,email'],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
            'phone' => ['nullable', 'string', 'max:30'],
            'whatsapp_number' => ['nullable', 'string', 'max:30'],
            'city' => ['nullable', 'string', 'max:80'],
            'account_type' => ['nullable', 'in:particulier,concessionnaire'],
            'company_name' => ['nullable', 'string', 'max:150'],
        ]);

        $name = $validated['name'] ?? strstr($validated['email'], '@', true) ?: $validated['email'];
        $phone = $validated['phone'] ?? null;
        $accountType = $validated['account_type'] ?? 'particulier';

        $user = User::create([
            'name' => $name,
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'phone' => $phone,
            'whatsapp_number' => $validated['whatsapp_number'] ?? ($phone ? preg_replace('/\D+/', '', $phone) : null),
            'city' => $validated['city'] ?? 'Douala',
            'account_type' => $accountType,
            'company_name' => $accountType === 'concessionnaire' ? ($validated['company_name'] ?? $name) : null,
            'is_verified' => false,
        ]);

        $token = $user->createToken('mboa-auto-spa')->plainTextToken;

        return response()->json([
            'user' => $user,
            'token' => $token,
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', $validated['email'])->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Identifiants incorrects.'],
            ]);
        }

        $token = $user->createToken('mboa-auto-spa')->plainTextToken;

        return response()->json([
            'user' => $user,
            'token' => $token,
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json(['message' => 'Déconnexion réussie.']);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['user' => $request->user()]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['nullable', 'string', 'max:30'],
            'whatsapp_number' => ['nullable', 'string', 'max:30'],
            'city' => ['required', 'string', 'max:80'],
            'account_type' => ['required', 'in:particulier,concessionnaire'],
            'company_name' => ['nullable', 'string', 'max:150'],
        ]);

        $user = $request->user();
        $phone = $validated['phone'] ?? null;
        $whatsapp = $validated['whatsapp_number'] ?? ($phone ? preg_replace('/\D+/', '', $phone) : null);

        $user->update([
            'name' => $validated['name'],
            'phone' => $phone,
            'whatsapp_number' => $whatsapp,
            'city' => $validated['city'],
            'account_type' => $validated['account_type'],
            'company_name' => $validated['account_type'] === 'concessionnaire'
                ? ($validated['company_name'] ?? $validated['name'])
                : null,
        ]);

        return response()->json(['user' => $user->fresh()]);
    }
}
