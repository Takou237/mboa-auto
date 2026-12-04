<?php

namespace App\Services;

use App\Models\Vehicle;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class MboaAdvisorService
{
    /**
     * Generates vehicle purchase advice in hybrid mode:
     * uses Gemini/OpenAI when configured, with automatic local rule-based fallback.
     *
     * @param  array<int, array{role: string, content: string}>  $history
     * @return array<string, mixed>
     */
    public function advise(string $message, string $lang = 'fr', array $history = []): array
    {
        $lang = $lang === 'en' ? 'en' : 'fr';

        $aiResult = $this->tryExternalAi($message, $lang, $history);
        if ($aiResult !== null) {
            $vehicles = $this->findMatchingVehicles($aiResult['search_filters'] ?? []);
            return [
                'reply' => $aiResult['reply'],
                'mode' => 'ai',
                'recommended_category' => $aiResult['recommended_category'] ?? null,
                'recommended_options' => $aiResult['recommended_options'] ?? [],
                'search_filters' => $aiResult['search_filters'] ?? [],
                'vehicles' => $vehicles,
                'follow_up_prompts' => $aiResult['follow_up_prompts'] ?? [],
            ];
        }

        return $this->buildLocalAdvice($message, $lang, $history);
    }

    /**
     * @param  array<int, array{role: string, content: string}>  $history
     * @return array<string, mixed>|null
     */
    private function tryExternalAi(string $message, string $lang, array $history): ?array
    {
        $geminiKey = config('services.gemini.key');
        $openaiKey = config('services.openai.key');

        if (empty($geminiKey) && empty($openaiKey)) {
            return null;
        }

        $systemPrompt = $this->buildSystemPrompt($lang);

        try {
            if (! empty($geminiKey)) {
                $model = config('services.gemini.model', 'gemini-3.5-flash-lite');
                $contents = [];
                foreach (array_slice($history, -8) as $turn) {
                    $contents[] = [
                        'role' => $turn['role'] === 'assistant' ? 'model' : 'user',
                        'parts' => [['text' => $turn['content']]],
                    ];
                }
                $contents[] = [
                    'role' => 'user',
                    'parts' => [['text' => $message]],
                ];

                $response = Http::timeout(12)
                    ->post("https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key={$geminiKey}", [
                        'systemInstruction' => ['parts' => [['text' => $systemPrompt]]],
                        'contents' => $contents,
                        'generationConfig' => [
                            'temperature' => 0.4,
                            'responseMimeType' => 'application/json',
                        ],
                    ]);

                if ($response->successful()) {
                    $text = data_get($response->json(), 'candidates.0.content.parts.0.text');
                    $decoded = $this->decodeAiJson($text);
                    if ($decoded !== null) {
                        return $decoded;
                    }
                }
            }

            if (! empty($openaiKey)) {
                $model = config('services.openai.model', 'gpt-4o-mini');
                $messages = [['role' => 'system', 'content' => $systemPrompt]];
                foreach (array_slice($history, -8) as $turn) {
                    $messages[] = [
                        'role' => $turn['role'] === 'assistant' ? 'assistant' : 'user',
                        'content' => $turn['content'],
                    ];
                }
                $messages[] = ['role' => 'user', 'content' => $message];

                $response = Http::timeout(12)
                    ->withToken($openaiKey)
                    ->post('https://api.openai.com/v1/chat/completions', [
                        'model' => $model,
                        'temperature' => 0.4,
                        'response_format' => ['type' => 'json_object'],
                        'messages' => $messages,
                    ]);

                if ($response->successful()) {
                    $text = data_get($response->json(), 'choices.0.message.content');
                    $decoded = $this->decodeAiJson($text);
                    if ($decoded !== null) {
                        return $decoded;
                    }
                }
            }
        } catch (\Throwable $e) {
            Log::warning('MboaAdvisor external AI fallback triggered: '.$e->getMessage());
        }

        return null;
    }

    private function buildSystemPrompt(string $lang): string
    {
        $languageLabel = $lang === 'en' ? 'English' : 'French';

        return <<<PROMPT
You are Mboa Guide, the smart automotive buying advisor for MboaAuto.cm in Cameroon.
Respond in {$languageLabel}. Help users choose between car, pickup, moto, utility, or camper based on their budget in FCFA, Cameroonian roads, city (Douala, Yaounde, Bafoussam, Kribi, etc.), fuel economy, maintenance, and family/business needs.

Return ONLY valid JSON with this exact schema:
{
  "reply": "Clear, helpful, structured advice in 2-4 short paragraphs with concrete recommendations and options to prioritize.",
  "recommended_category": "car|pickup|moto|utility|camper|null",
  "recommended_options": ["3 to 5 short option chips in {$languageLabel}"],
  "search_filters": {
    "vehicle_type": "optional: car|pickup|moto|utility|camper",
    "body_type": "optional: berline|suv|pickup|citadine|utilitaire|coupe|moto",
    "fuel_type": "optional: essence|diesel|hybride|electrique",
    "transmission": "optional: manuelle|automatique",
    "city": "optional city name",
    "price_max": "optional integer in FCFA"
  },
  "follow_up_prompts": ["2 or 3 short suggested follow-up questions in {$languageLabel}"]
}
PROMPT;
    }

    /**
     * @return array<string, mixed>|null
     */
    private function decodeAiJson(?string $raw): ?array
    {
        if (! is_string($raw) || trim($raw) === '') {
            return null;
        }
        $cleaned = trim($raw);
        if (str_starts_with($cleaned, '```')) {
            $cleaned = preg_replace('/^```(?:json)?\s*|\s*```$/', '', $cleaned) ?? $cleaned;
        }
        $decoded = json_decode($cleaned, true);
        if (! is_array($decoded) || empty($decoded['reply'])) {
            return null;
        }

        return $decoded;
    }

    /**
     * Smart local Cameroon automotive advisor when no external LLM key is active.
     *
     * @param  array<int, array{role: string, content: string}>  $history
     * @return array<string, mixed>
     */
    private function buildLocalAdvice(string $message, string $lang, array $history): array
    {
        $combined = mb_strtolower($message);
        foreach (array_slice($history, -4) as $turn) {
            if (($turn['role'] ?? '') === 'user') {
                $combined .= ' '.mb_strtolower((string) ($turn['content'] ?? ''));
            }
        }

        $filters = [];
        $options = [];
        $priceMax = $this->extractBudgetFcfa($message) ?? $this->extractBudgetFcfa($combined);
        if ($priceMax !== null) {
            $filters['price_max'] = $priceMax;
        }

        $city = $this->extractCity($combined);
        if ($city !== null) {
            $filters['city'] = $city;
        }

        // Fuel & transmission inference
        if (preg_match('/\b(diesel|gazoil|gasoil)\b/u', $combined)) {
            $filters['fuel_type'] = 'diesel';
        } elseif (preg_match('/\b(hybride|hybrid)\b/u', $combined)) {
            $filters['fuel_type'] = 'hybride';
        } elseif (preg_match('/\b(electrique|électrique|electric)\b/u', $combined)) {
            $filters['fuel_type'] = 'electrique';
        } elseif (preg_match('/\b(essence|petrol|econom|économ)\b/u', $combined)) {
            $filters['fuel_type'] = 'essence';
        }

        if (preg_match('/\b(auto|automatique|automatic)\b/u', $combined)) {
            $filters['transmission'] = 'automatique';
        } elseif (preg_match('/\b(manuel|manuelle|manual)\b/u', $combined)) {
            $filters['transmission'] = 'manuelle';
        }

        // Category & usage inference
        $category = 'car';
        $profile = 'general';

        if (preg_match('/\b(moto|scooter|deux roues|2 roues|bike|motorcycle|bendskin|livraison)\b/u', $combined)) {
            $category = 'moto';
            $profile = 'moto';
            $filters['vehicle_type'] = 'moto';
        } elseif (preg_match('/\b(camping|camping-car|motorhome|caravan|caravane|fourgon aménagé|van|road trip|voyager et dormir)\b/u', $combined)) {
            $category = 'camper';
            $profile = 'camper';
            $filters['vehicle_type'] = 'camper';
        } elseif (preg_match('/\b(utilitaire|camionnette|marchandise|transport|chantier|fourgon|utility|cargo)\b/u', $combined)) {
            $category = 'utility';
            $profile = 'utility';
            $filters['vehicle_type'] = 'utility';
        } elseif (preg_match('/\b(pick-?up|hilux|ranger|l200|navara|d-?max)\b/u', $combined)) {
            $category = 'pickup';
            $profile = 'piste';
            $filters['vehicle_type'] = 'pickup';
        } elseif (preg_match('/\b(piste|village|mauvaise route|brousse|4x4|suv|tout-?terrain|haut|trous|nid)\b/u', $combined)) {
            $category = 'car';
            $profile = 'suv_piste';
            $filters['vehicle_type'] = 'car';
            $filters['body_type'] = 'suv';
        } elseif (preg_match('/\b(famille|enfants|5 places|7 places|spacieuse|family)\b/u', $combined)) {
            $category = 'car';
            $profile = 'family';
            $filters['vehicle_type'] = 'car';
            $filters['body_type'] = 'suv';
        } elseif (preg_match('/\b(ville|douala|yaoundé|yaounde|embouteillage|yango|taxi|vtc|petite|citadine|économique|economique|débutant|debutant|city)\b/u', $combined)) {
            $category = 'car';
            $profile = 'city';
            $filters['vehicle_type'] = 'car';
        } elseif ($priceMax !== null && $priceMax <= 1800000) {
            $category = 'moto';
            $profile = 'budget_moto';
            $filters['vehicle_type'] = 'moto';
        } else {
            $filters['vehicle_type'] = 'car';
        }

        // Build localized advice & options
        [$reply, $options, $followUps] = $this->composeResponse($lang, $profile, $priceMax, $city, $filters);

        $vehicles = $this->findMatchingVehicles($filters);

        return [
            'reply' => $reply,
            'mode' => 'local',
            'recommended_category' => $category,
            'recommended_options' => $options,
            'search_filters' => $filters,
            'vehicles' => $vehicles,
            'follow_up_prompts' => $followUps,
        ];
    }

    /**
     * @return array{0: string, 1: array<int, string>, 2: array<int, string>}
     */
    private function composeResponse(string $lang, string $profile, ?int $priceMax, ?string $city, array $filters): array
    {
        $budgetText = $priceMax
            ? ($lang === 'fr'
                ? 'Avec votre budget max de '.number_format($priceMax, 0, ',', ' ').' FCFA, '
                : 'With your budget up to '.number_format($priceMax, 0, ',', ' ').' FCFA, ')
            : '';
        $cityText = $city
            ? ($lang === 'fr' ? " à {$city}" : " in {$city}")
            : '';

        if ($lang === 'en') {
            return match ($profile) {
                'moto', 'budget_moto' => [
                    "{$budgetText}a **Motorcycle or Scooter** is the smartest choice{$cityText}: it cuts through traffic jams, keeps fuel and maintenance costs very low, and parts are widely available.\n\n**Options to prioritize:**\n• 125cc–250cc engine for daily city commuting (or trail/enduro if you ride on unpaved roads)\n• Electric starter + disc brake for safety\n• Valid customs/registration papers and helmet gear",
                    ['125cc – 250cc', 'Low fuel use', 'Disc brakes', 'Trail / Enduro option'],
                    ['Compare with an entry-level city car', 'Show automatic scooters', 'What to inspect on a used bike?'],
                ],
                'camper' => [
                    "{$budgetText}a **Camper / Converted Van** fits your travel and autonomy goals{$cityText}.\n\n**Options to prioritize:**\n• Reliable diesel engine with high torque for long routes\n• Auxiliary battery / solar setup & sleeping space\n• Good ground clearance for coastal or up-country tracks",
                    ['Diesel engine', 'Solar / Aux battery', 'Sleeping layout', 'High clearance'],
                    ['Prefer a 4x4 SUV instead?', 'Check camper listings under 15M FCFA', 'Tips before a road trip in Cameroon'],
                ],
                'utility' => [
                    "{$budgetText}a **Utility Vehicle or Pick-up** is ideal for transporting goods and business operations{$cityText}.\n\n**Options to prioritize:**\n• Robust diesel engine with easy spare parts (Toyota, Renault, Peugeot, Isuzu)\n• Reinforced suspension and payload capacity\n• Clean chassis and service history",
                    ['Diesel', 'Reinforced suspension', 'High payload', 'Easy spare parts'],
                    ['Show double-cab pick-ups', 'Budget under 8M FCFA', 'Pre-purchase inspection checklist'],
                ],
                'suv_piste', 'piste' => [
                    "{$budgetText}an **SUV / 4x4 or Pick-up** is strongly recommended{$cityText} for rough roads, rain season, and highway trips.\n\n**Options to prioritize:**\n• High ground clearance & 4WD/AWD\n• Strong air conditioning (essential in Cameroon)\n• Proven reliability (e.g. Toyota RAV4, Hilux, Prado, Honda CR-V)",
                    ['High ground clearance', '4x4 / AWD', 'Strong A/C', 'Reverse camera'],
                    ['Under 6M FCFA SUVs', 'Automatic vs Manual for rough roads', 'Request a pre-purchase inspection'],
                ],
                'family' => [
                    "{$budgetText}a **5-to-7-seat SUV or spacious Sedan** gives your family comfort and safety{$cityText}.\n\n**Options to prioritize:**\n• Dual-zone A/C & rear vents\n• Airbags, ABS, and reverse camera\n• Affordable maintenance & good fuel economy",
                    ['5–7 seats', 'Strong A/C', 'ABS & Airbags', 'Reverse camera'],
                    ['Show family SUVs in Douala', 'Compare Petrol vs Hybrid', 'Best models under 7M FCFA'],
                ],
                default => [
                    "{$budgetText}a **compact City Car or Sedan** is the best all-around option{$cityText} for daily driving, low fuel consumption, and easy resale.\n\n**Options to prioritize:**\n• Automatic gearbox if you drive in heavy traffic\n• Working A/C & clean engine diagnostics\n• Models with abundant spare parts (Toyota Corolla/Yaris, Hyundai, Honda, Kia)",
                    ['Low fuel consumption', 'Automatic gearbox', 'Working A/C', 'Easy spare parts'],
                    ['I also drive on bad roads (SUV)', 'Compare with a motorcycle', 'Budget around 4M FCFA'],
                ],
            };
        }

        return match ($profile) {
            'moto', 'budget_moto' => [
                "{$budgetText}une **Moto ou un Scooter** est le choix le plus malin{$cityText} : vous évitez les embouteillages, réduisez fortement le carburant et l’entretien reste très accessible.\n\n**Options à privilégier :**\n• Cylindrée 125cc à 250cc pour la ville (ou Trail/Enduro si vous faites de la piste)\n• Démarreur électrique + frein à disque avant\n• Papiers en règle (carte grise / dédouanement) et bon état des pneus",
                ['125cc – 250cc', 'Faible conso', 'Freins à disque', 'Option Trail / Piste'],
                ['Comparer avec une petite voiture', 'Voir les scooters automatiques', 'Points à vérifier avant achat'],
            ],
            'camper' => [
                "{$budgetText}un **Camping-car ou Fourgon aménagé** correspond à votre besoin de voyage en toute autonomie{$cityText}.\n\n**Options à privilégier :**\n• Motorisation Diesel coupleuse pour les longs trajets\n• Couchage intégré, coin cuisine et batterie auxiliaire / panneau solaire\n• Bonne garde au sol et climatisation fonctionnelle",
                ['Moteur Diesel', 'Panneau solaire / Batterie', 'Aménagement couchage', 'Bonne garde au sol'],
                ['Plutôt un SUV 4x4 pour voyager ?', 'Voir les camping-cars disponibles', 'Conseils avant un road trip'],
            ],
            'utility' => [
                "{$budgetText}un **Utilitaire ou Pick-up** est idéal pour le transport de marchandises et votre activité{$cityText}.\n\n**Options à privilégier :**\n• Moteur Diesel robuste avec pièces disponibles partout (Toyota Hiace/Hilux, Renault, Peugeot, Isuzu)\n• Suspension renforcée et bon volume de chargement\n• Châssis sain sans corrosion importante",
                ['Diesel robuste', 'Suspension renforcée', 'Grand volume / Benne', 'Pièces faciles'],
                ['Voir les pick-ups double cabine', 'Budget moins de 8 millions FCFA', 'Demander une inspection'],
            ],
            'suv_piste', 'piste' => [
                "{$budgetText}un **SUV / 4x4 ou Pick-up** est vivement conseillé{$cityText} pour encaisser les routes dégradées, la saison des pluies et les trajets interurbains.\n\n**Options à privilégier :**\n• Garde au sol élevée et transmission 4x4 / intégrale\n• Climatisation efficace et suspension solide\n• Modèles réputés fiables au Cameroun (Toyota RAV4, Hilux, Prado, Honda CR-V)",
                ['Garde au sol haute', '4x4 / Intégrale', 'Clim performante', 'Caméra de recul'],
                ['SUV à moins de 6 millions FCFA', 'Boîte auto ou manuelle sur piste ?', 'Faire inspecter avant achat'],
            ],
            'family' => [
                "{$budgetText}un **SUV familial (5 à 7 places) ou une Berline spacieuse** vous offrira confort et sécurité{$cityText}.\n\n**Options à privilégier :**\n• Climatisation performante (idéalement avec buses arrière)\n• Airbags, ABS et caméra/radars de recul\n• Entretien maîtrisé et pièces courantes au Cameroun",
                ['5 à 7 places', 'Clim puissante', 'ABS & Airbags', 'Caméra de recul'],
                ['SUV familiaux à Douala', 'Essence ou Hybride ?', 'Meilleurs choix sous 7M FCFA'],
            ],
            default => [
                "{$budgetText}une **Citadine ou Berline compacte** est le meilleur équilibre{$cityText} pour la ville, une consommation maîtrisée et une revente facile.\n\n**Options à privilégier :**\n• Boîte automatique pour le confort dans les bouchons\n• Climatisation bien froide et moteur sain\n• Modèles aux pièces très répandues (Toyota Corolla/Yaris, Hyundai, Kia, Honda)",
                ['Faible consommation', 'Boîte automatique', 'Clim fonctionnelle', 'Pièces disponibles'],
                ['Je fais aussi de la piste (SUV)', 'Comparer avec une moto', 'Budget autour de 4 millions FCFA'],
            ],
        };
    }

    private function extractBudgetFcfa(string $text): ?int
    {
        if (preg_match('/(\d+(?:[.,]\d+)?)\s*(?:millions?|mio|m)\b/iu', $text, $m)) {
            $val = (float) str_replace(',', '.', $m[1]);
            if ($val > 0 && $val <= 500) {
                return (int) round($val * 1000000);
            }
        }
        if (preg_match('/(\d[\d\s.]{5,10})\s*(?:fcfa|cfa|f)?\b/iu', $text, $m)) {
            $digits = (int) preg_replace('/\D/', '', $m[1]);
            if ($digits >= 200000 && $digits <= 500000000) {
                return $digits;
            }
        }

        return null;
    }

    private function extractCity(string $text): ?string
    {
        $cities = [
            'douala' => 'Douala',
            'yaounde' => 'Yaoundé',
            'yaoundé' => 'Yaoundé',
            'bafoussam' => 'Bafoussam',
            'garoua' => 'Garoua',
            'bamenda' => 'Bamenda',
            'kribi' => 'Kribi',
            'limbe' => 'Limbe',
            'buea' => 'Buea',
            'maroua' => 'Maroua',
            'ngaoundere' => 'Ngaoundéré',
            'ngaoundéré' => 'Ngaoundéré',
        ];

        foreach ($cities as $needle => $proper) {
            if (str_contains($text, $needle)) {
                return $proper;
            }
        }

        return null;
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return array<int, Vehicle>
     */
    private function findMatchingVehicles(array $filters): array
    {
        $baseQuery = fn () => Vehicle::query()
            ->where('status', 'active')
            ->with(['brand:id,name,slug', 'carModel:id,name,slug', 'images', 'user:id,name,city,account_type,company_name,is_verified']);

        $query = $baseQuery();
        if (! empty($filters['vehicle_type'])) {
            $query->where('vehicle_type', $filters['vehicle_type']);
        }
        if (! empty($filters['body_type'])) {
            $query->where('body_type', $filters['body_type']);
        }
        if (! empty($filters['fuel_type'])) {
            $query->where('fuel_type', $filters['fuel_type']);
        }
        if (! empty($filters['transmission'])) {
            $query->where('transmission', $filters['transmission']);
        }
        if (! empty($filters['city'])) {
            $query->where('city', $filters['city']);
        }
        if (! empty($filters['price_max'])) {
            $query->where('price_fcfa', '<=', (int) $filters['price_max']);
        }

        $results = $query->orderByDesc('is_featured')->latest()->limit(4)->get();

        // Relax city/body_type if strict query returned nothing
        if ($results->isEmpty() && ! empty($filters['vehicle_type'])) {
            $relaxed = $baseQuery()->where('vehicle_type', $filters['vehicle_type']);
            if (! empty($filters['price_max'])) {
                $relaxed->where('price_fcfa', '<=', (int) $filters['price_max']);
            }
            $results = $relaxed->orderByDesc('is_featured')->latest()->limit(4)->get();
        }

        if ($results->isEmpty()) {
            $results = $baseQuery()->orderByDesc('is_featured')->latest()->limit(4)->get();
        }

        return $results->all();
    }
}
