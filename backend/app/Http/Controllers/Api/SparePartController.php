<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SparePart;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SparePartController extends Controller
{
    public const VEHICLE_CATEGORIES = [
        ['value' => 'car', 'label_fr' => 'Voitures', 'label_en' => 'Cars'],
        ['value' => 'moto', 'label_fr' => 'Motos', 'label_en' => 'Motorbikes'],
        ['value' => 'utility', 'label_fr' => 'Utilitaires', 'label_en' => 'Utility & Trucks'],
        ['value' => 'heavy_machinery', 'label_fr' => 'Engins lourds', 'label_en' => 'Heavy machinery'],
    ];

    public const PART_TYPES = [
        ['value' => 'moteur', 'label_fr' => 'Moteur & Allumage', 'label_en' => 'Engine & Ignition'],
        ['value' => 'freinage', 'label_fr' => 'Freinage', 'label_en' => 'Braking'],
        ['value' => 'suspension', 'label_fr' => 'Suspension & Direction', 'label_en' => 'Suspension & Steering'],
        ['value' => 'carrosserie', 'label_fr' => 'Carrosserie', 'label_en' => 'Bodywork'],
        ['value' => 'electricite', 'label_fr' => 'Électricité & Batterie', 'label_en' => 'Electrical & Battery'],
        ['value' => 'filtration', 'label_fr' => 'Filtration & Entretien', 'label_en' => 'Filtration & Service'],
        ['value' => 'pneumatiques', 'label_fr' => 'Pneumatiques & Jantes', 'label_en' => 'Tires & Rims'],
        ['value' => 'transmission', 'label_fr' => 'Transmission & Embrayage', 'label_en' => 'Transmission & Clutch'],
        ['value' => 'refroidissement', 'label_fr' => 'Refroidissement & Clim', 'label_en' => 'Cooling & A/C'],
        ['value' => 'echappement', 'label_fr' => 'Échappement', 'label_en' => 'Exhaust'],
        ['value' => 'eclairage', 'label_fr' => 'Éclairage & Optiques', 'label_en' => 'Lighting'],
        ['value' => 'interieur', 'label_fr' => 'Habitacle & Intérieur', 'label_en' => 'Interior'],
    ];

    public const DEFAULT_MANUFACTURERS = [
        'Bosch',
        'Valeo',
        'Brembo',
        'Monroe',
        'Mann-Filter',
        'Michelin',
        'Denso',
        'KYB',
        'NGK',
        'Mahle',
        'Continental',
        'SKF',
        'Origine OEM',
    ];

    public function index(Request $request): JsonResponse
    {
        $driver = DB::connection()->getDriverName();
        $likeOp = $driver === 'pgsql' ? 'ilike' : 'like';

        $query = SparePart::query()
            ->with(['user:id,name,city,account_type,company_name,is_verified,phone,whatsapp_number'])
            ->where('status', 'active');

        if ($search = $request->string('q')->trim()->toString()) {
            $query->where(function ($q) use ($search, $likeOp) {
                $q->where('title', $likeOp, "%{$search}%")
                    ->orWhere('manufacturer', $likeOp, "%{$search}%")
                    ->orWhere('oem_reference', $likeOp, "%{$search}%")
                    ->orWhere('compatible_models', $likeOp, "%{$search}%")
                    ->orWhere('description', $likeOp, "%{$search}%")
                    ->orWhere('city', $likeOp, "%{$search}%");
            });
        }

        if ($request->filled('user_id')) {
            $query->where('user_id', (int) $request->input('user_id'));
        }
        if ($request->filled('part_type')) {
            $query->where('part_type', $request->string('part_type')->toString());
        }
        if ($request->filled('vehicle_category')) {
            $query->where('vehicle_category', $request->string('vehicle_category')->toString());
        }
        if ($request->filled('manufacturer')) {
            $query->where('manufacturer', $likeOp, $request->string('manufacturer')->toString());
        }
        if ($compatBrand = $request->string('compatible_brand')->trim()->toString()) {
            $query->where(function ($q) use ($compatBrand, $likeOp) {
                $q->where('compatible_models', $likeOp, "%{$compatBrand}%")
                    ->orWhere('title', $likeOp, "%{$compatBrand}%")
                    ->orWhere('compatible_brands', $likeOp, "%{$compatBrand}%");
            });
        }
        if ($oem = $request->string('oem_reference')->trim()->toString()) {
            $query->where('oem_reference', $likeOp, "%{$oem}%");
        }
        if ($request->filled('condition')) {
            $query->where('condition', $request->string('condition')->toString());
        }
        if ($request->filled('city')) {
            $query->where('city', $likeOp, $request->string('city')->toString());
        }
        if ($neighborhood = $request->string('neighborhood')->trim()->toString()) {
            $query->where('neighborhood', $likeOp, "%{$neighborhood}%");
        }
        if ($request->filled('price_min')) {
            $query->where('price_fcfa', '>=', (int) $request->input('price_min'));
        }
        if ($request->filled('price_max')) {
            $query->where('price_fcfa', '<=', (int) $request->input('price_max'));
        }
        if ($request->filled('min_qty')) {
            $query->where('quantity', '>=', (int) $request->input('min_qty'));
        }
        if ($request->boolean('verified_only')) {
            $query->whereHas('user', fn ($u) => $u->where('is_verified', true));
        }
        if ($request->boolean('featured')) {
            $query->where('is_featured', true);
        }

        match ($request->string('sort')->toString()) {
            'price_asc' => $query->orderBy('price_fcfa'),
            'price_desc' => $query->orderByDesc('price_fcfa'),
            'views_desc' => $query->orderByDesc('views_count'),
            default => $query->orderByDesc('is_featured')->latest(),
        };

        $perPage = min(max((int) $request->input('per_page', 12), 1), 48);

        return response()->json($query->paginate($perPage));
    }

    public function meta(): JsonResponse
    {
        $typeCounts = SparePart::where('status', 'active')
            ->selectRaw('part_type, COUNT(*) as total')
            ->groupBy('part_type')
            ->pluck('total', 'part_type');

        $mfgCounts = SparePart::where('status', 'active')
            ->selectRaw('manufacturer, COUNT(*) as total')
            ->groupBy('manufacturer')
            ->pluck('total', 'manufacturer');

        $cityCounts = SparePart::where('status', 'active')
            ->selectRaw('city, COUNT(*) as total')
            ->groupBy('city')
            ->pluck('total', 'city');

        $vehicleCategoryCounts = SparePart::where('status', 'active')
            ->selectRaw('vehicle_category, COUNT(*) as total')
            ->groupBy('vehicle_category')
            ->pluck('total', 'vehicle_category');

        $allMfgNames = collect(self::DEFAULT_MANUFACTURERS)
            ->merge($mfgCounts->keys())
            ->unique()
            ->values();

        return response()->json([
            'total_active' => SparePart::where('status', 'active')->count(),
            'vehicle_categories' => collect(self::VEHICLE_CATEGORIES)->map(fn ($vc) => [
                ...$vc,
                'count' => (int) ($vehicleCategoryCounts[$vc['value']] ?? 0),
            ]),
            'part_types' => collect(self::PART_TYPES)->map(fn ($t) => [
                ...$t,
                'count' => (int) ($typeCounts[$t['value']] ?? 0),
            ]),
            'manufacturers' => $allMfgNames->map(fn ($name) => [
                'name' => $name,
                'count' => (int) ($mfgCounts[$name] ?? 0),
            ])->sortByDesc('count')->values(),
            'conditions' => [
                ['value' => 'neuf', 'label_fr' => 'Neuf', 'label_en' => 'New'],
                ['value' => 'occasion', 'label_fr' => 'Occasion', 'label_en' => 'Used'],
                ['value' => 'reconditionne', 'label_fr' => 'Reconditionné', 'label_en' => 'Refurbished'],
            ],
            'cities' => collect(['Douala', 'Yaoundé', 'Bafoussam', 'Garoua', 'Bamenda', 'Kribi', 'Limbé', 'Ngaoundéré'])
                ->map(fn ($c) => ['name' => $c, 'count' => (int) ($cityCounts[$c] ?? 0)]),
        ]);
    }

    public function show(SparePart $sparePart): JsonResponse
    {
        $sparePart->increment('views_count');
        $sparePart->load('user:id,name,city,account_type,company_name,is_verified,phone,whatsapp_number');

        $similar = SparePart::query()
            ->where('status', 'active')
            ->where('id', '!=', $sparePart->id)
            ->where(function ($q) use ($sparePart) {
                $q->where('part_type', $sparePart->part_type)
                    ->orWhere('manufacturer', $sparePart->manufacturer);
            })
            ->limit(4)
            ->get();

        return response()->json([
            'spare_part' => $sparePart,
            'similar' => $similar,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validTypes = collect(self::PART_TYPES)->pluck('value')->implode(',');

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'part_type' => ['required', "in:{$validTypes}"],
            'vehicle_category' => ['nullable', 'in:car,moto,utility,heavy_machinery'],
            'manufacturer' => ['required', 'string', 'max:80'],
            'oem_reference' => ['nullable', 'string', 'max:80'],
            'compatible_brands' => ['nullable'],
            'compatible_models' => ['nullable', 'string', 'max:255'],
            'condition' => ['required', 'in:neuf,occasion,reconditionne'],
            'price_fcfa' => ['required', 'integer', 'min:500'],
            'quantity' => ['nullable', 'integer', 'min:1', 'max:10000'],
            'city' => ['required', 'string', 'max:80'],
            'neighborhood' => ['nullable', 'string', 'max:100'],
            'contact_phone' => ['nullable', 'string', 'max:40'],
            'description' => ['nullable', 'string', 'max:4000'],
            'image_url' => ['nullable', 'string', 'max:500'],
            'image' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:10240'],
        ]);

        $imageUrl = $validated['image_url'] ?? null;
        if ($request->hasFile('image')) {
            $stored = $request->file('image')->store('spare-parts', 'public');
            $imageUrl = '/storage/'.$stored;
        }

        $compatBrands = $validated['compatible_brands'] ?? [];
        if (is_string($compatBrands)) {
            $decoded = json_decode($compatBrands, true);
            $compatBrands = is_array($decoded)
                ? $decoded
                : array_values(array_filter(array_map('trim', explode(',', $compatBrands))));
        }

        $part = SparePart::create([
            'user_id' => $request->user()->id,
            'title' => $validated['title'],
            'part_type' => $validated['part_type'],
            'vehicle_category' => $validated['vehicle_category'] ?? 'car',
            'manufacturer' => $validated['manufacturer'],
            'oem_reference' => $validated['oem_reference'] ?? null,
            'compatible_brands' => $compatBrands,
            'compatible_models' => $validated['compatible_models'] ?? null,
            'condition' => $validated['condition'],
            'price_fcfa' => $validated['price_fcfa'],
            'quantity' => $validated['quantity'] ?? 1,
            'city' => $validated['city'],
            'neighborhood' => $validated['neighborhood'] ?? null,
            'contact_phone' => $validated['contact_phone'] ?? $request->user()->phone,
            'description' => $validated['description'] ?? null,
            'image_url' => $imageUrl ?: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=700&q=80',
            'status' => 'active',
        ]);

        $part->load('user:id,name,city,account_type,company_name,is_verified,phone,whatsapp_number');

        return response()->json([
            'message' => 'Annonce de pièce détachée publiée avec succès.',
            'spare_part' => $part,
        ], 201);
    }

    public function destroy(Request $request, SparePart $sparePart): JsonResponse
    {
        if ($sparePart->user_id !== $request->user()->id && ! $request->user()->is_admin) {
            return response()->json(['message' => 'Accès refusé.'], 403);
        }

        $sparePart->delete();

        return response()->json(['message' => 'Annonce supprimée.']);
    }
}
