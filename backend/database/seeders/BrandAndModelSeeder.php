<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\CarModel;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class BrandAndModelSeeder extends Seeder
{
    public function run(): void
    {
        $catalog = [
            ['name' => 'Toyota', 'popular' => true, 'models' => ['Corolla', 'RAV4', 'Hilux', 'Land Cruiser Prado', 'Yaris', 'Camry', 'Avensis']],
            ['name' => 'Mercedes-Benz', 'popular' => true, 'models' => ['Classe C', 'Classe E', 'ML 350', 'GLE', 'GLK', 'Sprinter']],
            ['name' => 'Hyundai', 'popular' => true, 'models' => ['Tucson', 'Santa Fe', 'Elantra', 'i10', 'Kona']],
            ['name' => 'Kia', 'popular' => true, 'models' => ['Sportage', 'Sorento', 'Picanto', 'Rio']],
            ['name' => 'Peugeot', 'popular' => true, 'models' => ['3008', '208', '308', '508', 'Partner']],
            ['name' => 'Volkswagen', 'popular' => true, 'models' => ['Golf', 'Tiguan', 'Touareg', 'Passat', 'Polo']],
            ['name' => 'BMW', 'popular' => true, 'models' => ['X5', 'X3', 'Série 3', 'Série 5']],
            ['name' => 'Suzuki', 'popular' => true, 'models' => ['Swift', 'Vitara', 'Jimny', 'Alto']],
            ['name' => 'Mitsubishi', 'popular' => false, 'models' => ['L200', 'Pajero', 'Outlander']],
            ['name' => 'Nissan', 'popular' => false, 'models' => ['Qashqai', 'Navara', 'Patrol', 'X-Trail']],
            ['name' => 'Ford', 'popular' => false, 'models' => ['Ranger', 'Escape', 'Focus', 'Transit']],
            ['name' => 'Renault', 'popular' => false, 'models' => ['Duster', 'Clio', 'Kangoo', 'Megane']],
            ['name' => 'Yamaha', 'popular' => false, 'models' => ['MT-07', 'XTZ 125', 'NMAX 155']],
            ['name' => 'Honda', 'popular' => false, 'models' => ['CR-V', 'Civic', 'Africa Twin', 'CB500X']],
        ];

        foreach ($catalog as $item) {
            $brand = Brand::updateOrCreate(
                ['slug' => Str::slug($item['name'])],
                [
                    'name' => $item['name'],
                    'is_popular' => $item['popular'],
                ]
            );

            foreach ($item['models'] as $modelName) {
                CarModel::updateOrCreate(
                    [
                        'brand_id' => $brand->id,
                        'slug' => Str::slug($modelName),
                    ],
                    ['name' => $modelName]
                );
            }
        }
    }
}
