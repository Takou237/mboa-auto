<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Vehicle;
use App\Models\VehicleImage;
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
            $isSqlite = DB::connection()->getDriverName() === 'sqlite';
            if ($isSqlite) {
                $pdo = DB::connection()->getPdo();
                $pdo->sqliteCreateFunction(
                    'mboa_norm',
                    fn (?string $val): string => $val === null ? '' : mb_strtolower(Str::ascii($val)),
                    1,
                );
            }

            $tokens = preg_split('/\s+/', $search, -1, PREG_SPLIT_NO_EMPTY) ?: [$search];
            foreach ($tokens as $token) {
                $normToken = mb_strtolower(Str::ascii($token));
                $matchCol = function ($q, string $column) use ($isSqlite, $token, $normToken) {
                    if ($isSqlite) {
                        return $q->orWhereRaw("mboa_norm({$column}) like ?", ["%{$normToken}%"]);
                    }

                    return $q->orWhere($column, 'like', "%{$token}%");
                };

                $query->where(function ($q) use ($token, $normToken, $isSqlite, $matchCol) {
                    if ($isSqlite) {
                        $q->whereRaw('mboa_norm(title) like ?', ["%{$normToken}%"]);
                    } else {
                        $q->where('title', 'like', "%{$token}%");
                    }

                    $matchCol($q, 'description');
                    $matchCol($q, 'city');
                    $matchCol($q, 'neighborhood');
                    $matchCol($q, 'body_type');
                    $matchCol($q, 'fuel_type');
                    $matchCol($q, 'transmission');
                    $matchCol($q, 'color');
                    $matchCol($q, 'features');

                    $q->orWhereHas('brand', function ($b) use ($isSqlite, $token, $normToken) {
                        if ($isSqlite) {
                            $b->whereRaw('mboa_norm(name) like ?', ["%{$normToken}%"]);
                        } else {
                            $b->where('name', 'like', "%{$token}%");
                        }
                    })->orWhereHas('carModel', function ($m) use ($isSqlite, $token, $normToken) {
                        if ($isSqlite) {
                            $m->whereRaw('mboa_norm(name) like ?', ["%{$normToken}%"]);
                        } else {
                            $m->where('name', 'like', "%{$token}%");
                        }
                    });

                    if (ctype_digit($token) && strlen($token) === 4) {
                        $q->orWhere('year', (int) $token);
                    }
                });
            }
        }

        if ($request->filled('vehicle_type')) {
            $query->where('vehicle_type', $request->string('vehicle_type'));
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
            $feature = $request->string('feature')->trim()->toString();
            // Laravel casts JSON columns without JSON_UNESCAPED_UNICODE, so accented
            // characters (e.g. "Caméra de recul") are stored as \u00e9 in SQLite/MySQL.
            $escaped = trim((string) json_encode($feature), '"');
            $escapedForMysql = str_replace('\\', '\\\\', $escaped);
            $query->where(function ($q) use ($feature, $escaped, $escapedForMysql) {
                $q->where('features', 'like', "%{$feature}%")
                    ->orWhere('features', 'like', "%{$escaped}%")
                    ->orWhere('features', 'like', "%{$escapedForMysql}%")
                    ->orWhere('description', 'like', "%{$feature}%");
            });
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

            if (count($bodyTypes) === 1) {
                if ($expandMotoCategory) {
                    $query->where(function ($q) {
                        $q->where('body_type', 'moto')
                            ->orWhere('vehicle_type', 'moto');
                    });
                } else {
                    $query->where('body_type', $bodyTypes[0]);
                }
            } elseif (count($bodyTypes) > 1) {
                $query->where(function ($q) use ($bodyTypes, $expandMotoCategory) {
                    $q->whereIn('body_type', $bodyTypes);
                    if ($expandMotoCategory) {
                        $q->orWhere('vehicle_type', 'moto');
                    }
                });
            }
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
            'vehicle_type' => ['required', 'in:car,pickup,moto,utility,camper'],
            'title' => ['required', 'string', 'max:180'],
            'description' => ['nullable', 'string', 'max:4000'],
            'price_fcfa' => ['required', 'integer', 'min:100000'],
            'year' => ['required', 'integer', 'min:1980', 'max:2027'],
            'mileage_km' => ['required', 'integer', 'min:0', 'max:2000000'],
            'fuel_type' => ['required', 'in:essence,diesel,hybride,electrique,autre'],
            'transmission' => ['required', 'in:manuelle,automatique,semi_automatique'],
            'body_type' => ['required', 'in:berline,suv,pickup,citadine,utilitaire,coupe,break,cabriolet,monospace,chopper_cruiser,combination_sidecar,dirt_bike,enduro,lightweight_moto,moped,moto,naked_bike,other_moto,pocketbike,quad,racing,roadster,rally_cross,scooter,sport_touring,super_sport,streetfighter,super_moto,tourer,trike,alcoves,integrated,camper_van,mobile_home,partly_integrated,cabin,motorhome_other,motorhome_pickup,caravan,minibus,other_camper'],
            'power_hp' => ['nullable', 'integer', 'min:10', 'max:1500'],
            'color' => ['nullable', 'string', 'max:50'],
            'condition' => ['required', 'in:occasion_cameroun,import_europe,neuf'],
            'city' => ['required', 'string', 'max:80'],
            'neighborhood' => ['nullable', 'string', 'max:100'],
            'features' => ['nullable', 'array'],
            'images' => ['nullable', 'array', 'max:8'],
            'images.*' => ['image', 'max:5120'],
            'image_urls' => ['nullable', 'array', 'max:8'],
            'image_urls.*' => ['url'],
        ]);

        $vehicle = Vehicle::create([
            'user_id' => $request->user()->id,
            'brand_id' => $validated['brand_id'],
            'car_model_id' => $validated['car_model_id'],
            'vehicle_type' => $validated['vehicle_type'],
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'price_fcfa' => $validated['price_fcfa'],
            'price_rating' => 'good',
            'year' => $validated['year'],
            'mileage_km' => $validated['mileage_km'],
            'fuel_type' => $validated['fuel_type'],
            'transmission' => $validated['transmission'],
            'body_type' => $validated['body_type'],
            'power_hp' => $validated['power_hp'] ?? null,
            'color' => $validated['color'] ?? null,
            'condition' => $validated['condition'],
            'city' => $validated['city'],
            'neighborhood' => $validated['neighborhood'] ?? null,
            'features' => $validated['features'] ?? [],
            'status' => 'active',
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

        if ($sortOrder === 0) {
            VehicleImage::create([
                'vehicle_id' => $vehicle->id,
                'path' => 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1000&q=80',
                'is_primary' => true,
                'sort_order' => 0,
            ]);
        }

        $vehicle->load(['brand', 'carModel', 'images', 'user']);

        return response()->json(['vehicle' => $vehicle], 201);
    }

    public function update(Request $request, Vehicle $vehicle): JsonResponse
    {
        if ($vehicle->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $validated = $request->validate([
            'title' => ['sometimes', 'string', 'max:180'],
            'description' => ['nullable', 'string', 'max:4000'],
            'price_fcfa' => ['sometimes', 'integer', 'min:100000'],
            'status' => ['sometimes', 'in:active,sold,draft'],
            'city' => ['sometimes', 'string', 'max:80'],
            'neighborhood' => ['nullable', 'string', 'max:100'],
        ]);

        $vehicle->update($validated);

        return response()->json(['vehicle' => $vehicle->fresh(['brand', 'carModel', 'images'])]);
    }

    public function destroy(Request $request, Vehicle $vehicle): JsonResponse
    {
        if ($vehicle->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $vehicle->delete();

        return response()->json(['message' => 'Annonce supprimée.']);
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
