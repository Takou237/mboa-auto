<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ParkVehicle;
use App\Models\Vehicle;
use App\Models\VehicleImage;
use App\Services\SavedSearchMatcherService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class VehicleController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Vehicle::query()
            ->with(['brand:id,name,slug', 'carModel:id,name,slug', 'images', 'user:id,name,city,account_type,company_name,is_verified,phone,whatsapp_number'])
            ->where('status', 'active');

        if ($search = $request->string('q')->trim()->toString()) {
            $driver = DB::connection()->getDriverName();
            $isSqlite = $driver === 'sqlite';
            $likeOp = $driver === 'pgsql' ? 'ilike' : 'like';
            if ($isSqlite) {
                $pdo = DB::connection()->getPdo();
                $pdo->sqliteCreateFunction(
                    'mboa_norm',
                    fn (?string $val): string => $val === null ? '' : mb_strtolower(Str::ascii($val)),
                    1,
                );
            }

            $tokens = preg_split('/\s+/', $search, -1, PREG_SPLIT_NO_EMPTY) ?: [$search];
            $stopwords = ['a', 'au', 'aux', 'de', 'des', 'du', 'en', 'et', 'le', 'la', 'les', 'un', 'une', 'pour', 'sur'];
            foreach ($tokens as $token) {
                $normToken = mb_strtolower(Str::ascii($token));
                if (count($tokens) > 1 && in_array($normToken, $stopwords, true)) {
                    continue;
                }

                if (in_array($normToken, ['louer', 'location', 'rent', 'rental'], true)) {
                    $query->where(function ($q) use ($likeOp, $token) {
                        $q->where('listing_type', 'rent')
                            ->orWhere('title', $likeOp, "%{$token}%")
                            ->orWhere('description', $likeOp, "%{$token}%");
                    });

                    continue;
                }

                if (in_array($normToken, ['vendre', 'vente', 'acheter', 'achat', 'sale', 'buy'], true)) {
                    $query->where(function ($q) use ($likeOp, $token) {
                        $q->where('listing_type', 'sale')
                            ->orWhere('title', $likeOp, "%{$token}%")
                            ->orWhere('description', $likeOp, "%{$token}%");
                    });

                    continue;
                }

                if (in_array($normToken, ['engin', 'engins', 'lourd', 'lourds', 'chantier'], true)) {
                    $query->where(function ($q) use ($likeOp, $token) {
                        $q->where('vehicle_type', 'heavy_machinery')
                            ->orWhere('title', $likeOp, "%{$token}%")
                            ->orWhere('description', $likeOp, "%{$token}%");
                    });

                    continue;
                }

                $matchCol = function ($q, string $column) use ($isSqlite, $likeOp, $token, $normToken) {
                    if ($isSqlite) {
                        return $q->orWhereRaw("mboa_norm({$column}) like ?", ["%{$normToken}%"]);
                    }

                    return $q->orWhere($column, $likeOp, "%{$token}%");
                };

                $query->where(function ($q) use ($token, $normToken, $isSqlite, $likeOp, $matchCol) {
                    if ($isSqlite) {
                        $q->whereRaw('mboa_norm(title) like ?', ["%{$normToken}%"]);
                    } else {
                        $q->where('title', $likeOp, "%{$token}%");
                    }

                    $matchCol($q, 'description');
                    $matchCol($q, 'city');
                    $matchCol($q, 'neighborhood');
                    $matchCol($q, 'body_type');
                    $matchCol($q, 'fuel_type');
                    $matchCol($q, 'transmission');
                    $matchCol($q, 'color');
                    $matchCol($q, 'features');

                    $q->orWhereHas('brand', function ($b) use ($isSqlite, $likeOp, $token, $normToken) {
                        if ($isSqlite) {
                            $b->whereRaw('mboa_norm(name) like ?', ["%{$normToken}%"]);
                        } else {
                            $b->where('name', $likeOp, "%{$token}%");
                        }
                    })->orWhereHas('carModel', function ($m) use ($isSqlite, $likeOp, $token, $normToken) {
                        if ($isSqlite) {
                            $m->whereRaw('mboa_norm(name) like ?', ["%{$normToken}%"]);
                        } else {
                            $m->where('name', $likeOp, "%{$token}%");
                        }
                    });

                    if (ctype_digit($token) && strlen($token) === 4) {
                        $q->orWhere('year', (int) $token);
                    }
                });
            }
        }

        if ($request->filled('user_id')) {
            $query->where('user_id', (int) $request->input('user_id'));
        }
        if ($request->filled('vehicle_type')) {
            $query->where('vehicle_type', $request->string('vehicle_type'));
        }
        if ($request->filled('listing_type')) {
            $listingType = $request->string('listing_type')->toString();
            if ($listingType === 'sale') {
                $query->where(function ($q) {
                    $q->where('listing_type', 'sale')
                        ->orWhereNull('listing_type');
                });
            } else {
                $query->where('listing_type', $listingType);
            }
        }
        if ($request->filled('brand_id')) {
            $query->where('brand_id', (int) $request->input('brand_id'));
        }
        if ($request->filled('exclude_brand_id')) {
            $query->where('brand_id', '!=', (int) $request->input('exclude_brand_id'));
        }
        if ($request->filled('car_model_id')) {
            $modelIds = array_values(array_filter(array_map(
                'intval',
                explode(',', $request->string('car_model_id')->toString()),
            )));
            if (count($modelIds) === 1) {
                $query->where('car_model_id', $modelIds[0]);
            } elseif (count($modelIds) > 1) {
                $query->whereIn('car_model_id', $modelIds);
            }
        }
        if ($request->filled('exclude_car_model_id')) {
            $excludedModelIds = array_values(array_filter(array_map(
                'intval',
                explode(',', $request->string('exclude_car_model_id')->toString()),
            )));
            if (count($excludedModelIds) === 1) {
                $query->where('car_model_id', '!=', $excludedModelIds[0]);
            } elseif (count($excludedModelIds) > 1) {
                $query->whereNotIn('car_model_id', $excludedModelIds);
            }
        }
        if ($request->filled('variant')) {
            $variant = $request->string('variant')->trim()->toString();
            $query->where(function ($q) use ($variant) {
                $q->where('title', 'like', "%{$variant}%")
                    ->orWhere('description', 'like', "%{$variant}%");
            });
        }
        if ($request->filled('price_min')) {
            $query->where('price_fcfa', '>=', (int) $request->input('price_min'));
        }
        if ($request->filled('price_max')) {
            $query->where('price_fcfa', '<=', (int) $request->input('price_max'));
        }
        if ($request->filled('year_min')) {
            $query->where('year', '>=', (int) $request->input('year_min'));
        }
        if ($request->filled('year_max')) {
            $query->where('year', '<=', (int) $request->input('year_max'));
        }
        if ($request->filled('mileage_min')) {
            $query->where('mileage_km', '>=', (int) $request->input('mileage_min'));
        }
        if ($request->filled('mileage_max')) {
            $query->where('mileage_km', '<=', (int) $request->input('mileage_max'));
        }
        if ($request->filled('power_min')) {
            $query->where('power_hp', '>=', (int) $request->input('power_min'));
        }
        if ($request->filled('power_max')) {
            $query->where('power_hp', '<=', (int) $request->input('power_max'));
        }
        if ($request->filled('color')) {
            $color = $request->string('color')->trim()->toString();
            $query->where('color', 'like', "%{$color}%");
        }
        if ($request->boolean('ev')) {
            $query->whereIn('fuel_type', ['electrique', 'hybride']);
        }
        if ($request->filled('feature')) {
            $features = array_values(array_filter(array_map(
                'trim',
                explode(',', $request->string('feature')->toString()),
            )));
            // Laravel casts JSON columns without JSON_UNESCAPED_UNICODE, so accented
            // characters (e.g. "Caméra de recul") are stored as \u00e9 in SQLite/MySQL.
            foreach ($features as $feature) {
                $escaped = trim((string) json_encode($feature), '"');
                $escapedForMysql = str_replace('\\', '\\\\', $escaped);
                $query->where(function ($q) use ($feature, $escaped, $escapedForMysql) {
                    $q->where('features', 'like', "%{$feature}%")
                        ->orWhere('features', 'like', "%{$escaped}%")
                        ->orWhere('features', 'like', "%{$escapedForMysql}%")
                        ->orWhere('description', 'like', "%{$feature}%");
                });
            }
        }
        if ($request->boolean('verified')) {
            $query->whereHas('user', fn ($u) => $u->where('is_verified', true));
        }
        if ($request->filled('fuel_type')) {
            $query->where('fuel_type', $request->string('fuel_type'));
        }
        if ($request->filled('transmission')) {
            $query->where('transmission', $request->string('transmission'));
        }
        if ($request->filled('body_type')) {
            $bodyTypes = array_values(array_filter(array_map(
                'trim',
                explode(',', $request->string('body_type')->toString()),
            )));
            $expandMotoCategory = in_array('moto', $bodyTypes, true)
                && $request->string('vehicle_type')->toString() !== 'moto';
            $hasElectricMoto = in_array('moto_electrique', $bodyTypes, true);
            $standardBodyTypes = array_values(array_diff($bodyTypes, ['moto_electrique']));

            $query->where(function ($q) use ($standardBodyTypes, $expandMotoCategory, $hasElectricMoto) {
                if (count($standardBodyTypes) === 1) {
                    $q->where('body_type', $standardBodyTypes[0]);
                } elseif (count($standardBodyTypes) > 1) {
                    $q->whereIn('body_type', $standardBodyTypes);
                }

                if ($expandMotoCategory) {
                    $q->orWhere('vehicle_type', 'moto');
                }

                if ($hasElectricMoto) {
                    $q->orWhere(function ($eq) {
                        $eq->where('vehicle_type', 'moto')
                            ->where('fuel_type', 'electrique');
                    });
                }
            });
        }
        if ($request->filled('condition')) {
            $query->where('condition', $request->string('condition'));
        }
        if ($request->filled('city')) {
            $query->where('city', $request->string('city'));
        }
        if ($request->filled('account_type')) {
            $accountType = $request->string('account_type');
            $query->whereHas('user', fn ($u) => $u->where('account_type', $accountType));
        }
        if ($request->boolean('featured')) {
            $query->where('is_featured', true);
        }

        match ($request->string('sort')->toString()) {
            'price_asc' => $query->orderBy('price_fcfa', 'asc'),
            'price_desc' => $query->orderBy('price_fcfa', 'desc'),
            'year_desc' => $query->orderBy('year', 'desc'),
            'mileage_asc' => $query->orderBy('mileage_km', 'asc'),
            default => $query->orderByDesc('is_featured')->orderByDesc('created_at'),
        };

        $perPage = min(max((int) $request->input('per_page', 12), 1), 40);

        return response()->json($query->paginate($perPage));
    }

    public function show(Vehicle $vehicle): JsonResponse
    {
        $vehicle->increment('views_count');
        $vehicle->load([
            'brand:id,name,slug',
            'carModel:id,name,slug',
            'images',
            'user:id,name,city,account_type,company_name,is_verified,phone,whatsapp_number,created_at',
        ]);

        $similar = Vehicle::query()
            ->with(['brand:id,name,slug', 'carModel:id,name,slug', 'images', 'user:id,name,city,account_type,company_name,is_verified'])
            ->where('status', 'active')
            ->where('id', '!=', $vehicle->id)
            ->where(function ($q) use ($vehicle) {
                $q->where('brand_id', $vehicle->brand_id)
                    ->orWhere('body_type', $vehicle->body_type);
            })
            ->limit(4)
            ->get();

        return response()->json([
            'vehicle' => $vehicle,
            'similar' => $similar,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'brand_id' => ['required', 'exists:brands,id'],
            'car_model_id' => ['required', 'exists:car_models,id'],
            'vehicle_type' => ['required', 'in:car,pickup,moto,utility,camper,heavy_machinery'],
            'listing_type' => ['nullable', 'in:sale,rent'],
            'title' => ['required', 'string', 'max:180'],
            'description' => ['nullable', 'string', 'max:4000'],
            'youtube_url' => ['nullable', 'string', 'max:255'],
            'price_fcfa' => ['required', 'integer', 'min:0'],
            'rent_period' => ['nullable', 'in:day,week,month'],
            'price_type' => ['nullable', 'in:fixe,negociable'],
            'seller_type' => ['nullable', 'in:particulier,commercial'],
            'status' => ['nullable', 'in:active,draft,sold'],
            'year' => ['required', 'integer', 'min:1900', 'max:2027'],
            'first_registration_month' => ['nullable', 'integer', 'min:1', 'max:12'],
            'mileage_km' => ['required', 'integer', 'min:0', 'max:2000000'],
            'fuel_type' => ['required', 'in:essence,diesel,hybride,electrique,autre'],
            'transmission' => ['required', 'in:manuelle,automatique,semi_automatique'],
            'body_type' => ['required', 'in:berline,suv,pickup,citadine,utilitaire,coupe,break,cabriolet,monospace,chopper_cruiser,combination_sidecar,dirt_bike,enduro,lightweight_moto,moped,moto,naked_bike,other_moto,pocketbike,quad,racing,roadster,rally_cross,scooter,sport_touring,super_sport,streetfighter,super_moto,tourer,trike,alcoves,integrated,camper_van,mobile_home,partly_integrated,cabin,motorhome_other,motorhome_pickup,caravan,minibus,other_camper,pelle,bulldozer,chargeuse,grue,compacteur,niveleuse,chariot_elevateur,trancheuse,foreuse,engin_autre'],
            'doors' => ['nullable', 'string', 'max:10'],
            'seats' => ['nullable', 'integer', 'min:1', 'max:20'],
            'power_hp' => ['nullable', 'integer', 'min:1', 'max:1500'],
            'color' => ['nullable', 'string', 'max:50'],
            'condition' => ['required', 'in:occasion_cameroun,import_europe,neuf'],
            'city' => ['required', 'string', 'max:80'],
            'neighborhood' => ['nullable', 'string', 'max:100'],
            'features' => ['nullable'],
            'vehicle_details_json' => ['nullable'],
            'equipment_details_json' => ['nullable'],
            'contact_details_json' => ['nullable'],
            'completed_steps_json' => ['nullable'],
            'images' => ['nullable', 'array', 'max:15'],
            'images.*' => ['file', 'mimes:jpg,jpeg,png,webp,gif,mp4,mov,webm,m4v', 'max:51200'],
            'image_urls' => ['nullable', 'array', 'max:15'],
            'image_urls.*' => ['url'],
            'park_vehicle_id' => ['nullable', 'exists:park_vehicles,id'],
        ], $this->mediaValidationMessages());

        $status = $validated['status'] ?? 'active';
        $listingType = $validated['listing_type'] ?? 'sale';
        $minPrice = $listingType === 'rent' ? 1000 : 100000;
        if ($status === 'active' && $validated['price_fcfa'] < $minPrice) {
            return response()->json([
                'message' => $listingType === 'rent'
                    ? 'Le tarif de location doit être d’au moins 1 000 FCFA pour publier l’annonce.'
                    : 'Le prix doit être d’au moins 100 000 FCFA pour publier l’annonce.',
            ], 422);
        }

        $decodeJsonField = function ($value): array {
            if (is_array($value)) {
                return $value;
            }
            if (is_string($value) && $value !== '') {
                $decoded = json_decode($value, true);
                return is_array($decoded) ? $decoded : [];
            }
            return [];
        };

        $parkVehicleId = null;
        $hasVerifiedHistory = false;
        if (! empty($validated['park_vehicle_id'])) {
            $pv = ParkVehicle::where('id', $validated['park_vehicle_id'])
                ->where('user_id', $request->user()->id)
                ->first();
            if ($pv) {
                $parkVehicleId = $pv->id;
                $hasVerifiedHistory = true;
            }
        }

        $vehicle = Vehicle::create([
            'user_id' => $request->user()->id,
            'park_vehicle_id' => $parkVehicleId,
            'has_verified_history' => $hasVerifiedHistory,
            'brand_id' => $validated['brand_id'],
            'car_model_id' => $validated['car_model_id'],
            'vehicle_type' => $validated['vehicle_type'],
            'listing_type' => $listingType,
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'youtube_url' => $validated['youtube_url'] ?? null,
            'price_fcfa' => $validated['price_fcfa'],
            'rent_period' => $listingType === 'rent' ? ($validated['rent_period'] ?? 'day') : null,
            'price_type' => $validated['price_type'] ?? 'fixe',
            'seller_type' => $validated['seller_type'] ?? 'particulier',
            'price_rating' => 'good',
            'year' => $validated['year'],
            'first_registration_month' => $validated['first_registration_month'] ?? null,
            'mileage_km' => $validated['mileage_km'],
            'fuel_type' => $validated['fuel_type'],
            'transmission' => $validated['transmission'],
            'body_type' => $validated['body_type'],
            'doors' => $validated['doors'] ?? null,
            'seats' => $validated['seats'] ?? null,
            'power_hp' => $validated['power_hp'] ?? null,
            'color' => $validated['color'] ?? null,
            'condition' => $validated['condition'],
            'city' => $validated['city'],
            'neighborhood' => $validated['neighborhood'] ?? null,
            'features' => $decodeJsonField($request->input('features')),
            'vehicle_details_json' => $decodeJsonField($request->input('vehicle_details_json')),
            'equipment_details_json' => $decodeJsonField($request->input('equipment_details_json')),
            'contact_details_json' => $decodeJsonField($request->input('contact_details_json')),
            'completed_steps_json' => $decodeJsonField($request->input('completed_steps_json')),
            'status' => $status,
        ]);

        $sortOrder = 0;
        if ($request->hasFile('images')) {
            foreach ($request->file('images') as $file) {
                $path = $file->store('vehicles', 'public');
                VehicleImage::create([
                    'vehicle_id' => $vehicle->id,
                    'path' => Storage::url($path),
                    'is_primary' => $sortOrder === 0,
                    'sort_order' => $sortOrder++,
                ]);
            }
        }

        if (! empty($validated['image_urls'])) {
            foreach ($validated['image_urls'] as $url) {
                VehicleImage::create([
                    'vehicle_id' => $vehicle->id,
                    'path' => $url,
                    'is_primary' => $sortOrder === 0,
                    'sort_order' => $sortOrder++,
                ]);
            }
        }

        $vehicle->load(['brand', 'carModel', 'images', 'user']);

        if ($vehicle->status === 'active') {
            SavedSearchMatcherService::notifyMatchingSearches($vehicle);
        }

        return response()->json(['vehicle' => $vehicle], 201);
    }

    public function update(Request $request, Vehicle $vehicle): JsonResponse
    {
        if ($vehicle->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $validated = $request->validate([
            'title' => ['sometimes', 'string', 'max:180'],
            'listing_type' => ['sometimes', 'in:sale,rent'],
            'description' => ['nullable', 'string', 'max:4000'],
            'youtube_url' => ['nullable', 'string', 'max:255'],
            'price_fcfa' => ['sometimes', 'integer', 'min:0'],
            'rent_period' => ['nullable', 'in:day,week,month'],
            'price_type' => ['sometimes', 'in:fixe,negociable'],
            'seller_type' => ['sometimes', 'in:particulier,commercial'],
            'status' => ['sometimes', 'in:active,sold,draft'],
            'year' => ['sometimes', 'integer', 'min:1900', 'max:2027'],
            'first_registration_month' => ['nullable', 'integer', 'min:1', 'max:12'],
            'mileage_km' => ['sometimes', 'integer', 'min:0', 'max:2000000'],
            'fuel_type' => ['sometimes', 'in:essence,diesel,hybride,electrique,autre'],
            'transmission' => ['sometimes', 'in:manuelle,automatique,semi_automatique'],
            'body_type' => ['sometimes', 'in:berline,suv,pickup,citadine,utilitaire,coupe,break,cabriolet,monospace,chopper_cruiser,combination_sidecar,dirt_bike,enduro,lightweight_moto,moped,moto,naked_bike,other_moto,pocketbike,quad,racing,roadster,rally_cross,scooter,sport_touring,super_sport,streetfighter,super_moto,tourer,trike,alcoves,integrated,camper_van,mobile_home,partly_integrated,cabin,motorhome_other,motorhome_pickup,caravan,minibus,other_camper,pelle,bulldozer,chargeuse,grue,compacteur,niveleuse,chariot_elevateur,trancheuse,foreuse,engin_autre'],
            'doors' => ['nullable', 'string', 'max:10'],
            'seats' => ['nullable', 'integer', 'min:1', 'max:20'],
            'power_hp' => ['nullable', 'integer', 'min:1', 'max:1500'],
            'color' => ['nullable', 'string', 'max:50'],
            'condition' => ['sometimes', 'in:occasion_cameroun,import_europe,neuf'],
            'city' => ['sometimes', 'string', 'max:80'],
            'neighborhood' => ['nullable', 'string', 'max:100'],
            'features' => ['nullable'],
            'vehicle_details_json' => ['nullable'],
            'equipment_details_json' => ['nullable'],
            'contact_details_json' => ['nullable'],
            'completed_steps_json' => ['nullable'],
            'images' => ['nullable', 'array', 'max:15'],
            'images.*' => ['file', 'mimes:jpg,jpeg,png,webp,gif,mp4,mov,webm,m4v', 'max:51200'],
            'remove_image_ids' => ['nullable'],
        ], $this->mediaValidationMessages());

        $nextStatus = $validated['status'] ?? $vehicle->status;
        $nextListingType = $validated['listing_type'] ?? $vehicle->listing_type ?? 'sale';
        $nextPrice = $validated['price_fcfa'] ?? $vehicle->price_fcfa;
        $minPrice = $nextListingType === 'rent' ? 1000 : 100000;
        if ($nextStatus === 'active' && $nextPrice < $minPrice) {
            return response()->json([
                'message' => $nextListingType === 'rent'
                    ? 'Le tarif de location doit être d’au moins 1 000 FCFA pour publier l’annonce.'
                    : 'Le prix doit être d’au moins 100 000 FCFA pour publier l’annonce.',
            ], 422);
        }

        $decodeJsonField = function ($value): array {
            if (is_array($value)) {
                return $value;
            }
            if (is_string($value) && $value !== '') {
                $decoded = json_decode($value, true);
                return is_array($decoded) ? $decoded : [];
            }
            return [];
        };

        $updateData = collect($validated)->except(['images', 'remove_image_ids', 'features', 'vehicle_details_json', 'equipment_details_json', 'contact_details_json', 'completed_steps_json'])->toArray();
        foreach (['features', 'vehicle_details_json', 'equipment_details_json', 'contact_details_json', 'completed_steps_json'] as $jsonCol) {
            if ($request->has($jsonCol)) {
                $updateData[$jsonCol] = $decodeJsonField($request->input($jsonCol));
            }
        }

        $vehicle->update($updateData);

        if ($request->has('remove_image_ids')) {
            $removeIds = $decodeJsonField($request->input('remove_image_ids'));
            if (! empty($removeIds)) {
                $vehicle->images()->whereIn('id', $removeIds)->delete();
            }
        }

        if ($request->hasFile('images')) {
            $maxSort = (int) ($vehicle->images()->max('sort_order') ?? -1);
            $hasImages = $vehicle->images()->count() > 0;
            foreach ($request->file('images') as $file) {
                $path = $file->store('vehicles', 'public');
                $maxSort++;
                VehicleImage::create([
                    'vehicle_id' => $vehicle->id,
                    'path' => Storage::url($path),
                    'is_primary' => ! $hasImages,
                    'sort_order' => $maxSort,
                ]);
                $hasImages = true;
            }
        }

        $freshVehicle = $vehicle->fresh(['brand', 'carModel', 'images']);
        if ($freshVehicle && $freshVehicle->status === 'active') {
            SavedSearchMatcherService::notifyMatchingSearches($freshVehicle);
        }

        return response()->json(['vehicle' => $freshVehicle]);
    }

    public function destroy(Request $request, Vehicle $vehicle): JsonResponse
    {
        if ($vehicle->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $vehicle->delete();

        return response()->json(['message' => 'Annonce supprimée.']);
    }

    /**
     * Clear, localized validation messages for media uploads (including PHP ini size limits).
     */
    private function mediaValidationMessages(): array
    {
        $maxUpload = ini_get('upload_max_filesize') ?: '12M';

        return [
            'images.max' => 'Vous ne pouvez pas ajouter plus de 15 médias.',
            'images.*.uploaded' => "Échec du téléversement du fichier (taille maximale autorisée par le serveur : {$maxUpload}).",
            'images.*.mimes' => 'Format de fichier non supporté. Formats acceptés : JPG, PNG, WebP, GIF, MP4, MOV, WebM.',
            'images.*.max' => 'Le fichier est trop volumineux (maximum 50 Mo).',
        ];
    }

    public function myVehicles(Request $request): JsonResponse
    {
        $vehicles = Vehicle::query()
            ->with(['brand:id,name,slug', 'carModel:id,name,slug', 'images'])
            ->where('user_id', $request->user()->id)
            ->orderByDesc('created_at')
            ->get();

        return response()->json(['vehicles' => $vehicles]);
    }
}
