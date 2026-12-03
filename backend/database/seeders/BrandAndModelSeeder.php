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
            [
                'name' => 'Toyota',
                'popular' => true,
                'models' => [
                    'Corolla' => 'car',
                    'RAV4' => 'car',
                    'Yaris' => 'car',
                    'Camry' => 'car',
                    'Avensis' => 'car',
                    'Highlander' => 'car',
                    'Rush' => 'car',
                    'C-HR' => 'car',
                    'Hilux' => 'pickup',
                    'Land Cruiser Prado' => 'pickup',
                    'Land Cruiser' => 'pickup',
                    'Fortuner' => 'pickup',
                    '4Runner' => 'pickup',
                    'Tundra' => 'pickup',
                    'Hiace' => 'utility',
                    'Coaster' => 'camper',
                ],
            ],
            [
                'name' => 'Mercedes-Benz',
                'popular' => true,
                'models' => [
                    'Classe A' => 'car',
                    'Classe C' => 'car',
                    'Classe E' => 'car',
                    'Classe S' => 'car',
                    'CLA' => 'car',
                    'GLA' => 'car',
                    'GLC' => 'car',
                    'GLK' => 'car',
                    'GLE' => 'car',
                    'GLS' => 'car',
                    'ML 350' => 'car',
                    'G-Class' => 'pickup',
                    'Sprinter' => 'utility',
                    'Vito' => 'utility',
                    'Marco Polo' => 'camper',
                    'Sprinter Minibus' => 'camper',
                ],
            ],
            [
                'name' => 'Hyundai',
                'popular' => true,
                'models' => [
                    'Tucson' => 'car',
                    'Santa Fe' => 'car',
                    'Elantra' => 'car',
                    'i10' => 'car',
                    'i20' => 'car',
                    'Kona' => 'car',
                    'Sonata' => 'car',
                    'Accent' => 'car',
                    'Creta' => 'car',
                    'Palisade' => 'car',
                ],
            ],
            [
                'name' => 'Kia',
                'popular' => true,
                'models' => [
                    'Sportage' => 'car',
                    'Sorento' => 'car',
                    'Picanto' => 'car',
                    'Rio' => 'car',
                    'Cerato' => 'car',
                    'Seltos' => 'car',
                    'Optima' => 'car',
                    'Carnival' => 'car',
                ],
            ],
            [
                'name' => 'Peugeot',
                'popular' => true,
                'models' => [
                    '206' => 'car',
                    '207' => 'car',
                    '208' => 'car',
                    '307' => 'car',
                    '308' => 'car',
                    '508' => 'car',
                    'RCZ' => 'car',
                    '2008' => 'car',
                    '3008' => 'car',
                    '5008' => 'car',
                    'Partner' => 'utility',
                    'Boxer' => 'utility',
                ],
            ],
            [
                'name' => 'Volkswagen',
                'popular' => true,
                'models' => [
                    'Golf' => 'car',
                    'Polo' => 'car',
                    'Passat' => 'car',
                    'Tiguan' => 'car',
                    'Touareg' => 'car',
                    'T-Roc' => 'car',
                    'Jetta' => 'car',
                    'Amarok' => 'pickup',
                    'Transporter' => 'utility',
                    'California' => 'camper',
                    'Caravelle' => 'camper',
                ],
            ],
            [
                'name' => 'BMW',
                'popular' => true,
                'models' => [
                    'Série 1' => 'car',
                    'Série 3' => 'car',
                    'Série 4' => 'car',
                    'Série 5' => 'car',
                    'Série 7' => 'car',
                    'X1' => 'car',
                    'X3' => 'car',
                    'X5' => 'car',
                    'X6' => 'car',
                    'R 1250 GS' => 'moto',
                    'S 1000 RR' => 'moto',
                    'F 850 GS' => 'moto',
                    'G 310 R' => 'moto',
                    'C 400 X' => 'moto',
                    'CE 04' => 'moto',
                ],
            ],
            [
                'name' => 'Suzuki',
                'popular' => true,
                'models' => [
                    'Swift' => 'car',
                    'Vitara' => 'car',
                    'Grand Vitara' => 'car',
                    'Jimny' => 'pickup',
                    'Alto' => 'car',
                    'Baleno' => 'car',
                    'S-Presso' => 'car',
                    'Ertiga' => 'car',
                    'V-Strom 650' => 'moto',
                    'GSX-S750' => 'moto',
                    'GSX-R1000' => 'moto',
                    'Burgman 400' => 'moto',
                    'DR-Z400' => 'moto',
                ],
            ],
            [
                'name' => 'Mitsubishi',
                'popular' => false,
                'models' => [
                    'L200' => 'pickup',
                    'Pajero' => 'pickup',
                    'Pajero Sport' => 'pickup',
                    'Outlander' => 'car',
                    'ASX' => 'car',
                    'Lancer' => 'car',
                ],
            ],
            [
                'name' => 'Nissan',
                'popular' => false,
                'models' => [
                    'Qashqai' => 'car',
                    'X-Trail' => 'car',
                    'Juke' => 'car',
                    'Pathfinder' => 'car',
                    'Sentra' => 'car',
                    'Micra' => 'car',
                    'Murano' => 'car',
                    'Navara' => 'pickup',
                    'Patrol' => 'pickup',
                ],
            ],
            [
                'name' => 'Ford',
                'popular' => false,
                'models' => [
                    'Escape' => 'car',
                    'Explorer' => 'car',
                    'Edge' => 'car',
                    'Focus' => 'car',
                    'Fiesta' => 'car',
                    'Mustang' => 'car',
                    'Ranger' => 'pickup',
                    'F-150' => 'pickup',
                    'Transit' => 'utility',
                ],
            ],
            [
                'name' => 'Renault',
                'popular' => false,
                'models' => [
                    'Duster' => 'car',
                    'Clio' => 'car',
                    'Megane' => 'car',
                    'Koleos' => 'car',
                    'Kadjar' => 'car',
                    'Sandero' => 'car',
                    'Logan' => 'car',
                    'Kangoo' => 'utility',
                    'Trafic' => 'utility',
                ],
            ],
            [
                'name' => 'Audi',
                'popular' => false,
                'models' => [
                    'A3' => 'car',
                    'A4' => 'car',
                    'A5' => 'car',
                    'A6' => 'car',
                    'Q3' => 'car',
                    'Q5' => 'car',
                    'Q7' => 'car',
                    'Q8' => 'car',
                ],
            ],
            [
                'name' => 'Land Rover',
                'popular' => false,
                'models' => [
                    'Range Rover' => 'car',
                    'Range Rover Sport' => 'car',
                    'Range Rover Evoque' => 'car',
                    'Discovery' => 'pickup',
                    'Defender' => 'pickup',
                    'Freelander' => 'car',
                ],
            ],
            [
                'name' => 'Lexus',
                'popular' => false,
                'models' => [
                    'RX 350' => 'car',
                    'NX 300' => 'car',
                    'ES 350' => 'car',
                    'IS 250' => 'car',
                    'GX 460' => 'pickup',
                    'LX 570' => 'pickup',
                ],
            ],
            [
                'name' => 'Honda',
                'popular' => false,
                'models' => [
                    'CR-V' => 'car',
                    'HR-V' => 'car',
                    'Civic' => 'car',
                    'Accord' => 'car',
                    'Pilot' => 'car',
                    'Africa Twin' => 'moto',
                    'CB500X' => 'moto',
                    'CBR650R' => 'moto',
                    'PCX 125' => 'moto',
                    'Forza 350' => 'moto',
                    'Rebel 500' => 'moto',
                    'CRF 250L' => 'moto',
                ],
            ],
            [
                'name' => 'Mazda',
                'popular' => false,
                'models' => [
                    'CX-5' => 'car',
                    'CX-3' => 'car',
                    'CX-9' => 'car',
                    'Mazda 3' => 'car',
                    'Mazda 6' => 'car',
                    'BT-50' => 'pickup',
                ],
            ],
            [
                'name' => 'Jeep',
                'popular' => false,
                'models' => [
                    'Wrangler' => 'pickup',
                    'Grand Cherokee' => 'car',
                    'Cherokee' => 'car',
                    'Compass' => 'car',
                    'Renegade' => 'car',
                ],
            ],
            [
                'name' => 'Citroën',
                'popular' => false,
                'models' => [
                    'C3' => 'car',
                    'C4' => 'car',
                    'C5 Aircross' => 'car',
                    'Berlingo' => 'utility',
                ],
            ],
            [
                'name' => 'Dacia',
                'popular' => false,
                'models' => [
                    'Duster' => 'car',
                    'Sandero' => 'car',
                    'Logan' => 'car',
                    'Dokker' => 'utility',
                ],
            ],
            [
                'name' => 'Chevrolet',
                'popular' => false,
                'models' => [
                    'Cruze' => 'car',
                    'Equinox' => 'car',
                    'Tahoe' => 'car',
                    'Trailblazer' => 'car',
                    'Spark' => 'car',
                ],
            ],
            [
                'name' => 'Isuzu',
                'popular' => false,
                'models' => [
                    'D-Max' => 'pickup',
                    'MU-X' => 'pickup',
                ],
            ],
            [
                'name' => 'Changan',
                'popular' => false,
                'models' => [
                    'CS35 Plus' => 'car',
                    'CS55 Plus' => 'car',
                    'CS75 Plus' => 'car',
                    'Hunter' => 'pickup',
                ],
            ],
            [
                'name' => 'Jetour',
                'popular' => false,
                'models' => [
                    'X70' => 'car',
                    'X90' => 'car',
                    'Dashing' => 'car',
                    'T2' => 'pickup',
                ],
            ],
            [
                'name' => 'BYD',
                'popular' => false,
                'models' => [
                    'Atto 3' => 'car',
                    'Dolphin' => 'car',
                    'Seal' => 'car',
                    'Tang' => 'car',
                ],
            ],
            [
                'name' => 'Yamaha',
                'popular' => false,
                'models' => [
                    'MT-07' => 'moto',
                    'MT-09' => 'moto',
                    'XTZ 125' => 'moto',
                    'NMAX 155' => 'moto',
                    'TMAX 560' => 'moto',
                    'Ténéré 700' => 'moto',
                    'YZF-R6' => 'moto',
                    'Crux' => 'moto',
                    'YBR 125' => 'moto',
                ],
            ],
            [
                'name' => 'Kawasaki',
                'popular' => false,
                'models' => [
                    'Z900' => 'moto',
                    'Ninja 650' => 'moto',
                    'Versys 650' => 'moto',
                    'KLX 250' => 'moto',
                    'Vulcan S' => 'moto',
                ],
            ],
            [
                'name' => 'KTM',
                'popular' => false,
                'models' => [
                    '390 Duke' => 'moto',
                    '890 Adventure' => 'moto',
                    '450 EXC-F' => 'moto',
                    '1290 Super Duke R' => 'moto',
                ],
            ],
            [
                'name' => 'Ducati',
                'popular' => false,
                'models' => [
                    'Monster' => 'moto',
                    'Multistrada V4' => 'moto',
                    'Panigale V2' => 'moto',
                    'Scrambler Icon' => 'moto',
                ],
            ],
            [
                'name' => 'Harley-Davidson',
                'popular' => false,
                'models' => [
                    'Sportster Iron 883' => 'moto',
                    'Fat Boy 114' => 'moto',
                    'Pan America 1250' => 'moto',
                    'Street Glide' => 'moto',
                ],
            ],
            [
                'name' => 'Piaggio',
                'popular' => false,
                'models' => [
                    'Vespa GTS 300' => 'moto',
                    'MP3 500' => 'moto',
                ],
            ],
            [
                'name' => 'Zero',
                'popular' => false,
                'models' => [
                    'SR/F' => 'moto',
                    'FX' => 'moto',
                    'DSR/X' => 'moto',
                ],
            ],
            [
                'name' => 'Triumph',
                'popular' => false,
                'models' => [
                    'Tiger 900' => 'moto',
                    'Bonneville T120' => 'moto',
                ],
            ],
            [
                'name' => 'Bajaj',
                'popular' => false,
                'models' => [
                    'Boxer BM 150' => 'moto',
                    'Pulsar 150' => 'moto',
                    'Discover 125' => 'moto',
                ],
            ],
            [
                'name' => 'TVS',
                'popular' => false,
                'models' => [
                    'Apache RTR' => 'moto',
                    'HLX 125' => 'moto',
                    'HLX 150' => 'moto',
                ],
            ],
            [
                'name' => 'Haojue',
                'popular' => false,
                'models' => [
                    'HJ 125' => 'moto',
                    'HJ 150' => 'moto',
                    'KA 150' => 'moto',
                ],
            ],
            [
                'name' => 'Hymer',
                'popular' => false,
                'models' => [
                    'HymerCar Yosemite' => 'camper',
                    'HymerCar Free 600' => 'camper',
                    'B-Class ModernComfort' => 'camper',
                    'Exsis-t' => 'camper',
                ],
            ],
            [
                'name' => 'Hobby',
                'popular' => false,
                'models' => [
                    'Optima OnTour' => 'camper',
                    'De Luxe' => 'camper',
                    'Vantana' => 'camper',
                ],
            ],
            [
                'name' => 'Knaus',
                'popular' => false,
                'models' => [
                    'BoxStar' => 'camper',
                    'Sky Traveller' => 'camper',
                    'Südwind' => 'camper',
                ],
            ],
            [
                'name' => 'Dethleffs',
                'popular' => false,
                'models' => [
                    'Trend' => 'camper',
                    'Globebus' => 'camper',
                    'Just Go' => 'camper',
                ],
            ],
            [
                'name' => 'Bürstner',
                'popular' => false,
                'models' => [
                    'Lyseo TD' => 'camper',
                    'Campeo' => 'camper',
                ],
            ],
            [
                'name' => 'Weinsberg',
                'popular' => false,
                'models' => [
                    'CaraBus' => 'camper',
                    'CaraCompact' => 'camper',
                ],
            ],
            [
                'name' => 'LMC',
                'popular' => false,
                'models' => [
                    'Tourer' => 'camper',
                    'Innovan' => 'camper',
                ],
            ],
            [
                'name' => 'Fendt',
                'popular' => false,
                'models' => [
                    'Bianco' => 'camper',
                    'Tendenza' => 'camper',
                ],
            ],
        ];

        foreach ($catalog as $item) {
            $brand = Brand::updateOrCreate(
                ['slug' => Str::slug($item['name'])],
                [
                    'name' => $item['name'],
                    'is_popular' => $item['popular'],
                ]
            );

            foreach ($item['models'] as $modelName => $vehicleType) {
                CarModel::updateOrCreate(
                    [
                        'brand_id' => $brand->id,
                        'slug' => Str::slug($modelName),
                    ],
                    [
                        'name' => $modelName,
                        'vehicle_type' => $vehicleType,
                    ]
                );
            }
        }
    }
}
