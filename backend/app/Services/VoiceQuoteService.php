<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class VoiceQuoteService
{
    /**
     * Transcribes a mechanic's voice note (or text description) with Gemini
     * and returns a structured quote draft.
     *
     * @return array<string, mixed>
     */
    public function generateFromVoice(?UploadedFile $audio, ?string $textPrompt = null, string $lang = 'fr'): array
    {
        $geminiKey = config('services.gemini.key');
        $model = config('services.gemini.model', 'gemini-3.5-flash-lite');

        if (empty($geminiKey)) {
            throw new \RuntimeException('Clé API Gemini non configurée sur le serveur.');
        }

        $systemInstruction = $lang === 'en'
            ? <<<'PROMPT'
You are an automotive workshop assistant in Cameroon (currency: FCFA).
Listen to the mechanic's voice note (or read their diagnostic note) and produce a clean, structured repair quote in JSON.
Rules:
1. Transcribe what the mechanic said accurately in "transcript".
2. Create a short, clear "title" for the quote (max 80 chars).
3. Choose "work_category" strictly from: mecanique, carrosserie, electricite, entretien, climatisation, pneumatique, autre.
4. Write a clean diagnostic summary in "constat_description".
5. Extract every part and labor item into "items" array. Each item must have:
   - "designation": string
   - "item_type": "part" or "labor"
   - "quantity": integer >= 1
   - "unit_price_fcfa": integer >= 0 (unit price in FCFA; if the mechanic gave a total for quantity > 1, divide to get unit price; if no price mentioned, use 0).
6. If the mechanic mentions the client's name, phone number, or vehicle brand/model/plate, extract them into:
   - "client_name": string or null
   - "client_phone": string or null
   - "vehicle_label": string or null
Return ONLY valid JSON matching:
{"transcript":"...","title":"...","work_category":"mecanique","constat_description":"...","client_name":null,"client_phone":null,"vehicle_label":null,"items":[{"designation":"...","item_type":"part","quantity":1,"unit_price_fcfa":0}]}
PROMPT
            : <<<'PROMPT'
Tu es un assistant d'atelier automobile au Cameroun (devise : FCFA).
Écoute la note vocale du garagiste (ou lis son constat) et produis un devis écrit structuré en JSON.
Règles :
1. Transcris fidèlement ce que le garagiste a dit dans "transcript".
2. Propose un "title" court et clair pour le devis (max 80 caractères).
3. Choisis "work_category" strictement parmi : mecanique, carrosserie, electricite, entretien, climatisation, pneumatique, autre.
4. Rédige un résumé propre du constat dans "constat_description".
5. Liste chaque pièce et main-d'œuvre dans le tableau "items". Chaque élément doit contenir :
   - "designation": chaîne de caractères claire (en français)
   - "item_type": "part" (pièce) ou "labor" (main-d'œuvre)
   - "quantity": entier >= 1
   - "unit_price_fcfa": entier >= 0 (prix unitaire en FCFA ; ex. "25 mille" -> 25000 ; si aucun prix n'est mentionné, mets 0).
6. Si le garagiste mentionne le nom du client, son numéro de téléphone ou la marque/modèle du véhicule, extrais-les dans :
   - "client_name": chaîne ou null
   - "client_phone": chaîne ou null
   - "vehicle_label": chaîne ou null (ex: "Toyota Prado", "Mercedes C200")
Retourne UNIQUEMENT du JSON valide au format :
{"transcript":"...","title":"...","work_category":"mecanique","constat_description":"...","client_name":null,"client_phone":null,"vehicle_label":null,"items":[{"designation":"...","item_type":"part","quantity":1,"unit_price_fcfa":0}]}
PROMPT;

        $parts = [];

        if ($audio !== null) {
            $mime = $audio->getMimeType() ?: 'audio/mp4';
            if ($mime === 'video/mp4' || $mime === 'audio/x-m4a') {
                $mime = 'audio/mp4';
            }
            $base64 = base64_encode(file_get_contents($audio->getRealPath()));
            $parts[] = [
                'inline_data' => [
                    'mime_type' => $mime,
                    'data' => $base64,
                ],
            ];
        }

        $instructionText = $textPrompt
            ? "Note du garagiste : {$textPrompt}"
            : ($lang === 'en'
                ? 'Transcribe this mechanic voice note and generate the structured quote JSON.'
                : 'Transcris cette note vocale du garagiste et génère le devis structuré en JSON.');

        $parts[] = ['text' => $instructionText];

        $response = Http::timeout(25)
            ->post("https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key={$geminiKey}", [
                'systemInstruction' => ['parts' => [['text' => $systemInstruction]]],
                'contents' => [
                    [
                        'role' => 'user',
                        'parts' => $parts,
                    ],
                ],
                'generationConfig' => [
                    'temperature' => 0.2,
                    'responseMimeType' => 'application/json',
                ],
            ]);

        if (! $response->successful()) {
            Log::warning('VoiceQuoteService Gemini error', [
                'status' => $response->status(),
                'body' => $response->body(),
            ]);
            throw new \RuntimeException('Impossible d’analyser la note vocale avec Gemini pour le moment.');
        }

        $rawText = data_get($response->json(), 'candidates.0.content.parts.0.text');
        $decoded = is_string($rawText) ? json_decode($rawText, true) : null;

        if (! is_array($decoded)) {
            throw new \RuntimeException('Réponse IA invalide lors de la génération du devis.');
        }

        $allowedCategories = ['mecanique', 'carrosserie', 'electricite', 'entretien', 'climatisation', 'pneumatique', 'autre'];
        $category = in_array($decoded['work_category'] ?? '', $allowedCategories, true)
            ? $decoded['work_category']
            : 'mecanique';

        $items = [];
        foreach (($decoded['items'] ?? []) as $row) {
            if (! is_array($row) || empty($row['designation'])) {
                continue;
            }
            $items[] = [
                'designation' => mb_substr(trim((string) $row['designation']), 0, 200),
                'item_type' => ($row['item_type'] ?? 'part') === 'labor' ? 'labor' : 'part',
                'quantity' => max(1, (int) ($row['quantity'] ?? 1)),
                'unit_price_fcfa' => max(0, (int) ($row['unit_price_fcfa'] ?? 0)),
                'is_part_replaced' => ($row['item_type'] ?? 'part') === 'part',
            ];
        }

        if (empty($items)) {
            $items[] = [
                'designation' => mb_substr(trim((string) ($decoded['title'] ?? 'Diagnostic / Réparation')), 0, 200),
                'item_type' => 'labor',
                'quantity' => 1,
                'unit_price_fcfa' => 0,
                'is_part_replaced' => false,
            ];
        }

        return [
            'transcript' => (string) ($decoded['transcript'] ?? $textPrompt ?? ''),
            'title' => mb_substr(trim((string) ($decoded['title'] ?? 'Devis suite à constat')), 0, 180),
            'work_category' => $category,
            'constat_description' => (string) ($decoded['constat_description'] ?? ''),
            'client_name' => ! empty($decoded['client_name']) ? mb_substr(trim((string) $decoded['client_name']), 0, 150) : null,
            'client_phone' => ! empty($decoded['client_phone']) ? mb_substr(trim((string) $decoded['client_phone']), 0, 40) : null,
            'vehicle_label' => ! empty($decoded['vehicle_label']) ? mb_substr(trim((string) $decoded['vehicle_label']), 0, 180) : null,
            'items' => $items,
        ];
    }
}
