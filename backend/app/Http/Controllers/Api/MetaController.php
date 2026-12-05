<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Brand;
use App\Models\Vehicle;
use Illuminate\Http\JsonResponse;

class MetaController extends Controller
{
    public function filters(): JsonResponse
    {
        $brands = Brand::with(['carModels' => fn ($q) => $q->orderBy('name')])
            ->withCount(['vehicles' => fn ($q) => $q->where('status', 'active')])
            ->orderByDesc('is_popular')
            ->orderBy('name')
            ->get();

        $cityCounts = Vehicle::where('status', 'active')
            ->selectRaw('city, COUNT(*) as total')
            ->groupBy('city')
            ->pluck('total', 'city');

        $bodyTypeCounts = Vehicle::where('status', 'active')
            ->selectRaw('body_type, COUNT(*) as total')
            ->groupBy('body_type')
            ->pluck('total', 'body_type');

        // Motorcycles use specific body_type subtypes (enduro, scooter, etc.) with vehicle_type = 'moto'.
        $motoCount = Vehicle::where('status', 'active')
            ->where(function ($q) {
                $q->where('vehicle_type', 'moto')
                    ->orWhere('body_type', 'moto');
            })
            ->count();

        $motoElectriqueCount = Vehicle::where('status', 'active')
            ->where('vehicle_type', 'moto')
            ->where('fuel_type', 'electrique')
            ->count();

        $cities = [
            'Douala',
            'Yaoundé',
            'Bafoussam',
            'Garoua',
            'Bamenda',
            'Limbé',
            'Kribi',
            'Ngaoundéré',
            'Maroua',
            'Bertoua',
            'Édéa',
            'Buea',
            'Dschang',
            'Ebolowa',
            'Nkongsamba',
            'Mbouda',
            'Foumban',
            'Kumba',
            'Tiko',
            'Loum',
            'Sangmélima',
            'Mbalmayo',
            'Meiganga',
            'Yagoua',
            'Kousséri',
            'Guider',
            'Mokolo',
            'Bafia',
            'Obala',
            'Bangangté',
            'Bandjoun',
            'Kumbo',
            'Batouri',
            'Yokadouma',
            'Mbanga',
            'Manjo',
            'Melong',
            'Akonolinga',
            'Nanga-Eboko',
            'Abong-Mbang',
            'Garoua-Boulaï',
            'Tibati',
            'Banyo',
            'Kaélé',
            'Mora',
            'Wum',
            'Ndop',
            'Mamfe',
            'Mutengene',
            'Ambam',
        ];

        $totalActive = Vehicle::where('status', 'active')->count();

        return response()->json([
            'total_active' => $totalActive,
            'brands' => $brands,
            'cities' => collect($cities)->map(fn ($city) => [
                'name' => $city,
                'count' => (int) ($cityCounts[$city] ?? 0),
            ]),
            'fuel_types' => [
                ['value' => 'essence', 'label_fr' => 'Essence', 'label_en' => 'Petrol'],
                ['value' => 'diesel', 'label_fr' => 'Diesel', 'label_en' => 'Diesel'],
                ['value' => 'hybride', 'label_fr' => 'Hybride', 'label_en' => 'Hybrid'],
                ['value' => 'electrique', 'label_fr' => 'Électrique', 'label_en' => 'Electric'],
                ['value' => 'autre', 'label_fr' => 'Autre carburant', 'label_en' => 'Other fuel type'],
            ],
            'transmissions' => [
                ['value' => 'automatique', 'label_fr' => 'Automatique', 'label_en' => 'Automatic'],
                ['value' => 'manuelle', 'label_fr' => 'Manuelle', 'label_en' => 'Manual gearbox'],
                ['value' => 'semi_automatique', 'label_fr' => 'Semi-automatique', 'label_en' => 'Semi-automatic'],
            ],
            'body_types' => collect([
                ['value' => 'suv', 'label_fr' => 'SUV / 4x4', 'label_en' => 'SUV / 4x4'],
                ['value' => 'berline', 'label_fr' => 'Berline', 'label_en' => 'Sedan'],
                ['value' => 'pickup', 'label_fr' => 'Pick-up', 'label_en' => 'Pick-up'],
                ['value' => 'citadine', 'label_fr' => 'Citadine', 'label_en' => 'City car'],
                ['value' => 'utilitaire', 'label_fr' => 'Utilitaire', 'label_en' => 'Utility'],
                ['value' => 'coupe', 'label_fr' => 'Coupé / Sport', 'label_en' => 'Coupe / Sport'],
                ['value' => 'moto', 'label_fr' => 'Moto', 'label_en' => 'Motorbike'],
                ['value' => 'moto_electrique', 'label_fr' => 'Moto électrique', 'label_en' => 'Electric motorbike'],
            ])->map(fn ($bt) => [
                ...$bt,
                'count' => match ($bt['value']) {
                    'moto' => $motoCount,
                    'moto_electrique' => $motoElectriqueCount,
                    default => (int) ($bodyTypeCounts[$bt['value']] ?? 0),
                },
            ]),
            'heavy_machinery_body_types' => collect([
                ['value' => 'pelle', 'label_fr' => 'Pelle mécanique / Excavateur', 'label_en' => 'Excavator'],
                ['value' => 'bulldozer', 'label_fr' => 'Bulldozer', 'label_en' => 'Bulldozer'],
                ['value' => 'chargeuse', 'label_fr' => 'Chargeuse sur pneus', 'label_en' => 'Wheel loader'],
                ['value' => 'grue', 'label_fr' => 'Grue mobile / Télescopique', 'label_en' => 'Mobile crane'],
                ['value' => 'compacteur', 'label_fr' => 'Compacteur / Rouleau', 'label_en' => 'Compactor / Roller'],
                ['value' => 'niveleuse', 'label_fr' => 'Niveleuse (Grader)', 'label_en' => 'Motor grader'],
                ['value' => 'chariot_elevateur', 'label_fr' => 'Chariot élévateur', 'label_en' => 'Forklift'],
                ['value' => 'trancheuse', 'label_fr' => 'Trancheuse', 'label_en' => 'Trencher'],
                ['value' => 'foreuse', 'label_fr' => 'Foreuse', 'label_en' => 'Drilling rig'],
                ['value' => 'engin_autre', 'label_fr' => 'Autre engin lourd', 'label_en' => 'Other heavy machinery'],
            ])->map(fn ($bt) => [
                ...$bt,
                'count' => (int) ($bodyTypeCounts[$bt['value']] ?? 0),
            ]),
            'moto_body_types' => collect([
                ['value' => 'moto_electrique', 'label_fr' => 'Moto électrique', 'label_en' => 'Electric motorbike'],
                ['value' => 'chopper_cruiser', 'label_fr' => 'Chopper / Cruiser', 'label_en' => 'Chopper/Cruiser'],
                ['value' => 'combination_sidecar', 'label_fr' => 'Side-car / Attelage', 'label_en' => 'Combination/Sidecar'],
                ['value' => 'dirt_bike', 'label_fr' => 'Dirt Bike', 'label_en' => 'Dirt Bike'],
                ['value' => 'enduro', 'label_fr' => 'Enduro / Trail', 'label_en' => 'Enduro/Touring Enduro'],
                ['value' => 'lightweight_moto', 'label_fr' => 'Moto légère (125cc)', 'label_en' => 'Lightweight Motorcycle/Motorbike'],
                ['value' => 'moped', 'label_fr' => 'Cyclomoteur / Mobylette', 'label_en' => 'Motor-assisted Bicycle/Small Moped'],
                ['value' => 'moto', 'label_fr' => 'Moto classique', 'label_en' => 'Motorcycle'],
                ['value' => 'naked_bike', 'label_fr' => 'Naked Bike', 'label_en' => 'Naked Bike'],
                ['value' => 'other_moto', 'label_fr' => 'Autre type', 'label_en' => 'Other vehicle type'],
                ['value' => 'pocketbike', 'label_fr' => 'Pocketbike', 'label_en' => 'Pocketbike'],
                ['value' => 'quad', 'label_fr' => 'Quad', 'label_en' => 'Quad'],
                ['value' => 'racing', 'label_fr' => 'Compétition / Racing', 'label_en' => 'Racing'],
                ['value' => 'roadster', 'label_fr' => 'Roadster', 'label_en' => 'Roadster'],
                ['value' => 'rally_cross', 'label_fr' => 'Rallye / Cross', 'label_en' => 'Rally/Cross'],
                ['value' => 'scooter', 'label_fr' => 'Scooter', 'label_en' => 'Scooter'],
                ['value' => 'sport_touring', 'label_fr' => 'Sport-GT', 'label_en' => 'Sport Touring Motorcycles'],
                ['value' => 'super_sport', 'label_fr' => 'Sportive / Supersport', 'label_en' => 'Sports/Super Sports Bike'],
                ['value' => 'streetfighter', 'label_fr' => 'Streetfighter', 'label_en' => 'Streetfighter'],
                ['value' => 'super_moto', 'label_fr' => 'Supermotard', 'label_en' => 'Super Moto'],
                ['value' => 'tourer', 'label_fr' => 'Routière / Tourer', 'label_en' => 'Tourer'],
                ['value' => 'trike', 'label_fr' => 'Trike', 'label_en' => 'Trike'],
            ])->map(fn ($bt) => [
                ...$bt,
                'count' => $bt['value'] === 'moto_electrique'
                    ? $motoElectriqueCount
                    : (int) ($bodyTypeCounts[$bt['value']] ?? 0),
            ]),
            'camper_body_types' => collect([
                ['value' => 'alcoves', 'label_fr' => 'Capucine', 'label_en' => 'Alcoves'],
                ['value' => 'integrated', 'label_fr' => 'Intégral', 'label_en' => 'Integrated'],
                ['value' => 'camper_van', 'label_fr' => 'Fourgon aménagé / Van', 'label_en' => 'Van'],
                ['value' => 'mobile_home', 'label_fr' => 'Camping-car / Mobil-home', 'label_en' => 'Mobile Home'],
                ['value' => 'partly_integrated', 'label_fr' => 'Profilé', 'label_en' => 'Partly Integrated'],
                ['value' => 'cabin', 'label_fr' => 'Cellule / Cabine', 'label_en' => 'Cabin'],
                ['value' => 'motorhome_other', 'label_fr' => 'Camping-car, autre', 'label_en' => 'Motor Homes, Other'],
                ['value' => 'motorhome_pickup', 'label_fr' => 'Camping-car / Pick-up', 'label_en' => 'Motor Homes/Pickup'],
                ['value' => 'caravan', 'label_fr' => 'Caravane', 'label_en' => 'Caravan'],
                ['value' => 'minibus', 'label_fr' => 'Minibus / Transport', 'label_en' => 'Minibus'],
                ['value' => 'other_camper', 'label_fr' => 'Autre type', 'label_en' => 'Other vehicle type'],
            ])->map(fn ($bt) => [
                ...$bt,
                'count' => $bt['value'] === 'moto_electrique'
                    ? $motoElectriqueCount
                    : (int) ($bodyTypeCounts[$bt['value']] ?? 0),
            ]),
            'conditions' => [
                ['value' => 'occasion_cameroun', 'label_fr' => 'Occasion Cameroun', 'label_en' => 'Used in Cameroon'],
                ['value' => 'import_europe', 'label_fr' => 'Arrivage / Import Europe', 'label_en' => 'Europe Import'],
                ['value' => 'neuf', 'label_fr' => 'Neuf (0 km)', 'label_en' => 'New (0 km)'],
            ],
        ]);
    }
}
