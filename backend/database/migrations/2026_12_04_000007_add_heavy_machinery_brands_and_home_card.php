<?php

use App\Models\Brand;
use App\Models\CarModel;
use App\Models\HomeCard;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        $heavyBrands = [
            'Caterpillar' => ['320D', '320GC', '330D', 'D6R', 'D8T', '950G', '966H', '140G', 'CS533E'],
            'Komatsu' => ['PC200-8', 'PC300', 'D65PX', 'D155A', 'WA380', 'WA470', 'GD555'],
            'JCB' => ['3CX', '4CX', 'JS220', '535-140'],
            'Volvo CE' => ['EC210B', 'EC300D', 'L120F', 'L150H', 'A30G'],
            'Liebherr' => ['R924', 'L550', 'LTM 1050', 'PR736'],
            'Hitachi' => ['ZX200', 'ZX330', 'ZW220'],
        ];

        foreach ($heavyBrands as $brandName => $models) {
            $brand = Brand::firstOrCreate(
                ['slug' => Str::slug($brandName)],
                ['name' => $brandName, 'is_popular' => false]
            );

            foreach ($models as $modelName) {
                CarModel::firstOrCreate(
                    ['brand_id' => $brand->id, 'slug' => Str::slug($modelName)],
                    ['name' => $modelName, 'vehicle_type' => 'heavy_machinery']
                );
            }
        }

        HomeCard::firstOrCreate(
            ['section' => 'selected_category', 'title_fr' => 'Engins lourds'],
            [
                'title_en' => 'Heavy machinery',
                'subtitle_fr' => 'Pelles, grues & chantier',
                'subtitle_en' => 'Excavators & cranes',
                'query_url' => '/recherche?vehicle_type=heavy_machinery',
                'image_url' => 'https://images.unsplash.com/photo-1581094288338-2314dddb7ece?auto=format&fit=crop&w=500&q=75',
                'tint_class' => 'bg-[#1D2B53]',
                'icon_name' => 'Truck',
                'sort_order' => 9,
                'is_active' => true,
            ]
        );
    }

    public function down(): void
    {
        HomeCard::where('section', 'selected_category')
            ->where('title_fr', 'Engins lourds')
            ->delete();
    }
};
