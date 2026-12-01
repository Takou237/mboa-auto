<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\QuoteHeader;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class QuoteHeaderController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $header = QuoteHeader::where('user_id', $request->user()->id)->first();

        return response()->json(['header' => $header]);
    }

    public function upsert(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'company_name' => ['required', 'string', 'max:160'],
            'activity_label' => ['nullable', 'string', 'max:160'],
            'logo' => ['nullable', 'image', 'max:3072'],
            'phone' => ['nullable', 'string', 'max:40'],
            'email' => ['nullable', 'email', 'max:150'],
            'address' => ['nullable', 'string', 'max:220'],
            'city' => ['nullable', 'string', 'max:80'],
            'tax_id' => ['nullable', 'string', 'max:80'],
            'footer_note' => ['nullable', 'string', 'max:1000'],
        ]);

        $existing = QuoteHeader::where('user_id', $request->user()->id)->first();
        $logoPath = $existing?->logo_path;

        if ($request->hasFile('logo')) {
            $path = $request->file('logo')->store('quote_logos', 'public');
            $logoPath = Storage::url($path);
        }

        $header = QuoteHeader::updateOrCreate(
            ['user_id' => $request->user()->id],
            [
                'company_name' => $validated['company_name'],
                'activity_label' => $validated['activity_label'] ?? null,
                'logo_path' => $logoPath,
                'phone' => $validated['phone'] ?? null,
                'email' => $validated['email'] ?? null,
                'address' => $validated['address'] ?? null,
                'city' => $validated['city'] ?? null,
                'tax_id' => $validated['tax_id'] ?? null,
                'footer_note' => $validated['footer_note'] ?? null,
            ]
        );

        return response()->json(['header' => $header]);
    }
}
