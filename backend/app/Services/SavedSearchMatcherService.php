<?php

namespace App\Services;

use App\Models\SavedSearch;
use App\Models\UserNotification;
use App\Models\Vehicle;

class SavedSearchMatcherService
{
    private const IGNORED_FILTER_KEYS = [
        'page',
        'per_page',
        'sort',
        'featured',
        'price_mode',
    ];

    /**
     * Compare a newly published/activated vehicle against all users' saved searches
     * and notify any user whose saved search matches at least 50% of its criteria.
     */
    public static function notifyMatchingSearches(Vehicle $vehicle): int
    {
        if ($vehicle->status !== 'active') {
            return 0;
        }

        $vehicle->loadMissing(['brand', 'carModel']);

        $searches = SavedSearch::query()
            ->where('user_id', '!=', $vehicle->user_id)
            ->get();

        if ($searches->isEmpty()) {
            return 0;
        }

        $created = 0;

        foreach ($searches as $search) {
            $filters = is_array($search->filters_json) ? $search->filters_json : [];
            $evaluation = self::evaluateMatch($vehicle, $filters);

            if ($evaluation['total'] === 0 || $evaluation['score'] < 50) {
                continue;
            }

            $score = $evaluation['score'];
            $uniqueKey = "saved_search_match:{$search->id}:vehicle:{$vehicle->id}";
            $priceLabel = number_format((int) $vehicle->price_fcfa, 0, ',', ' ').' FCFA';
            $titlePrefix = $score === 100
                ? 'Correspondance 100%'
                : "Correspondance {$score}%";

            $notification = UserNotification::firstOrCreate(
                ['unique_key' => $uniqueKey],
                [
                    'user_id' => $search->user_id,
                    'type' => 'saved_search_match',
                    'title' => "{$titlePrefix} : {$vehicle->title}",
                    'body' => "Nouvelle annonce ({$priceLabel} à {$vehicle->city}) correspondant à {$evaluation['matched']}/{$evaluation['total']} critère(s) de votre recherche « {$search->name} ».",
                    'data_json' => [
                        'vehicle_id' => $vehicle->id,
                        'saved_search_id' => $search->id,
                        'match_score' => $score,
                        'matched_criteria' => $evaluation['matched'],
                        'total_criteria' => $evaluation['total'],
                    ],
                ]
            );

            if ($notification->wasRecentlyCreated) {
                $created++;
            }
        }

        return $created;
    }

    /**
     * Evaluate percentage match between a vehicle and a saved search filter map.
     *
     * @return array{matched: int, total: int, score: int}
     */
    public static function evaluateMatch(Vehicle $vehicle, array $filters): array
    {
        $total = 0;
        $matched = 0;

        foreach ($filters as $key => $rawValue) {
            if (in_array($key, self::IGNORED_FILTER_KEYS, true)) {
                continue;
            }
            if ($rawValue === null || $rawValue === '' || $rawValue === false) {
                continue;
            }

            $value = is_string($rawValue) ? trim($rawValue) : $rawValue;
            if ($value === '') {
                continue;
            }

            $isMatch = match ($key) {
                'vehicle_type' => $vehicle->vehicle_type === (string) $value,
                'listing_type' => ($vehicle->listing_type ?? 'sale') === (string) $value,
                'brand_id' => (int) $vehicle->brand_id === (int) $value,
                'car_model_id' => (int) $vehicle->car_model_id === (int) $value,
                'body_type' => $vehicle->body_type === (string) $value,
                'fuel_type' => $vehicle->fuel_type === (string) $value,
                'transmission' => $vehicle->transmission === (string) $value,
                'condition' => $vehicle->condition === (string) $value,
                'city' => mb_strtolower((string) $vehicle->city) === mb_strtolower((string) $value),
                'year_min' => (int) $vehicle->year >= (int) $value,
                'year_max' => (int) $vehicle->year <= (int) $value,
                'price_min' => (int) $vehicle->price_fcfa >= (int) $value,
                'price_max' => (int) $vehicle->price_fcfa <= (int) $value,
                'mileage_max' => (int) $vehicle->mileage_km <= (int) $value,
                'ev' => ! in_array((string) $value, ['1', 'true'], true) || $vehicle->fuel_type === 'electrique',
                'q' => self::matchesKeyword($vehicle, (string) $value),
                default => null,
            };

            if ($isMatch === null) {
                continue;
            }

            $total++;
            if ($isMatch) {
                $matched++;
            }
        }

        $score = $total > 0 ? (int) round(($matched / $total) * 100) : 0;

        return [
            'matched' => $matched,
            'total' => $total,
            'score' => $score,
        ];
    }

    private static function matchesKeyword(Vehicle $vehicle, string $keyword): bool
    {
        $haystack = mb_strtolower(implode(' ', array_filter([
            $vehicle->title,
            $vehicle->description,
            $vehicle->city,
            $vehicle->brand?->name,
            $vehicle->carModel?->name,
        ])));

        return str_contains($haystack, mb_strtolower($keyword));
    }
}
