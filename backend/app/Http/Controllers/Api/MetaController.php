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
            ],
            'transmissions' => [
                ['value' => 'automatique', 'label_fr' => 'Automatique', 'label_en' => 'Automatic'],
                ['value' => 'manuelle', 'label_fr' => 'Manuelle', 'label_en' => 'Manual'],
            ],
            'body_types' => [
                ['value' => 'suv', 'label_fr' => 'SUV / 4x4', 'label_en' => 'SUV / 4x4'],
                ['value' => 'berline', 'label_fr' => 'Berline', 'label_en' => 'Sedan'],
                ['value' => 'pickup', 'label_fr' => 'Pick-up', 'label_en' => 'Pick-up'],
                ['value' => 'citadine', 'label_fr' => 'Citadine', 'label_en' => 'City car'],
                ['value' => 'utilitaire', 'label_fr' => 'Utilitaire', 'label_en' => 'Utility'],
                ['value' => 'coupe', 'label_fr' => 'Coupé / Sport', 'label_en' => 'Coupe / Sport'],
                ['value' => 'moto', 'label_fr' => 'Moto', 'label_en' => 'Motorbike'],
            ],
            'conditions' => [
                ['value' => 'occasion_cameroun', 'label_fr' => 'Occasion Cameroun', 'label_en' => 'Used in Cameroon'],
                ['value' => 'import_europe', 'label_fr' => 'Arrivage / Import Europe', 'label_en' => 'Europe Import'],
                ['value' => 'neuf', 'label_fr' => 'Neuf (0 km)', 'label_en' => 'New (0 km)'],
            ],
        ]);
    }
}
