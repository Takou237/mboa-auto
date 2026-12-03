<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\HomeCard;
use App\Models\SiteSetting;
use Illuminate\Http\JsonResponse;

class SiteConfigController extends Controller
{
    public function show(): JsonResponse
    {
        $settingsRows = SiteSetting::all();
        $settings = [];
        foreach ($settingsRows as $row) {
            $val = $row->value;
            if ($row->type === 'boolean') {
                $val = $row->value === '1' || $row->value === 'true';
            } elseif ($row->type === 'json') {
                $decoded = json_decode((string) $row->value, true);
                $val = is_array($decoded) ? $decoded : [];
            }
            $settings[$row->key] = $val;
        }

        $cards = HomeCard::where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->groupBy('section');

        return response()->json([
            'settings' => $settings,
            'home_cards' => [
                'selected_category' => $cards->get('selected_category', collect())->values(),
                'popular_category' => $cards->get('popular_category', collect())->values(),
                'body_type' => $cards->get('body_type', collect())->values(),
            ],
        ]);
    }
}
