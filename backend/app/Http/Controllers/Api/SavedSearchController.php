<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SavedSearch;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SavedSearchController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $searches = SavedSearch::where('user_id', $request->user()->id)
            ->latest()
            ->get();

        return response()->json(['saved_searches' => $searches]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'filters_json' => ['required', 'array'],
        ]);

        $savedSearch = SavedSearch::create([
            'user_id' => $request->user()->id,
            'name' => $validated['name'],
            'filters_json' => $validated['filters_json'],
        ]);

        return response()->json(['saved_search' => $savedSearch], 201);
    }

    public function destroy(Request $request, SavedSearch $savedSearch): JsonResponse
    {
        if ($savedSearch->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $savedSearch->delete();

        return response()->json(['message' => 'Recherche supprimée.']);
    }
}
