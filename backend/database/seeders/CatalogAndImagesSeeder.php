<?php

namespace Database\Seeders;

use App\Models\AdviceArticle;
use App\Models\Brand;
use App\Models\CarModel;
use App\Models\SparePart;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleImage;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class CatalogAndImagesSeeder extends Seeder
{
    public function run(): void
    {
        $owner = User::first();
        if (! $owner) {
            return;
        }

        // 1. Ensure complete Heavy Machinery & Moto brands/models exist
        $extraCatalog = [
            'Caterpillar' => ['type' => 'heavy_machinery', 'popular' => true, 'models' => ['320D', '320GC', '330D', 'D6R', 'D8T', '950G', '966H', '140G', 'CS533E']],
            'Komatsu' => ['type' => 'heavy_machinery', 'popular' => true, 'models' => ['PC200-8', 'PC300', 'D65PX', 'D155A', 'WA380', 'WA470', 'GD555']],
            'JCB' => ['type' => 'heavy_machinery', 'popular' => true, 'models' => ['3CX', '4CX', 'JS220', '535-140']],
            'Volvo CE' => ['type' => 'heavy_machinery', 'popular' => true, 'models' => ['EC210B', 'EC300D', 'L120F', 'L150H', 'A30G']],
            'Liebherr' => ['type' => 'heavy_machinery', 'popular' => false, 'models' => ['R924', 'L550', 'LTM 1050', 'PR736']],
            'Hitachi' => ['type' => 'heavy_machinery', 'popular' => false, 'models' => ['ZX200', 'ZX330', 'ZW220']],
            'Manitou' => ['type' => 'heavy_machinery', 'popular' => false, 'models' => ['MT 1440', 'MT 1840', 'MLT 737']],
            'Case' => ['type' => 'heavy_machinery', 'popular' => false, 'models' => ['580ST', 'CX210D', '821G']],
            'Haojue' => ['type' => 'moto', 'popular' => true, 'models' => ['HJ125-8', 'Express 125', 'KA150']],
            'Bajaj' => ['type' => 'moto', 'popular' => true, 'models' => ['Boxer BM150', 'Pulsar 150', 'Pulsar NS200']],
            'TVS' => ['type' => 'moto', 'popular' => false, 'models' => ['HLX 125', 'Apache RTR 160']],
        ];

        foreach ($extraCatalog as $brandName => $cfg) {
            $brand = Brand::firstOrCreate(
                ['slug' => Str::slug($brandName)],
                ['name' => $brandName, 'is_popular' => $cfg['popular']]
            );
            foreach ($cfg['models'] as $modelName) {
                CarModel::firstOrCreate(
                    ['brand_id' => $brand->id, 'slug' => Str::slug($modelName)],
                    ['name' => $modelName, 'vehicle_type' => $cfg['type']]
                );
            }
        }

        // 2. Seed at least 5 Heavy Machinery listings with real images
        $heavyImages = [
            'https://images.unsplash.com/photo-1581094288338-2314dddb7ece?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1579412690850-bd41cd0af397?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1590496793929-36417d3117de?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1519003722824-194d4455a60c?auto=format&fit=crop&w=900&q=80',
        ];

        $heavyListings = [
            [
                'brand' => 'Caterpillar',
                'model' => '320D',
                'title' => 'Pelle hydraulique Caterpillar 320D — Prête chantier',
                'body_type' => 'pelleteuse',
                'listing_type' => 'sale',
                'rent_period' => null,
                'price_fcfa' => 48500000,
                'year' => 2017,
                'mileage_km' => 4800,
                'city' => 'Douala',
                'neighborhood' => 'Zone Industrielle Bassa',
                'image' => $heavyImages[0],
            ],
            [
                'brand' => 'Komatsu',
                'model' => 'PC200-8',
                'title' => 'Excavatrice Komatsu PC200-8 en location avec opérateur',
                'body_type' => 'pelleteuse',
                'listing_type' => 'rent',
                'rent_period' => 'day',
                'price_fcfa' => 280000,
                'year' => 2019,
                'mileage_km' => 3100,
                'city' => 'Yaoundé',
                'neighborhood' => 'Mvan',
                'image' => $heavyImages[1],
            ],
            [
                'brand' => 'Caterpillar',
                'model' => '950G',
                'title' => 'Chargeuse sur pneus Caterpillar 950G révisée',
                'body_type' => 'chargeuse',
                'listing_type' => 'sale',
                'rent_period' => null,
                'price_fcfa' => 36000000,
                'year' => 2015,
                'mileage_km' => 6200,
                'city' => 'Douala',
                'neighborhood' => 'Bonabéri',
                'image' => $heavyImages[2],
            ],
            [
                'brand' => 'JCB',
                'model' => '3CX',
                'title' => 'Tractopelle JCB 3CX Turbo — Location hebdomadaire',
                'body_type' => 'tractopelle',
                'listing_type' => 'rent',
                'rent_period' => 'week',
                'price_fcfa' => 950000,
                'year' => 2020,
                'mileage_km' => 2400,
                'city' => 'Kribi',
                'neighborhood' => 'Zone Portuaire',
                'image' => $heavyImages[3],
            ],
            [
                'brand' => 'Volvo CE',
                'model' => 'EC210B',
                'title' => 'Pelle sur chenilles Volvo EC210B — Entretien complet',
                'body_type' => 'pelleteuse',
                'listing_type' => 'sale',
                'rent_period' => null,
                'price_fcfa' => 42000000,
                'year' => 2018,
                'mileage_km' => 4100,
                'city' => 'Bafoussam',
                'neighborhood' => 'Tamdja',
                'image' => $heavyImages[4],
            ],
        ];

        foreach ($heavyListings as $item) {
            if (Vehicle::where('title', $item['title'])->exists()) {
                continue;
            }
            $brand = Brand::where('name', $item['brand'])->first();
            $model = $brand ? CarModel::where('brand_id', $brand->id)->where('name', $item['model'])->first() : null;
            if (! $brand || ! $model) {
                continue;
            }
            $v = Vehicle::create([
                'user_id' => $owner->id,
                'brand_id' => $brand->id,
                'car_model_id' => $model->id,
                'vehicle_type' => 'heavy_machinery',
                'listing_type' => $item['listing_type'],
                'rent_period' => $item['rent_period'],
                'title' => $item['title'],
                'description' => 'Engin lourd inspecté, hydraulique et moteur vérifiés. Disponible immédiatement au Cameroun.',
                'price_fcfa' => $item['price_fcfa'],
                'price_rating' => 'good_deal',
                'year' => $item['year'],
                'mileage_km' => $item['mileage_km'],
                'fuel_type' => 'diesel',
                'transmission' => 'automatique',
                'body_type' => $item['body_type'],
                'condition' => 'occasion',
                'city' => $item['city'],
                'neighborhood' => $item['neighborhood'],
                'contact_phone' => $owner->phone ?? '+237 699 00 11 22',
                'whatsapp_number' => $owner->whatsapp_number ?? '+237 699 00 11 22',
                'status' => 'active',
                'is_featured' => true,
            ]);
            VehicleImage::create([
                'vehicle_id' => $v->id,
                'image_path' => $item['image'],
                'is_primary' => true,
                'sort_order' => 0,
            ]);
        }

        // 3. Backfill any existing vehicles missing images
        $fallbackCarImg = 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=900&q=80';
        $fallbackMotoImg = 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=900&q=80';
        Vehicle::doesntHave('images')->chunkById(50, function ($vehicles) use ($heavyImages, $fallbackCarImg, $fallbackMotoImg) {
            foreach ($vehicles as $idx => $v) {
                $img = $v->vehicle_type === 'heavy_machinery'
                    ? $heavyImages[$idx % count($heavyImages)]
                    : ($v->vehicle_type === 'moto' ? $fallbackMotoImg : $fallbackCarImg);
                VehicleImage::create([
                    'vehicle_id' => $v->id,
                    'image_path' => $img,
                    'is_primary' => true,
                    'sort_order' => 0,
                ]);
            }
        });

        // 4. Seed >= 5 Spare Parts with realistic images & backfill missing part images
        $partImages = [
            'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=700&q=80',
            'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=700&q=80',
            'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=700&q=80',
            'https://images.unsplash.com/photo-1586191582151-f73872dfd183?auto=format&fit=crop&w=700&q=80',
            'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=700&q=80',
        ];

        $sampleParts = [
            [
                'title' => 'Jeu de 4 plaquettes de frein avant Bosch Toyota Hilux / Prado',
                'part_type' => 'freinage',
                'vehicle_category' => 'car',
                'manufacturer' => 'Bosch',
                'oem_reference' => '0986494580',
                'compatible_brands' => ['Toyota'],
                'compatible_models' => 'Hilux, Land Cruiser Prado, Fortuner',
                'condition' => 'neuf',
                'price_fcfa' => 38000,
                'quantity' => 12,
                'city' => 'Douala',
                'neighborhood' => 'Akwa',
                'image_url' => $partImages[0],
                'is_featured' => true,
            ],
            [
                'title' => 'Alternateur Denso 12V 130A Toyota Corolla / RAV4',
                'part_type' => 'electricite',
                'vehicle_category' => 'car',
                'manufacturer' => 'Denso',
                'oem_reference' => '27060-0V010',
                'compatible_brands' => ['Toyota'],
                'compatible_models' => 'Corolla, RAV4, Camry',
                'condition' => 'neuf',
                'price_fcfa' => 115000,
                'quantity' => 4,
                'city' => 'Yaoundé',
                'neighborhood' => 'Mvan',
                'image_url' => $partImages[1],
                'is_featured' => true,
            ],
            [
                'title' => 'Kit chaîne renforcé DID 520VX3 Yamaha / Honda',
                'part_type' => 'transmission',
                'vehicle_category' => 'moto',
                'manufacturer' => 'Origine OEM',
                'oem_reference' => 'DID-520VX3-110',
                'compatible_brands' => ['Yamaha', 'Honda', 'Kawasaki'],
                'compatible_models' => 'MT-07, CB650R, Z650',
                'condition' => 'neuf',
                'price_fcfa' => 62000,
                'quantity' => 8,
                'city' => 'Douala',
                'neighborhood' => 'Akwa',
                'image_url' => $partImages[2],
                'is_featured' => true,
            ],
            [
                'title' => 'Turbo compresseur Holset HX40W Mercedes Actros / MAN',
                'part_type' => 'moteur',
                'vehicle_category' => 'utility',
                'manufacturer' => 'Bosch',
                'oem_reference' => 'A5410901280',
                'compatible_brands' => ['Mercedes-Benz', 'MAN'],
                'compatible_models' => 'Actros MP3, TGA',
                'condition' => 'reconditionne',
                'price_fcfa' => 420000,
                'quantity' => 2,
                'city' => 'Douala',
                'neighborhood' => 'Bonabéri',
                'image_url' => $partImages[3],
                'is_featured' => true,
            ],
            [
                'title' => 'Kit filtration hydraulique Caterpillar CAT 320D / 330D',
                'part_type' => 'filtration',
                'vehicle_category' => 'heavy_machinery',
                'manufacturer' => 'Mann-Filter',
                'oem_reference' => 'CAT-1R-0750',
                'compatible_brands' => ['Caterpillar', 'Komatsu'],
                'compatible_models' => 'CAT 320D, 330D, 950G',
                'condition' => 'neuf',
                'price_fcfa' => 95000,
                'quantity' => 10,
                'city' => 'Douala',
                'neighborhood' => 'Zone Industrielle Bassa',
                'image_url' => $partImages[4],
                'is_featured' => true,
            ],
        ];

        foreach ($sampleParts as $p) {
            SparePart::firstOrCreate(
                ['title' => $p['title']],
                array_merge($p, [
                    'user_id' => $owner->id,
                    'contact_phone' => $owner->phone ?? '+237 699 00 11 22',
                    'description' => 'Pièce disponible immédiatement avec garantie vendeur MboaAuto.',
                    'status' => 'active',
                    'views_count' => rand(15, 120),
                ])
            );
        }

        SparePart::whereNull('image_url')
            ->orWhere('image_url', '')
            ->chunkById(50, function ($parts) use ($partImages) {
                foreach ($parts as $idx => $p) {
                    $p->update(['image_url' => $partImages[$idx % count($partImages)]]);
                }
            });

        // 5. Ensure Advice articles are seeded
        if (AdviceArticle::count() === 0) {
            $this->call(AdminCmsSeeder::class);
        }
    }
}
