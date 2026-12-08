<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdviceArticle;
use App\Models\Brand;
use App\Models\CarModel;
use App\Models\Expense;
use App\Models\Garage;
use App\Models\GarageAppointment;
use App\Models\HomeCard;
use App\Models\Inquiry;
use App\Models\InspectionRequest;
use App\Models\ParkVehicle;
use App\Models\Quote;
use App\Models\SavedSearch;
use App\Models\SiteSetting;
use App\Models\SparePart;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\WorkOrder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AdminController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', $validated['email'])->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Identifiants administrateur incorrects.'],
            ]);
        }

        if (! $user->is_admin) {
            return response()->json([
                'message' => 'Accès refusé. Ce compte n’est pas administrateur.',
            ], 403);
        }

        $token = $user->createToken('mboa-auto-admin')->plainTextToken;

        return response()->json([
            'user' => $user,
            'token' => $token,
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['user' => $request->user()]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json(['message' => 'Session administrateur fermée.']);
    }

    public function dashboard(): JsonResponse
    {
        $kpis = [
            'users_total' => User::count(),
            'users_verified' => User::where('is_verified', true)->count(),
            'users_concessionnaires' => User::where('account_type', 'concessionnaire')->count(),
            'users_garages' => User::where('is_garage', true)->count(),
            'users_admins' => User::where('is_admin', true)->count(),

            'vehicles_total' => Vehicle::count(),
            'vehicles_active' => Vehicle::where('status', 'active')->count(),
            'vehicles_sold' => Vehicle::where('status', 'sold')->count(),
            'vehicles_draft' => Vehicle::where('status', 'draft')->count(),
            'vehicles_featured' => Vehicle::where('is_featured', true)->count(),
            'vehicles_views' => (int) Vehicle::sum('views_count'),
            'vehicles_rent' => Vehicle::where('listing_type', 'rent')->count(),
            'vehicles_sale' => Vehicle::where('listing_type', 'sale')->orWhereNull('listing_type')->count(),
            'vehicles_heavy_machinery' => Vehicle::where('vehicle_type', 'heavy_machinery')->count(),

            'spare_parts_total' => SparePart::count(),
            'spare_parts_active' => SparePart::where('status', 'active')->count(),
            'spare_parts_featured' => SparePart::where('is_featured', true)->count(),
            'saved_searches_total' => SavedSearch::count(),

            'inquiries_total' => Inquiry::count(),
            'appointments_total' => GarageAppointment::count(),
            'appointments_pending' => GarageAppointment::where('status', 'pending')->count(),
            'inspections_total' => InspectionRequest::count(),
            'inspections_pending' => InspectionRequest::where('status', 'pending')->count(),

            'park_vehicles_total' => ParkVehicle::count(),
            'quotes_total' => Quote::count(),
            'quotes_validated' => Quote::whereIn('status', ['validated', 'completed'])->count(),
            'quotes_total_fcfa' => (int) Quote::sum('total_fcfa'),
            'works_total' => WorkOrder::count(),
            'expenses_total_fcfa' => (int) Expense::sum('amount_fcfa'),
            'brands_total' => Brand::count(),
            'models_total' => CarModel::count(),
        ];

        $byCity = Vehicle::selectRaw('city, COUNT(*) as total')
            ->groupBy('city')
            ->orderByDesc('total')
            ->limit(8)
            ->get();

        $byFuel = Vehicle::selectRaw('fuel_type, COUNT(*) as total')
            ->groupBy('fuel_type')
            ->orderByDesc('total')
            ->get();

        $byBody = Vehicle::selectRaw('body_type, COUNT(*) as total')
            ->groupBy('body_type')
            ->orderByDesc('total')
            ->get();

        return response()->json([
            'kpis' => $kpis,
            'charts' => [
                'by_city' => $byCity,
                'by_fuel' => $byFuel,
                'by_body' => $byBody,
            ],
            'recent' => [
                'users' => User::latest()->limit(6)->get(),
                'vehicles' => Vehicle::with(['brand', 'carModel', 'user'])->latest()->limit(6)->get(),
                'appointments' => GarageAppointment::with(['client', 'garage'])->latest()->limit(6)->get(),
                'quotes' => Quote::with(['author', 'client'])->latest()->limit(6)->get(),
            ],
        ]);
    }

    // --- USERS ---
    public function users(Request $request): JsonResponse
    {
        $query = User::withCount(['vehicles', 'parkVehicles']);

        if ($search = $request->string('q')->trim()->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('client_code', 'like', "%{$search}%")
                    ->orWhere('company_name', 'like', "%{$search}%")
                    ->orWhere('city', 'like', "%{$search}%");
            });
        }

        if ($type = $request->string('account_type')->trim()->toString()) {
            $query->where('account_type', $type);
        }
        if ($request->boolean('only_garages')) {
            $query->where('is_garage', true);
        }
        if ($request->boolean('only_admins')) {
            $query->where('is_admin', true);
        }

        return response()->json($query->latest()->paginate(20));
    }

    public function updateUser(Request $request, User $user): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'city' => ['sometimes', 'string', 'max:80'],
            'account_type' => ['sometimes', 'in:particulier,concessionnaire'],
            'is_verified' => ['sometimes', 'boolean'],
            'is_garage' => ['sometimes', 'boolean'],
            'is_admin' => ['sometimes', 'boolean'],
        ]);

        if (isset($validated['is_admin']) && ! $validated['is_admin'] && $user->id === $request->user()->id) {
            return response()->json(['message' => 'Vous ne pouvez pas retirer votre propre rôle admin.'], 422);
        }

        $user->update($validated);

        return response()->json(['user' => $user->fresh()]);
    }

    public function destroyUser(Request $request, User $user): JsonResponse
    {
        if ($user->id === $request->user()->id) {
            return response()->json(['message' => 'Impossible de supprimer votre propre compte administrateur.'], 422);
        }

        $user->delete();

        return response()->json(['message' => 'Utilisateur supprimé.']);
    }

    // --- VEHICLES ---
    public function vehicles(Request $request): JsonResponse
    {
        $likeOp = DB::connection()->getDriverName() === 'pgsql' ? 'ilike' : 'like';
        $query = Vehicle::with(['brand', 'carModel', 'user', 'images']);

        if ($search = $request->string('q')->trim()->toString()) {
            $query->where(function ($q) use ($search, $likeOp) {
                $q->where('title', $likeOp, "%{$search}%")
                    ->orWhere('city', $likeOp, "%{$search}%");
            });
        }
        if ($status = $request->string('status')->trim()->toString()) {
            $query->where('status', $status);
        }
        if ($vehicleType = $request->string('vehicle_type')->trim()->toString()) {
            $query->where('vehicle_type', $vehicleType);
        }
        if ($listingType = $request->string('listing_type')->trim()->toString()) {
            $query->where('listing_type', $listingType);
        }
        if ($request->boolean('only_featured')) {
            $query->where('is_featured', true);
        }

        return response()->json($query->latest()->paginate(20));
    }

    public function updateVehicle(Request $request, Vehicle $vehicle): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['sometimes', 'in:active,sold,draft'],
            'is_featured' => ['sometimes', 'boolean'],
            'has_verified_history' => ['sometimes', 'boolean'],
            'price_rating' => ['sometimes', 'in:very_good,good,fair'],
        ]);

        $vehicle->update($validated);

        return response()->json(['vehicle' => $vehicle->fresh(['brand', 'carModel', 'user', 'images'])]);
    }

    public function destroyVehicle(Vehicle $vehicle): JsonResponse
    {
        $vehicle->delete();

        return response()->json(['message' => 'Annonce supprimée.']);
    }

    // --- GARAGES, APPOINTMENTS & INSPECTIONS ---
    public function garages(): JsonResponse
    {
        $items = Garage::with(['user:id,name,email,client_code'])
            ->orderBy('is_verified')
            ->latest()
            ->limit(100)
            ->get();

        return response()->json(['garages' => $items]);
    }

    public function updateGarage(Request $request, Garage $garage): JsonResponse
    {
        $validated = $request->validate([
            'is_verified' => ['required', 'boolean'],
        ]);

        $garage->update($validated);

        return response()->json(['garage' => $garage->fresh(['user:id,name,email,client_code'])]);
    }

    public function appointments(): JsonResponse
    {
        $items = GarageAppointment::with(['client', 'garage', 'parkVehicle'])
            ->latest()
            ->limit(100)
            ->get();

        return response()->json(['appointments' => $items]);
    }

    public function updateAppointment(Request $request, GarageAppointment $appointment): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:pending,confirmed,completed,cancelled'],
        ]);

        $appointment->update($validated);

        return response()->json(['appointment' => $appointment->fresh(['client', 'garage', 'parkVehicle'])]);
    }

    public function inspections(): JsonResponse
    {
        $items = InspectionRequest::with(['vehicle', 'buyer', 'inspector'])
            ->latest()
            ->limit(100)
            ->get();

        return response()->json(['inspections' => $items]);
    }

    public function updateInspection(Request $request, InspectionRequest $inspection): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:pending,accepted,completed,cancelled'],
            'inspector_recommendation' => ['nullable', 'string', 'max:2000'],
        ]);

        $inspection->update($validated);

        return response()->json(['inspection' => $inspection->fresh(['vehicle', 'buyer', 'inspector'])]);
    }

    // --- BRANDS & MODELS ---
    public function brands(): JsonResponse
    {
        $brands = Brand::with(['carModels' => fn ($q) => $q->orderBy('name')])
            ->withCount('vehicles')
            ->orderByDesc('is_popular')
            ->orderBy('name')
            ->get();

        return response()->json(['brands' => $brands]);
    }

    public function storeBrand(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:80', 'unique:brands,name'],
            'logo_url' => ['nullable', 'string', 'max:500'],
            'is_popular' => ['sometimes', 'boolean'],
        ]);

        $brand = Brand::create([
            'name' => $validated['name'],
            'slug' => Str::slug($validated['name']),
            'logo_url' => $validated['logo_url'] ?? null,
            'is_popular' => $validated['is_popular'] ?? false,
        ]);

        return response()->json(['brand' => $brand->load('carModels')->loadCount('vehicles')], 201);
    }

    public function updateBrand(Request $request, Brand $brand): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:80', 'unique:brands,name,' . $brand->id],
            'logo_url' => ['nullable', 'string', 'max:500'],
            'is_popular' => ['sometimes', 'boolean'],
        ]);

        if (isset($validated['name'])) {
            $validated['slug'] = Str::slug($validated['name']);
        }

        $brand->update($validated);

        return response()->json(['brand' => $brand->fresh('carModels')->loadCount('vehicles')]);
    }

    public function destroyBrand(Brand $brand): JsonResponse
    {
        if ($brand->vehicles()->exists()) {
            return response()->json(['message' => 'Impossible de supprimer une marque liée à des annonces.'], 422);
        }
        $brand->carModels()->delete();
        $brand->delete();

        return response()->json(['message' => 'Marque supprimée.']);
    }

    public function storeModel(Request $request, Brand $brand): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'vehicle_type' => ['required', 'in:car,pickup,moto,utility,camper,heavy_machinery'],
        ]);

        $model = $brand->carModels()->create([
            'name' => $validated['name'],
            'slug' => Str::slug($validated['name']),
            'vehicle_type' => $validated['vehicle_type'],
        ]);

        return response()->json(['model' => $model], 201);
    }

    public function destroyModel(CarModel $carModel): JsonResponse
    {
        if ($carModel->vehicles()->exists()) {
            return response()->json(['message' => 'Impossible de supprimer un modèle lié à des annonces.'], 422);
        }
        $carModel->delete();

        return response()->json(['message' => 'Modèle supprimé.']);
    }

    // --- ADVICE ARTICLES ---
    public function advice(): JsonResponse
    {
        return response()->json([
            'articles' => AdviceArticle::orderBy('sort_order')->orderBy('id')->get(),
        ]);
    }

    public function storeAdvice(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'category' => ['required', 'in:code_route,entretien,securite,papiers_vehicule'],
            'title' => ['required', 'string', 'max:180'],
            'summary' => ['required', 'string', 'max:300'],
            'content' => ['required', 'string'],
            'is_published' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer'],
        ]);

        $article = AdviceArticle::create($validated);

        return response()->json(['article' => $article], 201);
    }

    public function updateAdvice(Request $request, AdviceArticle $adviceArticle): JsonResponse
    {
        $validated = $request->validate([
            'category' => ['sometimes', 'in:code_route,entretien,securite,papiers_vehicule'],
            'title' => ['sometimes', 'string', 'max:180'],
            'summary' => ['sometimes', 'string', 'max:300'],
            'content' => ['sometimes', 'string'],
            'is_published' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer'],
        ]);

        $adviceArticle->update($validated);

        return response()->json(['article' => $adviceArticle->fresh()]);
    }

    public function destroyAdvice(AdviceArticle $adviceArticle): JsonResponse
    {
        $adviceArticle->delete();

        return response()->json(['message' => 'Article supprimé.']);
    }

    // --- DYNAMIC SITE SETTINGS & HOME CARDS ---
    public function settings(): JsonResponse
    {
        return response()->json([
            'settings' => SiteSetting::orderBy('group')->orderBy('id')->get(),
        ]);
    }

    public function updateSettings(Request $request): JsonResponse
    {
        if ($request->hasFile('hero_image_file')) {
            $request->validate([
                'hero_image_file' => ['image', 'max:5120'],
            ]);
            $path = $request->file('hero_image_file')->store('site', 'public');
            SiteSetting::updateOrCreate(
                ['key' => 'hero_image_url'],
                ['value' => Storage::url($path), 'type' => 'image', 'group' => 'hero', 'label' => 'Image Hero']
            );
        }

        $items = $request->input('settings', []);
        if (is_string($items)) {
            $items = json_decode($items, true) ?? [];
        }

        foreach ($items as $key => $value) {
            $setting = SiteSetting::where('key', $key)->first();
            if (! $setting) {
                continue;
            }
            if ($setting->type === 'boolean') {
                $normalized = ($value === true || $value === 1 || $value === '1' || $value === 'true') ? '1' : '0';
                $setting->update(['value' => $normalized]);
            } elseif ($setting->type === 'json') {
                $encoded = is_array($value) ? json_encode(array_values($value)) : (string) $value;
                $setting->update(['value' => $encoded]);
            } else {
                $setting->update(['value' => $value]);
            }
        }

        return response()->json([
            'message' => 'Paramètres du site mis à jour.',
            'settings' => SiteSetting::orderBy('group')->orderBy('id')->get(),
        ]);
    }

    public function homeCards(): JsonResponse
    {
        return response()->json([
            'cards' => HomeCard::orderBy('section')->orderBy('sort_order')->orderBy('id')->get(),
        ]);
    }

    public function storeHomeCard(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'section' => ['required', 'in:selected_category,popular_category,body_type'],
            'key_slug' => ['nullable', 'string', 'max:60'],
            'title_fr' => ['required', 'string', 'max:120'],
            'title_en' => ['required', 'string', 'max:120'],
            'subtitle_fr' => ['nullable', 'string', 'max:160'],
            'subtitle_en' => ['nullable', 'string', 'max:160'],
            'query_url' => ['required', 'string', 'max:255'],
            'image_url' => ['nullable', 'string', 'max:500'],
            'tint_class' => ['nullable', 'string', 'max:60'],
            'icon_name' => ['nullable', 'string', 'max:40'],
            'tags_fr' => ['nullable', 'array'],
            'tags_en' => ['nullable', 'array'],
            'sort_order' => ['sometimes', 'integer'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $card = HomeCard::create($validated);

        return response()->json(['card' => $card], 201);
    }

    public function updateHomeCard(Request $request, HomeCard $homeCard): JsonResponse
    {
        $validated = $request->validate([
            'section' => ['sometimes', 'in:selected_category,popular_category,body_type'],
            'key_slug' => ['nullable', 'string', 'max:60'],
            'title_fr' => ['sometimes', 'string', 'max:120'],
            'title_en' => ['sometimes', 'string', 'max:120'],
            'subtitle_fr' => ['nullable', 'string', 'max:160'],
            'subtitle_en' => ['nullable', 'string', 'max:160'],
            'query_url' => ['sometimes', 'string', 'max:255'],
            'image_url' => ['nullable', 'string', 'max:500'],
            'tint_class' => ['nullable', 'string', 'max:60'],
            'icon_name' => ['nullable', 'string', 'max:40'],
            'tags_fr' => ['nullable', 'array'],
            'tags_en' => ['nullable', 'array'],
            'sort_order' => ['sometimes', 'integer'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $homeCard->update($validated);

        return response()->json(['card' => $homeCard->fresh()]);
    }

    public function destroyHomeCard(HomeCard $homeCard): JsonResponse
    {
        $homeCard->delete();

        return response()->json(['message' => 'Carte supprimée.']);
    }

    // --- SPARE PARTS ---
    public function spareParts(Request $request): JsonResponse
    {
        $likeOp = DB::connection()->getDriverName() === 'pgsql' ? 'ilike' : 'like';
        $query = SparePart::with(['user:id,name,email,city,company_name']);

        if ($search = $request->string('q')->trim()->toString()) {
            $query->where(function ($q) use ($search, $likeOp) {
                $q->where('title', $likeOp, "%{$search}%")
                    ->orWhere('manufacturer', $likeOp, "%{$search}%")
                    ->orWhere('oem_reference', $likeOp, "%{$search}%")
                    ->orWhere('city', $likeOp, "%{$search}%");
            });
        }
        if ($status = $request->string('status')->trim()->toString()) {
            $query->where('status', $status);
        }
        if ($vehicleCat = $request->string('vehicle_category')->trim()->toString()) {
            $query->where('vehicle_category', $vehicleCat);
        }
        if ($partType = $request->string('part_type')->trim()->toString()) {
            $query->where('part_type', $partType);
        }

        return response()->json($query->latest()->paginate(20));
    }

    public function updateSparePart(Request $request, SparePart $sparePart): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['sometimes', 'in:active,sold,draft'],
            'is_featured' => ['sometimes', 'boolean'],
        ]);

        $sparePart->update($validated);

        return response()->json(['spare_part' => $sparePart->fresh(['user:id,name,email,city,company_name'])]);
    }

    public function destroySparePart(SparePart $sparePart): JsonResponse
    {
        $sparePart->delete();

        return response()->json(['message' => 'Pièce détachée supprimée.']);
    }
}
