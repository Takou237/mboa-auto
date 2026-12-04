<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\MboaAdvisorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AssistantController extends Controller
{
    public function chat(Request $request, MboaAdvisorService $advisor): JsonResponse
    {
        $validated = $request->validate([
            'message' => ['required', 'string', 'max:1000'],
            'lang' => ['nullable', 'in:fr,en'],
            'history' => ['nullable', 'array', 'max:12'],
            'history.*.role' => ['required_with:history', 'in:user,assistant'],
            'history.*.content' => ['required_with:history', 'string', 'max:1500'],
        ]);

        $result = $advisor->advise(
            $validated['message'],
            $validated['lang'] ?? 'fr',
            $validated['history'] ?? [],
        );

        return response()->json($result);
    }
}
