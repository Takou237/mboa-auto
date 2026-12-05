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

        // 1. Ensure complete Heavy Machinery, Trucks & Moto brands/models exist
        $extraCatalog = [
            'Caterpillar' => ['type' => 'heavy_machinery', 'popular' => true, 'models' => ['320D', '320GC', '330D', 'D6R', 'D8T', '950G', '966H', '140G', 'CS533E']],
            'Komatsu' => ['type' => 'heavy_machinery', 'popular' => true, 'models' => ['PC200-8', 'PC300', 'D65PX', 'D155A', 'WA380', 'WA470', 'GD555']],
            'JCB' => ['type' => 'heavy_machinery', 'popular' => true, 'models' => ['3CX', '4CX', 'JS220', '535-140']],
            'Volvo CE' => ['type' => 'heavy_machinery', 'popular' => true, 'models' => ['EC210B', 'EC300D', 'L120F', 'L150H', 'A30G']],
            'Liebherr' => ['type' => 'heavy_machinery', 'popular' => false, 'models' => ['R924', 'L550', 'LTM 1050', 'PR736']],
            'Hitachi' => ['type' => 'heavy_machinery', 'popular' => false, 'models' => ['ZX200', 'ZX330', 'ZW220']],
            'Manitou' => ['type' => 'heavy_machinery', 'popular' => false, 'models' => ['MT 1440', 'MT 1840', 'MLT 737']],
            'Case' => ['type' => 'heavy_machinery', 'popular' => false, 'models' => ['580ST', 'CX210D', '821G']],
            'Sinotruk Howo' => ['type' => 'heavy_machinery', 'popular' => true, 'models' => ['Howo A7 6x4', 'Howo 371 Benne', 'Howo T7H']],
            'MAN' => ['type' => 'heavy_machinery', 'popular' => true, 'models' => ['TGX 18.440', 'TGS 33.400', 'TGA 26.480']],
            'Scania' => ['type' => 'heavy_machinery', 'popular' => false, 'models' => ['R450', 'G410', 'P360']],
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

        // 2. Seed Heavy Machinery & Trucks (Caterpillar, Komatsu, JCB, Volvo CE, Liebherr, Manitou, Howo, MAN)
        // Each item has a distinct image URL.
        $heavyImages = [
            'https://images.unsplash.com/photo-1581094288338-2314dddb7ece?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1579412690850-bd41cd0af397?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1590496793929-36417d3117de?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1519003722824-194d4455a60c?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1591768793355-74d04bb6608f?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1578575437130-527eed3abbec?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1513828583688-c52646db42da?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=900&q=80',
        ];

        $heavyListings = [
            [
                'brand' => 'Caterpillar', 'model' => '320D',
                'title' => 'Pelle hydraulique Caterpillar 320D — Prête chantier',
                'body_type' => 'pelleteuse', 'listing_type' => 'sale', 'rent_period' => null,
                'price_fcfa' => 48500000, 'year' => 2017, 'mileage_km' => 4800,
                'city' => 'Douala', 'neighborhood' => 'Zone Industrielle Bassa', 'image' => $heavyImages[0],
            ],
            [
                'brand' => 'Komatsu', 'model' => 'PC200-8',
                'title' => 'Excavatrice Komatsu PC200-8 en location avec opérateur',
                'body_type' => 'pelleteuse', 'listing_type' => 'rent', 'rent_period' => 'day',
                'price_fcfa' => 280000, 'year' => 2019, 'mileage_km' => 3100,
                'city' => 'Yaoundé', 'neighborhood' => 'Mvan', 'image' => $heavyImages[1],
            ],
            [
                'brand' => 'Caterpillar', 'model' => '950G',
                'title' => 'Chargeuse sur pneus Caterpillar 950G révisée',
                'body_type' => 'chargeuse', 'listing_type' => 'sale', 'rent_period' => null,
                'price_fcfa' => 36000000, 'year' => 2015, 'mileage_km' => 6200,
                'city' => 'Douala', 'neighborhood' => 'Bonabéri', 'image' => $heavyImages[2],
            ],
            [
                'brand' => 'JCB', 'model' => '3CX',
                'title' => 'Tractopelle JCB 3CX Turbo — Location hebdomadaire',
                'body_type' => 'tractopelle', 'listing_type' => 'rent', 'rent_period' => 'week',
                'price_fcfa' => 950000, 'year' => 2020, 'mileage_km' => 2400,
                'city' => 'Kribi', 'neighborhood' => 'Zone Portuaire', 'image' => $heavyImages[3],
            ],
            [
                'brand' => 'Volvo CE', 'model' => 'EC210B',
                'title' => 'Pelle sur chenilles Volvo EC210B — Entretien complet',
                'body_type' => 'pelleteuse', 'listing_type' => 'sale', 'rent_period' => null,
                'price_fcfa' => 42000000, 'year' => 2018, 'mileage_km' => 4100,
                'city' => 'Bafoussam', 'neighborhood' => 'Tamdja', 'image' => $heavyImages[4],
            ],
            [
                'brand' => 'Caterpillar', 'model' => 'D6R',
                'title' => 'Bulldozer Caterpillar D6R XL — Lame orientable',
                'body_type' => 'bulldozer', 'listing_type' => 'sale', 'rent_period' => null,
                'price_fcfa' => 58000000, 'year' => 2016, 'mileage_km' => 5400,
                'city' => 'Yaoundé', 'neighborhood' => 'Olembé', 'image' => $heavyImages[5],
            ],
            [
                'brand' => 'Caterpillar', 'model' => '140G',
                'title' => 'Niveleuse Caterpillar 140G — Location mensuelle chantier',
                'body_type' => 'niveleuse', 'listing_type' => 'rent', 'rent_period' => 'month',
                'price_fcfa' => 3800000, 'year' => 2014, 'mileage_km' => 7200,
                'city' => 'Garoua', 'neighborhood' => 'Roumdé Adjia', 'image' => $heavyImages[6],
            ],
            [
                'brand' => 'Liebherr', 'model' => 'LTM 1050',
                'title' => 'Grue mobile Liebherr LTM 1050 (50 tonnes) — Location jour',
                'body_type' => 'grue', 'listing_type' => 'rent', 'rent_period' => 'day',
                'price_fcfa' => 450000, 'year' => 2018, 'mileage_km' => 3900,
                'city' => 'Douala', 'neighborhood' => 'Akwa Nord', 'image' => $heavyImages[7],
            ],
            [
                'brand' => 'Manitou', 'model' => 'MT 1440',
                'title' => 'Chariot télescopique Manitou MT 1440 — 14m / 4T',
                'body_type' => 'chariot', 'listing_type' => 'sale', 'rent_period' => null,
                'price_fcfa' => 27500000, 'year' => 2019, 'mileage_km' => 2900,
                'city' => 'Douala', 'neighborhood' => 'Bonapriso', 'image' => $heavyImages[8],
            ],
            [
                'brand' => 'Sinotruk Howo', 'model' => 'Howo 371 Benne',
                'title' => 'Camion benne Sinotruk Howo 371 6x4 — 20m³ neuf/import',
                'body_type' => 'camion', 'listing_type' => 'sale', 'rent_period' => null,
                'price_fcfa' => 32000000, 'year' => 2022, 'mileage_km' => 18000,
                'city' => 'Douala', 'neighborhood' => 'Yassa', 'image' => $heavyImages[9],
            ],
            [
                'brand' => 'MAN', 'model' => 'TGX 18.440',
                'title' => 'Camion tracteur routier MAN TGX 18.440 — Location longue durée',
                'body_type' => 'camion', 'listing_type' => 'rent', 'rent_period' => 'month',
                'price_fcfa' => 2400000, 'year' => 2019, 'mileage_km' => 145000,
                'city' => 'Douala', 'neighborhood' => 'Zone Portuaire', 'image' => $heavyImages[10],
            ],
            [
                'brand' => 'Komatsu', 'model' => 'WA380',
                'title' => 'Chargeuse Komatsu WA380-6 — Godet 3.5m³ carrière',
                'body_type' => 'chargeuse', 'listing_type' => 'rent', 'rent_period' => 'week',
                'price_fcfa' => 1400000, 'year' => 2017, 'mileage_km' => 5100,
                'city' => 'Limbé', 'neighborhood' => 'Mile 4', 'image' => $heavyImages[11],
            ],
        ];

        foreach ($heavyListings as $item) {
            $this->createVehicleIfMissing($owner, 'heavy_machinery', $item, 'Engin lourd / camion inspecté, hydraulique et moteur vérifiés. Disponible immédiatement au Cameroun.');
        }

        // 3. Seed ~24 Cars for Rent (listing_type = 'rent') with distinct images
        $rentCarImages = [
            'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1542362567-b07e54358753?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1502877338535-766e1452684a?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1617531653332-bd46c24f2068?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1590362891991-f776e747a588?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1553440569-bcc63803a83d?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1544636331-e26879cd4d9b?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1507136566006-cfc505b114fc?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1570733577524-3a047079e80d?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1525609004556-c46c7d6cf023?auto=format&fit=crop&w=900&q=80',
        ];

        $rentCars = [
            ['Toyota', 'Corolla', 'Toyota Corolla Automatique — Location Douala', 'berline', 'day', 30000, 2020, 'Douala', 'Akwa', 'essence', 'automatique'],
            ['Toyota', 'RAV4', 'Toyota RAV4 4x4 Climatisé — Location jour', 'suv', 'day', 45000, 2021, 'Yaoundé', 'Bastos', 'essence', 'automatique'],
            ['Toyota', 'Land Cruiser Prado', 'Toyota Prado TX-L VIP — Location avec chauffeur', 'suv', 'day', 85000, 2022, 'Yaoundé', 'Quartier Golf', 'diesel', 'automatique'],
            ['Toyota', 'Yaris', 'Toyota Yaris Économique — Location semaine', 'citadine', 'week', 150000, 2019, 'Douala', 'Bonamoussadi', 'essence', 'automatique'],
            ['Hyundai', 'Tucson', 'Hyundai Tucson Confort — Location Yaoundé', 'suv', 'day', 42000, 2021, 'Yaoundé', 'Mvog-Mbi', 'essence', 'automatique'],
            ['Hyundai', 'Elantra', 'Hyundai Elantra Berline — Location mensuelle', 'berline', 'month', 550000, 2020, 'Douala', 'Bonapriso', 'essence', 'automatique'],
            ['Kia', 'Sportage', 'Kia Sportage GT-Line — Location Kribi', 'suv', 'day', 48000, 2022, 'Kribi', 'Centre-ville', 'diesel', 'automatique'],
            ['Kia', 'Rio', 'Kia Rio Citadine — Location Douala', 'citadine', 'day', 25000, 2019, 'Douala', 'Makepe', 'essence', 'manuelle'],
            ['Mercedes-Benz', 'Classe C', 'Mercedes Classe C200 AMG — Mariage & VIP', 'berline', 'day', 75000, 2021, 'Douala', 'Bonanjo', 'essence', 'automatique'],
            ['Mercedes-Benz', 'GLE', 'Mercedes GLE 350d 4MATIC — Location prestige', 'suv', 'day', 120000, 2022, 'Yaoundé', 'Bastos', 'diesel', 'automatique'],
            ['BMW', 'X5', 'BMW X5 xDrive30d Pack M — Location VIP', 'suv', 'day', 110000, 2021, 'Douala', 'Bonapriso', 'diesel', 'automatique'],
            ['BMW', 'Série 3', 'BMW 320i Berline Sport — Location semaine', 'berline', 'week', 350000, 2020, 'Yaoundé', 'Nlongkak', 'essence', 'automatique'],
            ['Peugeot', '3008', 'Peugeot 3008 Allure — Location familiale', 'suv', 'day', 40000, 2021, 'Douala', 'Kotto', 'diesel', 'automatique'],
            ['Peugeot', '208', 'Peugeot 208 Active — Location économique', 'citadine', 'day', 22000, 2020, 'Bafoussam', 'Djeleng', 'essence', 'manuelle'],
            ['Volkswagen', 'Tiguan', 'Volkswagen Tiguan 2.0 TDI — Location mois', 'suv', 'month', 750000, 2020, 'Douala', 'Bali', 'diesel', 'automatique'],
            ['Volkswagen', 'Golf', 'Volkswagen Golf 7 TSI — Location semaine', 'compacte', 'week', 180000, 2019, 'Yaoundé', 'Biyem-Assi', 'essence', 'automatique'],
            ['Nissan', 'Qashqai', 'Nissan Qashqai Tekna — Location Douala', 'suv', 'day', 38000, 2020, 'Douala', 'Logpom', 'diesel', 'automatique'],
            ['Nissan', 'X-Trail', 'Nissan X-Trail 7 places — Location voyage', 'suv', 'day', 50000, 2021, 'Limbé', 'Down Beach', 'diesel', 'automatique'],
            ['Ford', 'Escape', 'Ford Escape Titanium AWD — Location Yaoundé', 'suv', 'day', 42000, 2020, 'Yaoundé', 'Odza', 'essence', 'automatique'],
            ['Renault', 'Duster', 'Renault Duster 4x4 — Location tout-terrain', 'suv', 'day', 35000, 2021, 'Garoua', 'Plateau', 'diesel', 'manuelle'],
            ['Mitsubishi', 'Pajero', 'Mitsubishi Pajero 4x4 — Location mission', 'suv', 'week', 420000, 2019, 'Yaoundé', 'Mvan', 'diesel', 'automatique'],
            ['Land Rover', 'Range Rover Evoque', 'Range Rover Evoque — Location événement & VIP', 'suv', 'day', 95000, 2021, 'Douala', 'Bonapriso', 'diesel', 'automatique'],
            ['Suzuki', 'Vitara', 'Suzuki Vitara AllGrip — Location mensuelle', 'suv', 'month', 600000, 2021, 'Douala', 'Akwa', 'essence', 'automatique'],
            ['Honda', 'CR-V', 'Honda CR-V Touring — Location familiale', 'suv', 'day', 44000, 2020, 'Yaoundé', 'Etoa-Meki', 'essence', 'automatique'],
        ];

        foreach ($rentCars as $idx => [$brandName, $modelName, $title, $bodyType, $rentPeriod, $price, $year, $city, $neighborhood, $fuel, $transmission]) {
            $this->createVehicleIfMissing($owner, 'car', [
                'brand' => $brandName,
                'model' => $modelName,
                'title' => $title,
                'body_type' => $bodyType,
                'listing_type' => 'rent',
                'rent_period' => $rentPeriod,
                'price_fcfa' => $price,
                'year' => $year,
                'mileage_km' => rand(25000, 85000),
                'fuel_type' => $fuel,
                'transmission' => $transmission,
                'city' => $city,
                'neighborhood' => $neighborhood,
                'image' => $rentCarImages[$idx % count($rentCarImages)],
            ], 'Véhicule entretenu, climatisé et assuré pour location courte ou longue durée au Cameroun.');
        }

        // 4. Seed Rent listings across Moto, Pickup, Utility & Camper so every category has À vendre AND À louer
        $otherRentListings = [
            ['moto', 'Yamaha', 'MT-07', 'Moto Yamaha MT-07 — Location week-end Douala', 'roadster', 'day', 18000, 2021, 'Douala', 'Akwa', 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=900&q=80'],
            ['moto', 'Bajaj', 'Boxer BM150', 'Bajaj Boxer BM150 — Location mensuelle coursier', 'utilitaire', 'month', 90000, 2023, 'Yaoundé', 'Mokolo', 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=900&q=80'],
            ['moto', 'Honda', 'CBR 650R', 'Honda CBR 650R — Location journée événement', 'sportive', 'day', 25000, 2022, 'Douala', 'Bonapriso', 'https://images.unsplash.com/photo-1449426468159-d96dbf08f19f?auto=format&fit=crop&w=900&q=80'],
            ['pickup', 'Toyota', 'Hilux', 'Toyota Hilux Double Cabine 4x4 — Location mission', 'pickup', 'day', 65000, 2022, 'Yaoundé', 'Mvan', 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=900&q=80'],
            ['pickup', 'Ford', 'Ranger', 'Ford Ranger Wildtrak 4x4 — Location semaine', 'pickup', 'week', 400000, 2021, 'Douala', 'Bonabéri', 'https://images.unsplash.com/photo-1559416523-140ddc3d238c?auto=format&fit=crop&w=900&q=80'],
            ['utility', 'Mercedes-Benz', 'Sprinter', 'Mercedes Sprinter 19 places — Location transport', 'fourgon', 'day', 70000, 2020, 'Douala', 'Ndokoti', 'https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?auto=format&fit=crop&w=900&q=80'],
            ['utility', 'Renault', 'Master', 'Renault Master Fourgon — Location déménagement', 'fourgon', 'day', 45000, 2020, 'Yaoundé', 'Etoudi', 'https://images.unsplash.com/photo-1519003722824-194d4455a60c?auto=format&fit=crop&w=900&q=80'],
            ['camper', 'Volkswagen', 'California', 'VW California Camping-car — Location road trip Kribi', 'camping_car', 'day', 90000, 2021, 'Kribi', 'Grand Batanga', 'https://images.unsplash.com/photo-1523987355523-c7b5b0dd90a7?auto=format&fit=crop&w=900&q=80'],
        ];

        foreach ($otherRentListings as [$vType, $brandName, $modelName, $title, $bodyType, $rentPeriod, $price, $year, $city, $neighborhood, $img]) {
            $this->createVehicleIfMissing($owner, $vType, [
                'brand' => $brandName,
                'model' => $modelName,
                'title' => $title,
                'body_type' => $bodyType,
                'listing_type' => 'rent',
                'rent_period' => $rentPeriod,
                'price_fcfa' => $price,
                'year' => $year,
                'mileage_km' => rand(12000, 65000),
                'fuel_type' => $vType === 'moto' ? 'essence' : 'diesel',
                'transmission' => 'manuelle',
                'city' => $city,
                'neighborhood' => $neighborhood,
                'image' => $img,
            ], 'Disponible en location immédiate avec assurance et entretien à jour.');
        }

        // 5. Backfill missing vehicle images AND deduplicate any image shared by > 2 vehicles
        $fallbackCarPool = $rentCarImages;
        $fallbackMotoPool = [
            'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1449426468159-d96dbf08f19f?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1591637333184-19aa84b3e01f?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1609630875171-b1321377aa65?auto=format&fit=crop&w=900&q=80',
        ];

        Vehicle::doesntHave('images')->chunkById(50, function ($vehicles) use ($heavyImages, $fallbackCarPool, $fallbackMotoPool) {
            foreach ($vehicles as $idx => $v) {
                $img = $v->vehicle_type === 'heavy_machinery'
                    ? $heavyImages[$idx % count($heavyImages)]
                    : ($v->vehicle_type === 'moto'
                        ? $fallbackMotoPool[$idx % count($fallbackMotoPool)]
                        : $fallbackCarPool[$idx % count($fallbackCarPool)]);
                VehicleImage::create([
                    'vehicle_id' => $v->id,
                    'path' => $img,
                    'is_primary' => true,
                    'sort_order' => 0,
                ]);
            }
        });

        // 6. Seed rich Spare Parts across ALL categories (car, moto, utility, heavy_machinery)
        // Including engines (moteurs) & >= 5 distinct items/images per category!
        $sampleParts = [
            // --- VOITURES (car) ---
            [
                'title' => 'Moteur complet Toyota 1KZ-TE 3.0L Turbo Diesel (occasion Japon)',
                'part_type' => 'moteur', 'vehicle_category' => 'car', 'manufacturer' => 'Origine OEM',
                'oem_reference' => '1KZ-TE-3000', 'compatible_brands' => ['Toyota'],
                'compatible_models' => 'Hilux, Land Cruiser Prado, 4Runner', 'condition' => 'occasion',
                'price_fcfa' => 1450000, 'quantity' => 2, 'city' => 'Douala', 'neighborhood' => 'Zone Industrielle Bassa',
                'image_url' => 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=700&q=80',
                'is_featured' => true,
            ],
            [
                'title' => 'Moteur complet Hyundai / Kia 2.0 CRDi D4EA révisé',
                'part_type' => 'moteur', 'vehicle_category' => 'car', 'manufacturer' => 'Origine OEM',
                'oem_reference' => 'D4EA-2000', 'compatible_brands' => ['Hyundai', 'Kia'],
                'compatible_models' => 'Tucson, Santa Fe, Sportage', 'condition' => 'reconditionne',
                'price_fcfa' => 1150000, 'quantity' => 2, 'city' => 'Yaoundé', 'neighborhood' => 'Mvan',
                'image_url' => 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=700&q=80',
                'is_featured' => true,
            ],
            [
                'title' => 'Jeu de 4 plaquettes de frein avant Bosch Toyota Hilux / Prado',
                'part_type' => 'freinage', 'vehicle_category' => 'car', 'manufacturer' => 'Bosch',
                'oem_reference' => '0986494580', 'compatible_brands' => ['Toyota'],
                'compatible_models' => 'Hilux, Land Cruiser Prado, Fortuner', 'condition' => 'neuf',
                'price_fcfa' => 38000, 'quantity' => 12, 'city' => 'Douala', 'neighborhood' => 'Akwa',
                'image_url' => 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=700&q=80',
                'is_featured' => true,
            ],
            [
                'title' => 'Alternateur Denso 12V 130A Toyota Corolla / RAV4',
                'part_type' => 'electricite', 'vehicle_category' => 'car', 'manufacturer' => 'Denso',
                'oem_reference' => '27060-0V010', 'compatible_brands' => ['Toyota'],
                'compatible_models' => 'Corolla, RAV4, Camry', 'condition' => 'neuf',
                'price_fcfa' => 115000, 'quantity' => 4, 'city' => 'Yaoundé', 'neighborhood' => 'Mvan',
                'image_url' => 'https://images.unsplash.com/photo-1530046339160-ce3e530c7d2f?auto=format&fit=crop&w=700&q=80',
                'is_featured' => true,
            ],
            [
                'title' => 'Radiateur de refroidissement aluminium Valeo Peugeot 3008 / 508',
                'part_type' => 'refroidissement', 'vehicle_category' => 'car', 'manufacturer' => 'Valeo',
                'oem_reference' => 'VAL-735189', 'compatible_brands' => ['Peugeot', 'Citroën'],
                'compatible_models' => '3008, 508, C5', 'condition' => 'neuf',
                'price_fcfa' => 92000, 'quantity' => 5, 'city' => 'Douala', 'neighborhood' => 'Makepe',
                'image_url' => 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=700&q=80',
                'is_featured' => false,
            ],

            // --- MOTOS (moto) — 5 items with 5 distinct images ---
            [
                'title' => 'Moteur complet moto Bajaj Boxer BM150 / Haojue 150cc neuf',
                'part_type' => 'moteur', 'vehicle_category' => 'moto', 'manufacturer' => 'Origine OEM',
                'oem_reference' => 'BM150-ENG-01', 'compatible_brands' => ['Bajaj', 'Haojue'],
                'compatible_models' => 'Boxer BM150, Express 125/150', 'condition' => 'neuf',
                'price_fcfa' => 245000, 'quantity' => 4, 'city' => 'Douala', 'neighborhood' => 'Ndokoti',
                'image_url' => 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=700&q=80',
                'is_featured' => true,
            ],
            [
                'title' => 'Kit chaîne renforcé DID 520VX3 Yamaha / Honda',
                'part_type' => 'transmission', 'vehicle_category' => 'moto', 'manufacturer' => 'Origine OEM',
                'oem_reference' => 'DID-520VX3-110', 'compatible_brands' => ['Yamaha', 'Honda', 'Kawasaki'],
                'compatible_models' => 'MT-07, CB650R, Z650', 'condition' => 'neuf',
                'price_fcfa' => 62000, 'quantity' => 8, 'city' => 'Douala', 'neighborhood' => 'Akwa',
                'image_url' => 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=700&q=80',
                'is_featured' => true,
            ],
            [
                'title' => 'Jeu d’amortisseurs arrière moto renforcés TVS / Bajaj',
                'part_type' => 'suspension', 'vehicle_category' => 'moto', 'manufacturer' => 'KYB',
                'oem_reference' => 'KYB-MOTO-320', 'compatible_brands' => ['TVS', 'Bajaj', 'Haojue'],
                'compatible_models' => 'HLX 125, Boxer 150, HJ125', 'condition' => 'neuf',
                'price_fcfa' => 32000, 'quantity' => 15, 'city' => 'Yaoundé', 'neighborhood' => 'Mokolo',
                'image_url' => 'https://images.unsplash.com/photo-1449426468159-d96dbf08f19f?auto=format&fit=crop&w=700&q=80',
                'is_featured' => false,
            ],
            [
                'title' => 'Pneu moto tubeless Michelin Pilot Street 110/70-17',
                'part_type' => 'pneumatiques', 'vehicle_category' => 'moto', 'manufacturer' => 'Michelin',
                'oem_reference' => 'MICH-PS-11070', 'compatible_brands' => ['Yamaha', 'Honda', 'Bajaj'],
                'compatible_models' => 'Pulsar NS200, MT-03, CBR', 'condition' => 'neuf',
                'price_fcfa' => 45000, 'quantity' => 10, 'city' => 'Douala', 'neighborhood' => 'Bonabéri',
                'image_url' => 'https://images.unsplash.com/photo-1591637333184-19aa84b3e01f?auto=format&fit=crop&w=700&q=80',
                'is_featured' => false,
            ],
            [
                'title' => 'Kit cylindre piston complet + bougie NGK moto 125cc/150cc',
                'part_type' => 'moteur', 'vehicle_category' => 'moto', 'manufacturer' => 'NGK',
                'oem_reference' => 'NGK-CYL-150', 'compatible_brands' => ['Haojue', 'Bajaj', 'TVS'],
                'compatible_models' => 'HJ125-8, Boxer BM150, HLX 125', 'condition' => 'neuf',
                'price_fcfa' => 28000, 'quantity' => 20, 'city' => 'Bafoussam', 'neighborhood' => 'Marché B',
                'image_url' => 'https://images.unsplash.com/photo-1609630875171-b1321377aa65?auto=format&fit=crop&w=700&q=80',
                'is_featured' => false,
            ],

            // --- UTILITAIRES & CAMIONS (utility) — 5 items with 5 distinct images ---
            [
                'title' => 'Moteur complet Mercedes-Benz OM457 LA Actros / Axor',
                'part_type' => 'moteur', 'vehicle_category' => 'utility', 'manufacturer' => 'Origine OEM',
                'oem_reference' => 'OM457-LA-01', 'compatible_brands' => ['Mercedes-Benz'],
                'compatible_models' => 'Actros MP2/MP3, Axor 1840', 'condition' => 'occasion',
                'price_fcfa' => 4800000, 'quantity' => 1, 'city' => 'Douala', 'neighborhood' => 'Zone Portuaire',
                'image_url' => 'https://images.unsplash.com/photo-1586191582151-f73872dfd183?auto=format&fit=crop&w=700&q=80',
                'is_featured' => true,
            ],
            [
                'title' => 'Turbo compresseur Holset HX40W Mercedes Actros / MAN',
                'part_type' => 'moteur', 'vehicle_category' => 'utility', 'manufacturer' => 'Bosch',
                'oem_reference' => 'A5410901280', 'compatible_brands' => ['Mercedes-Benz', 'MAN'],
                'compatible_models' => 'Actros MP3, TGA', 'condition' => 'reconditionne',
                'price_fcfa' => 420000, 'quantity' => 2, 'city' => 'Douala', 'neighborhood' => 'Bonabéri',
                'image_url' => 'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=700&q=80',
                'is_featured' => true,
            ],
            [
                'title' => 'Kit embrayage complet Valeo Poids Lourd 430mm MAN / Scania',
                'part_type' => 'transmission', 'vehicle_category' => 'utility', 'manufacturer' => 'Valeo',
                'oem_reference' => 'VAL-827041', 'compatible_brands' => ['MAN', 'Scania'],
                'compatible_models' => 'TGX, TGS, R450', 'condition' => 'neuf',
                'price_fcfa' => 385000, 'quantity' => 3, 'city' => 'Douala', 'neighborhood' => 'Yassa',
                'image_url' => 'https://images.unsplash.com/photo-1519003722824-194d4455a60c?auto=format&fit=crop&w=700&q=80',
                'is_featured' => false,
            ],
            [
                'title' => 'Pneu poids lourd Michelin X Multi Z 315/80 R22.5',
                'part_type' => 'pneumatiques', 'vehicle_category' => 'utility', 'manufacturer' => 'Michelin',
                'oem_reference' => 'MICH-315-80-225', 'compatible_brands' => ['Mercedes-Benz', 'MAN', 'Sinotruk Howo'],
                'compatible_models' => 'Actros, Howo A7, TGX', 'condition' => 'neuf',
                'price_fcfa' => 295000, 'quantity' => 16, 'city' => 'Douala', 'neighborhood' => 'Zone Industrielle Bassa',
                'image_url' => 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=700&q=80',
                'is_featured' => false,
            ],
            [
                'title' => 'Batterie poids lourd 12V 220Ah Bosch T5 Heavy Duty',
                'part_type' => 'electricite', 'vehicle_category' => 'utility', 'manufacturer' => 'Bosch',
                'oem_reference' => 'BOSCH-T5-220AH', 'compatible_brands' => ['Mercedes-Benz', 'MAN', 'Sinotruk Howo'],
                'compatible_models' => 'Tous camions & utilitaires', 'condition' => 'neuf',
                'price_fcfa' => 165000, 'quantity' => 9, 'city' => 'Yaoundé', 'neighborhood' => 'Mvan',
                'image_url' => 'https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?auto=format&fit=crop&w=700&q=80',
                'is_featured' => false,
            ],

            // --- ENGINS LOURDS (heavy_machinery) — 5 items with 5 distinct images ---
            [
                'title' => 'Moteur complet Caterpillar C6.4 / 3066 pour Pelle CAT 320D',
                'part_type' => 'moteur', 'vehicle_category' => 'heavy_machinery', 'manufacturer' => 'Origine OEM',
                'oem_reference' => 'CAT-C64-320D', 'compatible_brands' => ['Caterpillar'],
                'compatible_models' => 'CAT 320D, 320C, 323D', 'condition' => 'reconditionne',
                'price_fcfa' => 6500000, 'quantity' => 1, 'city' => 'Douala', 'neighborhood' => 'Zone Industrielle Bassa',
                'image_url' => 'https://images.unsplash.com/photo-1581094288338-2314dddb7ece?auto=format&fit=crop&w=700&q=80',
                'is_featured' => true,
            ],
            [
                'title' => 'Kit filtration hydraulique Caterpillar CAT 320D / 330D',
                'part_type' => 'filtration', 'vehicle_category' => 'heavy_machinery', 'manufacturer' => 'Mann-Filter',
                'oem_reference' => 'CAT-1R-0750', 'compatible_brands' => ['Caterpillar', 'Komatsu'],
                'compatible_models' => 'CAT 320D, 330D, 950G', 'condition' => 'neuf',
                'price_fcfa' => 95000, 'quantity' => 10, 'city' => 'Douala', 'neighborhood' => 'Zone Industrielle Bassa',
                'image_url' => 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=700&q=80',
                'is_featured' => true,
            ],
            [
                'title' => 'Vérin hydraulique de godet pelle Komatsu PC200-8',
                'part_type' => 'suspension', 'vehicle_category' => 'heavy_machinery', 'manufacturer' => 'Origine OEM',
                'oem_reference' => 'KOM-707-01-0H4', 'compatible_brands' => ['Komatsu'],
                'compatible_models' => 'PC200-8, PC210', 'condition' => 'neuf',
                'price_fcfa' => 890000, 'quantity' => 2, 'city' => 'Yaoundé', 'neighborhood' => 'Mvan',
                'image_url' => 'https://images.unsplash.com/photo-1579412690850-bd41cd0af397?auto=format&fit=crop&w=700&q=80',
                'is_featured' => true,
            ],
            [
                'title' => 'Jeu de 5 dents de godet renforcées Caterpillar J350 + goupilles',
                'part_type' => 'carrosserie', 'vehicle_category' => 'heavy_machinery', 'manufacturer' => 'Origine OEM',
                'oem_reference' => 'CAT-1U3352', 'compatible_brands' => ['Caterpillar', 'Volvo CE'],
                'compatible_models' => 'CAT 320D, 950G, EC210B', 'condition' => 'neuf',
                'price_fcfa' => 145000, 'quantity' => 12, 'city' => 'Kribi', 'neighborhood' => 'Zone Portuaire',
                'image_url' => 'https://images.unsplash.com/photo-1590496793929-36417d3117de?auto=format&fit=crop&w=700&q=80',
                'is_featured' => false,
            ],
            [
                'title' => 'Pompe hydraulique principale Kawasaki K3V112DT Volvo / Hitachi',
                'part_type' => 'transmission', 'vehicle_category' => 'heavy_machinery', 'manufacturer' => 'Origine OEM',
                'oem_reference' => 'K3V112DT-1XER', 'compatible_brands' => ['Volvo CE', 'Hitachi', 'Komatsu'],
                'compatible_models' => 'EC210B, ZX200, PC200', 'condition' => 'reconditionne',
                'price_fcfa' => 1850000, 'quantity' => 2, 'city' => 'Douala', 'neighborhood' => 'Bonabéri',
                'image_url' => 'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=700&q=80',
                'is_featured' => true,
            ],
        ];

        foreach ($sampleParts as $p) {
            SparePart::updateOrCreate(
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

        // 7. Ensure Advice articles are seeded
        if (AdviceArticle::count() === 0) {
            $this->call(AdminCmsSeeder::class);
        }
    }

    private function createVehicleIfMissing(User $owner, string $vehicleType, array $item, string $description): void
    {
        if (Vehicle::where('title', $item['title'])->exists()) {
            return;
        }
        $brand = Brand::where('name', $item['brand'])->first();
        $model = $brand ? CarModel::where('brand_id', $brand->id)->where('name', $item['model'])->first() : null;
        if (! $brand || ! $model) {
            return;
        }

        $phone = $owner->phone ?? '+237 699 00 11 22';
        $v = Vehicle::create([
            'user_id' => $owner->id,
            'brand_id' => $brand->id,
            'car_model_id' => $model->id,
            'vehicle_type' => $vehicleType,
            'listing_type' => $item['listing_type'],
            'rent_period' => $item['rent_period'],
            'title' => $item['title'],
            'description' => $description,
            'price_fcfa' => $item['price_fcfa'],
            'price_rating' => 'good_deal',
            'year' => $item['year'],
            'mileage_km' => $item['mileage_km'],
            'fuel_type' => $item['fuel_type'] ?? 'diesel',
            'transmission' => $item['transmission'] ?? 'automatique',
            'body_type' => $item['body_type'],
            'condition' => 'occasion',
            'city' => $item['city'],
            'neighborhood' => $item['neighborhood'],
            'contact_details_json' => [
                'phone' => $phone,
                'whatsapp' => $owner->whatsapp_number ?? $phone,
            ],
            'status' => 'active',
            'is_featured' => true,
        ]);

        VehicleImage::create([
            'vehicle_id' => $v->id,
            'path' => $item['image'],
            'is_primary' => true,
            'sort_order' => 0,
        ]);
    }
}
