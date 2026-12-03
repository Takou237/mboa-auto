<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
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
            'is_garage' => ['nullable', 'boolean'],
            'garage_specialties' => ['nullable', 'array'],
            'garage_specialties.*' => ['string', 'max:50'],
            'garage_address' => ['nullable', 'string', 'max:200'],
            'garage_description' => ['nullable', 'string', 'max:2000'],
            'garage_photo_url' => ['nullable', 'string', 'max:500'],
            'garage_photo' => ['nullable', 'image', 'max:5120'],
        ]);

        $user = $request->user();
        $phone = $validated['phone'] ?? null;
        $whatsapp = $validated['whatsapp_number'] ?? ($phone ? preg_replace('/\D+/', '', $phone) : null);

        $garagePhotoPath = $user->garage_photo_path;
        if ($request->hasFile('garage_photo')) {
            $stored = $request->file('garage_photo')->store('garages', 'public');
            $garagePhotoPath = Storage::url($stored);
        } elseif (array_key_exists('garage_photo_url', $validated)) {
            $garagePhotoPath = $validated['garage_photo_url'] ?: null;
        }

        $user->update([
            'name' => $validated['name'],
            'phone' => $phone,
            'whatsapp_number' => $whatsapp,
            'city' => $validated['city'],
            'account_type' => $validated['account_type'],
            'company_name' => $validated['account_type'] === 'concessionnaire'
                ? ($validated['company_name'] ?? $validated['name'])
                : null,
            'is_garage' => $validated['is_garage'] ?? $user->is_garage,
            'garage_specialties' => $validated['garage_specialties'] ?? $user->garage_specialties,
            'garage_address' => $validated['garage_address'] ?? $user->garage_address,
            'garage_description' => $validated['garage_description'] ?? $user->garage_description,
            'garage_photo_path' => $garagePhotoPath,
        ]);

        return response()->json(['user' => $user->fresh()]);
    }

    public function updateEmail(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'email' => ['required', 'email', 'max:150', 'unique:users,email,' . $user->id],
            'current_password' => ['required', 'string'],
        ]);

        if (! Hash::check($validated['current_password'], $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['Le mot de passe actuel est incorrect.'],
            ]);
        }

        $user->update(['email' => $validated['email']]);

        return response()->json(['user' => $user->fresh()]);
    }

    public function updatePassword(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
        ]);

        if (! Hash::check($validated['current_password'], $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['Le mot de passe actuel est incorrect.'],
            ]);
        }

        $user->update(['password' => Hash::make($validated['password'])]);

        return response()->json(['message' => 'Mot de passe mis à jour avec succès.']);
    }

    public function verifyPhone(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'phone' => ['nullable', 'string', 'max:30'],
        ]);

        $phone = $validated['phone'] ?? $user->phone;
        if (empty($phone)) {
            throw ValidationException::withMessages([
                'phone' => ['Veuillez renseigner un numéro de téléphone avant de le vérifier.'],
            ]);
        }

        $user->update([
            'phone' => $phone,
            'whatsapp_number' => $user->whatsapp_number ?: preg_replace('/\D+/', '', $phone),
            'is_verified' => true,
        ]);

        return response()->json(['user' => $user->fresh()]);
    }

    public function updateCommunication(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'newsletter_opt_in' => ['required', 'boolean'],
        ]);

        $user = $request->user();
        $user->update(['newsletter_opt_in' => $validated['newsletter_opt_in']]);

        return response()->json(['user' => $user->fresh()]);
    }

    public function deleteAccount(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'password' => ['required', 'string'],
        ]);

        if (! Hash::check($validated['password'], $user->password)) {
            throw ValidationException::withMessages([
                'password' => ['Mot de passe incorrect.'],
            ]);
        }

        $user->tokens()->delete();
        $user->delete();

        return response()->json(['message' => 'Votre compte a été supprimé.']);
    }
}
