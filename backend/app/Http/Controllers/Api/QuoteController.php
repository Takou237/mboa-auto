<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Expense;
use App\Models\ParkVehicle;
use App\Models\Quote;
use App\Models\QuoteItem;
use App\Models\User;
use App\Models\UserNotification;
use App\Models\VehicleConstat;
use App\Models\WorkOrder;
use App\Services\SimplePdfService;
use App\Services\VoiceQuoteService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;

class QuoteController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $userId = $request->user()->id;
        $scope = $request->string('scope', 'all')->toString();

        $query = Quote::query()->with([
            'items',
            'author:id,name,phone,whatsapp_number,company_name,client_code',
            'author.quoteHeader',
            'client:id,name,phone,whatsapp_number,client_code',
            'parkVehicle:id,vehicle_code,brand_name,model_name,plate_number,year',
            'constat.author:id,name,company_name',
        ]);

        if ($scope === 'created') {
            $query->where('author_id', $userId);
        } elseif ($scope === 'received') {
            $query->where('client_id', $userId);
        } else {
            $query->where(function ($q) use ($userId) {
                $q->where('author_id', $userId)->orWhere('client_id', $userId);
            });
        }

        return response()->json(['quotes' => $query->latest()->get()]);
    }

    public function show(Request $request, Quote $quote): JsonResponse
    {
        $userId = $request->user()->id;
        if ($quote->author_id !== $userId && $quote->client_id !== $userId) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $quote->load([
            'items',
            'author:id,name,phone,whatsapp_number,company_name,client_code',
            'author.quoteHeader',
            'client:id,name,phone,whatsapp_number,client_code',
            'parkVehicle:id,vehicle_code,brand_name,model_name,plate_number,year,mileage_km',
            'constat.author:id,name,company_name',
        ]);

        return response()->json(['quote' => $quote]);
    }

    public function store(Request $request): JsonResponse
    {
        // Support JSON or multipart/form-data (when audio constat is uploaded inline)
        $itemsInput = $request->input('items');
        if (is_string($itemsInput)) {
            $decoded = json_decode($itemsInput, true);
            $request->merge(['items' => is_array($decoded) ? $decoded : []]);
        }

        $validated = $request->validate([
            'is_standalone' => ['nullable', 'boolean'],
            'client_code' => ['nullable', 'string', 'max:20'],
            'vehicle_code' => ['nullable', 'string', 'max:20'],
            'standalone_client_name' => ['nullable', 'string', 'max:150'],
            'standalone_client_phone' => ['nullable', 'string', 'max:40'],
            'standalone_vehicle_label' => ['nullable', 'string', 'max:180'],
            'title' => ['required', 'string', 'max:180'],
            'work_category' => ['required', 'string', 'max:50'],
            'notes' => ['nullable', 'string', 'max:3000'],
            'constat_id' => ['nullable', 'exists:vehicle_constats,id'],
            'constat_title' => ['nullable', 'string', 'max:180'],
            'constat_description' => ['nullable', 'string', 'max:5000'],
            'constat_audio' => ['nullable', 'file', 'max:10240'],
            'constat_audio_duration_sec' => ['nullable', 'integer', 'min:0', 'max:3600'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.designation' => ['required', 'string', 'max:200'],
            'items.*.item_type' => ['required', 'in:part,labor'],
            'items.*.work_category' => ['nullable', 'string', 'max:50'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:1000'],
            'items.*.unit_price_fcfa' => ['required', 'integer', 'min:0'],
            'items.*.is_part_replaced' => ['nullable', 'boolean'],
        ]);

        $isStandalone = filter_var($validated['is_standalone'] ?? false, FILTER_VALIDATE_BOOLEAN);
        $client = null;
        $parkVehicle = null;

        if (! $isStandalone) {
            if (empty($validated['client_code']) || empty($validated['vehicle_code'])) {
                return response()->json(['message' => 'Le code client et le code véhicule sont requis pour un devis lié.'], 422);
            }

            $client = User::where('client_code', strtoupper(trim($validated['client_code'])))->first();
            if (! $client) {
                return response()->json(['message' => 'Code client introuvable.'], 404);
            }

            $parkVehicle = ParkVehicle::where('vehicle_code', strtoupper(trim($validated['vehicle_code'])))
                ->where('user_id', $client->id)
                ->first();

            if (! $parkVehicle) {
                return response()->json(['message' => 'Code véhicule introuvable pour ce client.'], 404);
            }
        }

        $quote = DB::transaction(function () use ($request, $validated, $isStandalone, $client, $parkVehicle) {
            $constatId = $validated['constat_id'] ?? null;

            // Create inline constat if provided by the quote author
            $hasInlineConstat = ! empty($validated['constat_description'])
                || $request->hasFile('constat_audio')
                || ! empty($validated['constat_title']);

            if ($hasInlineConstat) {
                $audioPath = null;
                if ($request->hasFile('constat_audio')) {
                    $path = $request->file('constat_audio')->store('constats', 'public');
                    $audioPath = Storage::url($path);
                }

                $hasText = ! empty($validated['constat_description']);
                $hasAudio = ! empty($audioPath);
                $type = $hasText && $hasAudio ? 'mixed' : ($hasAudio ? 'audio' : 'written');

                $constat = VehicleConstat::create([
                    'park_vehicle_id' => $parkVehicle?->id,
                    'author_id' => $request->user()->id,
                    'type' => $type,
                    'title' => $validated['constat_title'] ?? ('Constat — ' . $validated['title']),
                    'description' => $validated['constat_description'] ?? null,
                    'audio_path' => $audioPath,
                    'audio_duration_sec' => $validated['constat_audio_duration_sec'] ?? null,
                    'mileage_at_constat' => $parkVehicle?->mileage_km,
                    'constat_date' => now()->toDateString(),
                ]);
                $constatId = $constat->id;
            }

            $total = 0;
            $preparedItems = [];
            foreach ($validated['items'] as $item) {
                $lineTotal = (int) $item['quantity'] * (int) $item['unit_price_fcfa'];
                $total += $lineTotal;
                $preparedItems[] = [
                    'designation' => $item['designation'],
                    'item_type' => $item['item_type'],
                    'work_category' => $item['work_category'] ?? $validated['work_category'],
                    'quantity' => (int) $item['quantity'],
                    'unit_price_fcfa' => (int) $item['unit_price_fcfa'],
                    'total_price_fcfa' => $lineTotal,
                    'is_part_replaced' => (bool) ($item['is_part_replaced'] ?? ($item['item_type'] === 'part')),
                ];
            }

            $quote = Quote::create([
                'author_id' => $request->user()->id,
                'client_id' => $client?->id,
                'park_vehicle_id' => $parkVehicle?->id,
                'constat_id' => $constatId,
                'is_standalone' => $isStandalone,
                'standalone_client_name' => $isStandalone ? ($validated['standalone_client_name'] ?? null) : null,
                'standalone_client_phone' => $isStandalone ? ($validated['standalone_client_phone'] ?? null) : null,
                'standalone_vehicle_label' => $isStandalone ? ($validated['standalone_vehicle_label'] ?? null) : null,
                'title' => $validated['title'],
                'work_category' => $validated['work_category'],
                'status' => $isStandalone ? 'draft' : 'pending_validation',
                'total_fcfa' => $total,
                'advance_paid_fcfa' => 0,
                'payment_status' => 'unpaid',
                'notes' => $validated['notes'] ?? null,
            ]);

            foreach ($preparedItems as $pItem) {
                QuoteItem::create(array_merge($pItem, ['quote_id' => $quote->id]));
            }

            if ($client && $client->id !== $request->user()->id) {
                UserNotification::create([
                    'user_id' => $client->id,
                    'type' => 'quote_received',
                    'title' => 'Nouveau devis reçu : ' . $quote->quote_number,
                    'body' => sprintf(
                        '%s a établi un devis "%s" (%s FCFA) pour votre véhicule %s %s.',
                        $request->user()->name,
                        $quote->title,
                        number_format($quote->total_fcfa, 0, ',', ' '),
                        $parkVehicle?->brand_name ?? '',
                        $parkVehicle?->model_name ?? ''
                    ),
                    'data_json' => [
                        'quote_id' => $quote->id,
                        'park_vehicle_id' => $parkVehicle?->id,
                    ],
                ]);
            }

            return $quote;
        });

        $quote->load([
            'items',
            'author:id,name,phone,whatsapp_number,company_name,client_code',
            'author.quoteHeader',
            'client:id,name,phone,whatsapp_number,client_code',
            'parkVehicle:id,vehicle_code,brand_name,model_name,plate_number,year',
            'constat.author:id,name,company_name',
        ]);

        return response()->json(['quote' => $quote], 201);
    }

    public function update(Request $request, Quote $quote): JsonResponse
    {
        if ($quote->author_id !== $request->user()->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $itemsInput = $request->input('items');
        if (is_string($itemsInput)) {
            $decoded = json_decode($itemsInput, true);
            $request->merge(['items' => is_array($decoded) ? $decoded : []]);
        }

        $validated = $request->validate([
            'title' => ['sometimes', 'string', 'max:180'],
            'work_category' => ['sometimes', 'string', 'max:50'],
            'notes' => ['nullable', 'string', 'max:3000'],
            'standalone_client_name' => ['nullable', 'string', 'max:150'],
            'standalone_client_phone' => ['nullable', 'string', 'max:40'],
            'standalone_vehicle_label' => ['nullable', 'string', 'max:180'],
            'constat_title' => ['nullable', 'string', 'max:180'],
            'constat_description' => ['nullable', 'string', 'max:5000'],
            'constat_audio' => ['nullable', 'file', 'max:10240'],
            'items' => ['sometimes', 'array', 'min:1'],
            'items.*.designation' => ['required_with:items', 'string', 'max:200'],
            'items.*.item_type' => ['required_with:items', 'in:part,labor'],
            'items.*.work_category' => ['nullable', 'string', 'max:50'],
            'items.*.quantity' => ['required_with:items', 'integer', 'min:1', 'max:1000'],
            'items.*.unit_price_fcfa' => ['required_with:items', 'integer', 'min:0'],
            'items.*.is_part_replaced' => ['nullable', 'boolean'],
        ]);

        DB::transaction(function () use ($request, $quote, $validated) {
            $constatId = $quote->constat_id;

            $hasInlineConstat = ! empty($validated['constat_description'])
                || $request->hasFile('constat_audio')
                || ! empty($validated['constat_title']);

            if ($hasInlineConstat) {
                $audioPath = null;
                if ($request->hasFile('constat_audio')) {
                    $path = $request->file('constat_audio')->store('constats', 'public');
                    $audioPath = Storage::url($path);
                }

                $hasText = ! empty($validated['constat_description']);
                $hasAudio = ! empty($audioPath);
                $type = $hasText && $hasAudio ? 'mixed' : ($hasAudio ? 'audio' : 'written');

                $constat = VehicleConstat::create([
                    'park_vehicle_id' => $quote->park_vehicle_id,
                    'author_id' => $request->user()->id,
                    'type' => $type,
                    'title' => $validated['constat_title'] ?? ('Constat — ' . ($validated['title'] ?? $quote->title)),
                    'description' => $validated['constat_description'] ?? null,
                    'audio_path' => $audioPath,
                    'constat_date' => now()->toDateString(),
                ]);
                $constatId = $constat->id;
            }

            $total = $quote->total_fcfa;
            if (! empty($validated['items'])) {
                $quote->items()->delete();
                $total = 0;
                foreach ($validated['items'] as $item) {
                    $lineTotal = (int) $item['quantity'] * (int) $item['unit_price_fcfa'];
                    $total += $lineTotal;
                    QuoteItem::create([
                        'quote_id' => $quote->id,
                        'designation' => $item['designation'],
                        'item_type' => $item['item_type'],
                        'work_category' => $item['work_category'] ?? ($validated['work_category'] ?? $quote->work_category),
                        'quantity' => (int) $item['quantity'],
                        'unit_price_fcfa' => (int) $item['unit_price_fcfa'],
                        'total_price_fcfa' => $lineTotal,
                        'is_part_replaced' => (bool) ($item['is_part_replaced'] ?? ($item['item_type'] === 'part')),
                    ]);
                }
            }

            $quote->update([
                'title' => $validated['title'] ?? $quote->title,
                'work_category' => $validated['work_category'] ?? $quote->work_category,
                'notes' => array_key_exists('notes', $validated) ? $validated['notes'] : $quote->notes,
                'standalone_client_name' => array_key_exists('standalone_client_name', $validated) ? $validated['standalone_client_name'] : $quote->standalone_client_name,
                'standalone_client_phone' => array_key_exists('standalone_client_phone', $validated) ? $validated['standalone_client_phone'] : $quote->standalone_client_phone,
                'standalone_vehicle_label' => array_key_exists('standalone_vehicle_label', $validated) ? $validated['standalone_vehicle_label'] : $quote->standalone_vehicle_label,
                'constat_id' => $constatId,
                'total_fcfa' => $total,
                'status' => $quote->is_standalone ? $quote->status : 'pending_validation',
                'updated_count' => $quote->updated_count + 1,
            ]);

            if ($quote->client_id && $quote->client_id !== $request->user()->id) {
                UserNotification::create([
                    'user_id' => $quote->client_id,
                    'type' => 'quote_updated',
                    'title' => 'Devis modifié : ' . $quote->quote_number,
                    'body' => sprintf(
                        '%s a mis à jour le devis "%s" (nouveau montant : %s FCFA). Veuillez le vérifier.',
                        $request->user()->name,
                        $quote->title,
                        number_format($quote->total_fcfa, 0, ',', ' ')
                    ),
                    'data_json' => [
                        'quote_id' => $quote->id,
                        'park_vehicle_id' => $quote->park_vehicle_id,
                    ],
                ]);
            }
        });

        $quote->load([
            'items',
            'author:id,name,phone,whatsapp_number,company_name,client_code',
            'author.quoteHeader',
            'client:id,name,phone,whatsapp_number,client_code',
            'parkVehicle:id,vehicle_code,brand_name,model_name,plate_number,year',
            'constat.author:id,name,company_name',
        ]);

        return response()->json(['quote' => $quote]);
    }

    public function validateQuote(Request $request, Quote $quote): JsonResponse
    {
        $userId = $request->user()->id;
        if ($quote->client_id !== $userId && ! ($quote->is_standalone && $quote->author_id === $userId)) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $validated = $request->validate([
            'action' => ['required', 'in:validate,reject'],
            'work_category' => ['nullable', 'string', 'max:50'],
            'advance_paid_fcfa' => ['nullable', 'integer', 'min:0'],
        ]);

        if ($validated['action'] === 'reject') {
            $quote->update(['status' => 'rejected']);

            return response()->json(['quote' => $quote->fresh(['items', 'author', 'client', 'parkVehicle', 'constat'])]);
        }

        $workCategory = $validated['work_category'] ?? $quote->work_category;
        $advance = (int) ($validated['advance_paid_fcfa'] ?? 0);
        if ($advance > $quote->total_fcfa) {
            $advance = $quote->total_fcfa;
        }

        $paymentStatus = $advance <= 0 ? 'unpaid' : ($advance >= $quote->total_fcfa ? 'paid' : 'partial');

        DB::transaction(function () use ($quote, $userId, $workCategory, $advance, $paymentStatus, $request) {
            $quote->update([
                'work_category' => $workCategory,
                'status' => 'validated',
                'advance_paid_fcfa' => $advance,
                'payment_status' => $paymentStatus,
                'validated_at' => now(),
            ]);

            WorkOrder::updateOrCreate(
                ['quote_id' => $quote->id],
                [
                    'user_id' => $userId,
                    'park_vehicle_id' => $quote->park_vehicle_id,
                    'category' => $workCategory,
                    'title' => $quote->title,
                    'description' => $quote->notes,
                    'progress_status' => 'planned',
                ]
            );

            if ($advance > 0) {
                Expense::create([
                    'user_id' => $userId,
                    'park_vehicle_id' => $quote->park_vehicle_id,
                    'quote_id' => $quote->id,
                    'category' => 'reparation',
                    'title' => 'Avance devis ' . $quote->quote_number . ' — ' . $quote->title,
                    'amount_fcfa' => $advance,
                    'expense_date' => now()->toDateString(),
                ]);
            }

            if ($quote->author_id !== $userId) {
                UserNotification::create([
                    'user_id' => $quote->author_id,
                    'type' => 'quote_validated',
                    'title' => 'Devis validé : ' . $quote->quote_number,
                    'body' => sprintf(
                        '%s a validé votre devis "%s" (catégorie : %s).',
                        $request->user()->name,
                        $quote->title,
                        $workCategory
                    ),
                    'data_json' => [
                        'quote_id' => $quote->id,
                        'park_vehicle_id' => $quote->park_vehicle_id,
                    ],
                ]);
            }
        });

        return response()->json([
            'quote' => $quote->fresh(['items', 'author.quoteHeader', 'client', 'parkVehicle', 'constat.author:id,name,company_name']),
        ]);
    }

    public function addPayment(Request $request, Quote $quote): JsonResponse
    {
        $userId = $request->user()->id;
        if ($quote->client_id !== $userId && $quote->author_id !== $userId) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $validated = $request->validate([
            'amount_fcfa' => ['required', 'integer', 'min:1'],
        ]);

        $remaining = max(0, $quote->total_fcfa - $quote->advance_paid_fcfa);
        $added = min((int) $validated['amount_fcfa'], $remaining);
        $newAdvance = $quote->advance_paid_fcfa + $added;
        $paymentStatus = $newAdvance >= $quote->total_fcfa ? 'paid' : ($newAdvance > 0 ? 'partial' : 'unpaid');

        DB::transaction(function () use ($quote, $newAdvance, $paymentStatus, $added, $userId) {
            $quote->update([
                'advance_paid_fcfa' => $newAdvance,
                'payment_status' => $paymentStatus,
            ]);

            if ($added > 0 && ($quote->client_id === $userId || $quote->is_standalone)) {
                Expense::create([
                    'user_id' => $userId,
                    'park_vehicle_id' => $quote->park_vehicle_id,
                    'quote_id' => $quote->id,
                    'category' => 'reparation',
                    'title' => 'Paiement devis ' . $quote->quote_number . ' — ' . $quote->title,
                    'amount_fcfa' => $added,
                    'expense_date' => now()->toDateString(),
                ]);
            }
        });

        return response()->json(['quote' => $quote->fresh(['items', 'author.quoteHeader', 'client', 'parkVehicle', 'constat'])]);
    }

    public function destroy(Request $request, Quote $quote): JsonResponse
    {
        if ($quote->author_id !== $request->user()->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $quote->delete();

        return response()->json(['message' => 'Devis supprimé.']);
    }

    public function voiceDraft(Request $request, VoiceQuoteService $voiceQuote): JsonResponse
    {
        $validated = $request->validate([
            'audio' => ['nullable', 'file', 'max:12288'],
            'transcript' => ['nullable', 'string', 'max:5000'],
            'lang' => ['nullable', 'in:fr,en'],
        ]);

        if (! $request->hasFile('audio') && empty($validated['transcript'])) {
            return response()->json([
                'message' => 'Veuillez fournir un enregistrement vocal ou une description du constat.',
            ], 422);
        }

        try {
            $draft = $voiceQuote->generateFromVoice(
                $request->file('audio'),
                $validated['transcript'] ?? null,
                $validated['lang'] ?? 'fr'
            );

            return response()->json(['draft' => $draft]);
        } catch (\Throwable $e) {
            return response()->json([
                'message' => $e->getMessage() ?: 'Erreur lors de la génération du devis vocal.',
            ], 422);
        }
    }

    public function pdfUrl(Request $request, Quote $quote): JsonResponse
    {
        $userId = $request->user()->id;
        if ($quote->author_id !== $userId && $quote->client_id !== $userId) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $url = URL::temporarySignedRoute(
            'quotes.pdf',
            now()->addMinutes(15),
            ['quote' => $quote->id]
        );

        return response()->json(['url' => $url]);
    }

    public function pdf(Request $request, Quote $quote): Response
    {
        if (! $request->hasValidSignature()) {
            abort(403, 'Lien PDF expiré ou invalide.');
        }

        $quote->load([
            'items',
            'author:id,name,phone,whatsapp_number,company_name,client_code',
            'author.quoteHeader',
            'client:id,name,phone,whatsapp_number,client_code',
            'parkVehicle:id,vehicle_code,brand_name,model_name,plate_number,year',
        ]);

        $pdf = new SimplePdfService();
        $left = 38.0;
        $right = 557.0;
        $fullW = $right - $left;

        $header = $quote->author?->quoteHeader;
        $senderName = $header?->company_name ?: ($quote->author?->company_name ?: ($quote->author?->name ?: 'MboaAuto'));
        $senderPhone = $header?->phone ?: ($quote->author?->phone ?: '');
        $senderAddress = $header?->address ?: '';
        $isInvoice = ($quote->document_type ?? '') === 'invoice' || str_starts_with((string) $quote->quote_number, 'FAC');
        $docTypeLabel = $isInvoice ? 'FACTURE' : 'DEVIS';
        $docLabel = $quote->quote_number ?: ($docTypeLabel . ' #' . $quote->id);

        // Top Orange Accent Bar + Dark Navy Executive Header
        $pdf->addRect($left, 804, $fullW, 4, [0.976, 0.451, 0.086]);
        $pdf->addRect($left, 732, $fullW, 72, [0.059, 0.090, 0.165]);
        $pdf->addText($left + 16, 780, $senderName, 16, true, [1, 1, 1]);
        $subHeader = trim($senderAddress . ($senderPhone ? '  |  Tel: ' . $senderPhone : ''), ' |');
        if ($subHeader !== '') {
            $pdf->addText($left + 16, 762, $subHeader, 9, false, [0.78, 0.82, 0.88]);
        }
        $pdf->addText($left + 16, 745, 'MboaAuto.cm  •  Document professionnel certifié', 8, false, [0.976, 0.451, 0.086]);

        $pdf->addRightText($right - 16, 780, $docTypeLabel, 15, true, [0.976, 0.451, 0.086]);
        $pdf->addRightText($right - 16, 762, $docLabel, 10, true, [1, 1, 1]);
        $pdf->addRightText($right - 16, 745, 'Date : ' . ($quote->created_at?->format('d/m/Y') ?? date('d/m/Y')), 9, false, [0.78, 0.82, 0.88]);

        // Two Side-by-Side Info Cards
        $cardY = 656.0;
        $cardH = 62.0;
        $colW = ($fullW - 12) / 2;

        // Left Card: Émetteur
        $pdf->addRect($left, $cardY, $colW, $cardH, [0.973, 0.980, 0.988]);
        $pdf->addStrokeRect($left, $cardY, $colW, $cardH, 0.6, [0.87, 0.89, 0.93]);
        $pdf->addText($left + 12, $cardY + 45, 'ÉMETTEUR / ATELIER', 8, true, [0.976, 0.451, 0.086]);
        $pdf->addText($left + 12, $cardY + 30, $senderName, 10, true, [0.06, 0.09, 0.16]);
        if ($senderPhone !== '') {
            $pdf->addText($left + 12, $cardY + 16, 'Tel : ' . $senderPhone, 9, false, [0.30, 0.35, 0.42]);
        }

        // Right Card: Client & Véhicule
        $clientName = $quote->is_standalone
            ? ($quote->standalone_client_name ?: '-')
            : ($quote->client?->name ?: '-');
        $clientPhone = $quote->is_standalone
            ? ($quote->standalone_client_phone ?: '')
            : ($quote->client?->phone ?: '');
        $vehicleLabel = $quote->is_standalone
            ? ($quote->standalone_vehicle_label ?: '-')
            : ($quote->parkVehicle
                ? trim($quote->parkVehicle->brand_name . ' ' . $quote->parkVehicle->model_name . ($quote->parkVehicle->plate_number ? ' (' . $quote->parkVehicle->plate_number . ')' : ''))
                : '-');

        $rightCardX = $left + $colW + 12;
        $pdf->addRect($rightCardX, $cardY, $colW, $cardH, [0.973, 0.980, 0.988]);
        $pdf->addStrokeRect($rightCardX, $cardY, $colW, $cardH, 0.6, [0.87, 0.89, 0.93]);
        $pdf->addText($rightCardX + 12, $cardY + 45, 'CLIENT & VÉHICULE', 8, true, [0.976, 0.451, 0.086]);
        $pdf->addText($rightCardX + 12, $cardY + 30, $clientName . ($clientPhone ? '  (' . $clientPhone . ')' : ''), 10, true, [0.06, 0.09, 0.16]);
        $pdf->addText($rightCardX + 12, $cardY + 16, 'Véhicule : ' . $vehicleLabel, 9, false, [0.30, 0.35, 0.42]);

        // Objet Banner
        $pdf->setY(632);
        $pdf->addText($left, $pdf->getY(), 'Objet : ' . ($quote->title ?: $docTypeLabel), 12, true, [0.06, 0.09, 0.16]);
        $pdf->moveDown(20);

        $drawTableHeader = function () use ($pdf, $left, $right, $fullW) {
            $tableY = $pdf->getY();
            $pdf->addRect($left, $tableY - 7, $fullW, 24, [0.059, 0.090, 0.165]);
            $pdf->addText($left + 10, $tableY + 1, 'Désignation', 9, true, [1, 1, 1]);
            $pdf->addRightText($left + 320, $tableY + 1, 'Qté', 9, true, [1, 1, 1]);
            $pdf->addRightText($left + 422, $tableY + 1, 'Prix unitaire', 9, true, [1, 1, 1]);
            $pdf->addRightText($right - 10, $tableY + 1, 'Sous-total', 9, true, [1, 1, 1]);
            $pdf->moveDown(25);
        };

        $drawFooter = function () use ($pdf, $left, $right) {
            $pdf->addLine($left, 52, $right, 52, 0.6, [0.87, 0.89, 0.93]);
            $pdf->addText($left, 38, 'MboaAuto.cm — Plateforme automobile du Cameroun', 8, false, [0.45, 0.50, 0.58]);
            $pdf->addRightText($right, 38, 'Merci de votre confiance', 8, true, [0.976, 0.451, 0.086]);
        };

        $drawTableHeader();

        $rowIndex = 0;
        foreach ($quote->items as $item) {
            $qty = max(1, (int) $item->quantity);
            $unit = (int) $item->unit_price_fcfa;
            $sub = $qty * $unit;
            $typeLabel = $item->item_type === 'labor' ? 'Main-d\'oeuvre' : 'Pièce';
            $lines = $pdf->wrapText($item->designation . ' (' . $typeLabel . ')', 42);
            $rowHeight = max(22, count($lines) * 13 + 8);

            if ($pdf->getY() - $rowHeight < 90) {
                $drawFooter();
                $pdf->newPage(780);
                $pdf->addText($left, $pdf->getY(), $docTypeLabel . ' ' . $docLabel . ' (suite)', 10, true, [0.45, 0.50, 0.58]);
                $pdf->moveDown(22);
                $drawTableHeader();
            }

            if ($rowIndex % 2 === 1) {
                $pdf->addRect($left, $pdf->getY() - $rowHeight + 13, $fullW, $rowHeight, [0.973, 0.980, 0.988]);
            }

            $rowY = $pdf->getY();
            $pdf->addRightText($left + 320, $rowY, 'x' . $qty, 9, true, [0.15, 0.18, 0.24]);
            $pdf->addRightText($left + 422, $rowY, number_format($unit, 0, ',', ' ') . ' FCFA', 9, false, [0.25, 0.30, 0.38]);
            $pdf->addRightText($right - 10, $rowY, number_format($sub, 0, ',', ' ') . ' FCFA', 9, true, [0.06, 0.09, 0.16]);

            foreach ($lines as $idx => $lineText) {
                $pdf->addText($left + 10, $pdf->getY(), $lineText, 9, $idx === 0, [0.12, 0.15, 0.22]);
                $pdf->moveDown(13);
            }
            $pdf->addLine($left, $pdf->getY() + 4, $right, $pdf->getY() + 4, 0.5, [0.90, 0.92, 0.95]);
            $pdf->moveDown(7);
            $rowIndex++;
        }

        // Totals Summary Box (move to next page if insufficient room)
        $hasAdvance = (int) $quote->advance_paid_fcfa > 0;
        $boxH = $hasAdvance ? 70 : 36;
        if ($pdf->getY() - $boxH < 95) {
            $drawFooter();
            $pdf->newPage(780);
            $pdf->addText($left, $pdf->getY(), $docTypeLabel . ' ' . $docLabel . ' — Récapitulatif', 10, true, [0.45, 0.50, 0.58]);
            $pdf->moveDown(24);
        }
        $boxW = 240.0;
        $boxX = $right - $boxW;
        $boxBottom = $pdf->getY() - $boxH + 22;

        $pdf->addRect($boxX, $boxBottom, $boxW, $boxH, [0.973, 0.980, 0.988]);
        $pdf->addStrokeRect($boxX, $boxBottom, $boxW, $boxH, 0.7, [0.87, 0.89, 0.93]);
        $pdf->addRect($boxX, $boxBottom + $boxH - 3, $boxW, 3, [0.976, 0.451, 0.086]);

        $pdf->addText($boxX + 14, $pdf->getY(), 'TOTAL TTC', 12, true, [0.06, 0.09, 0.16]);
        $pdf->addRightText(
            $right - 12,
            $pdf->getY(),
            number_format((int) $quote->total_fcfa, 0, ',', ' ') . ' FCFA',
            13,
            true,
            [0.92, 0.36, 0.05]
        );

        if ($hasAdvance) {
            $pdf->moveDown(19);
            $remaining = max(0, (int) $quote->total_fcfa - (int) $quote->advance_paid_fcfa);
            $pdf->addText($boxX + 14, $pdf->getY(), 'Avance payée', 9, false, [0.25, 0.30, 0.38]);
            $pdf->addRightText($right - 12, $pdf->getY(), number_format((int) $quote->advance_paid_fcfa, 0, ',', ' ') . ' FCFA', 9, true, [0.05, 0.55, 0.35]);
            $pdf->moveDown(16);
            $pdf->addText($boxX + 14, $pdf->getY(), 'Reste à payer', 10, true, [0.06, 0.09, 0.16]);
            $pdf->addRightText($right - 12, $pdf->getY(), number_format($remaining, 0, ',', ' ') . ' FCFA', 10, true, [0.06, 0.09, 0.16]);
        }

        if (! empty($quote->notes) && $pdf->getY() > 110) {
            $pdf->setY($boxBottom - 20);
            $pdf->addText($left, $pdf->getY(), 'Notes & Modalités :', 9, true, [0.25, 0.30, 0.38]);
            $pdf->moveDown(13);
            foreach ($pdf->wrapText((string) $quote->notes, 85) as $noteLine) {
                $pdf->addText($left, $pdf->getY(), $noteLine, 9, false, [0.35, 0.40, 0.48]);
                $pdf->moveDown(12);
            }
        }

        // Footer
        $drawFooter();

        $filename = preg_replace('/[^A-Za-z0-9_-]+/', '-', $docLabel) . '.pdf';

        return response($pdf->output(), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'inline; filename="' . $filename . '"',
        ]);
    }
}
