<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\CarModel;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleImage;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class VehicleSeeder extends Seeder
{
    public function run(): void
    {
        $dealers = [
            User::updateOrCreate(
                ['email' => 'bonapriso.motors@mboaauto.cm'],
                [
                    'name' => 'Jean-Marc Nkoulou',
                    'password' => Hash::make('password123'),
                    'phone' => '+237 699 45 12 80',
                    'whatsapp_number' => '237699451280',
                    'city' => 'Douala',
                    'account_type' => 'concessionnaire',
                    'company_name' => 'Bonapriso Motors Cameroun',
                    'is_verified' => true,
                ]
            ),
            User::updateOrCreate(
                ['email' => 'bastos.auto@mboaauto.cm'],
                [
                    'name' => 'Amina Mohamadou',
                    'password' => Hash::make('password123'),
                    'phone' => '+237 677 88 34 10',
                    'whatsapp_number' => '237677883410',
                    'city' => 'Yaoundé',
                    'account_type' => 'concessionnaire',
                    'company_name' => 'Bastos Prestige Auto',
                    'is_verified' => true,
                ]
            ),
            User::updateOrCreate(
                ['email' => 'samuel.tchoupo@mboaauto.cm'],
                [
                    'name' => 'Samuel Tchoupo',
                    'password' => Hash::make('password123'),
                    'phone' => '+237 655 21 09 44',
                    'whatsapp_number' => '237655210944',
                    'city' => 'Douala',
                    'account_type' => 'particulier',
                    'company_name' => null,
                    'is_verified' => true,
                ]
            ),
            User::updateOrCreate(
                ['email' => 'ouest.automobiles@mboaauto.cm'],
                [
                    'name' => 'Eric Fotso',
                    'password' => Hash::make('password123'),
                    'phone' => '+237 690 14 77 32',
                    'whatsapp_number' => '237690147732',
                    'city' => 'Bafoussam',
                    'account_type' => 'concessionnaire',
                    'company_name' => 'Ouest Automobiles SARL',
                    'is_verified' => true,
                ]
            ),
        ];

        $listings = [
            [
                'brand' => 'Toyota', 'model' => 'RAV4', 'type' => 'car', 'body' => 'suv',
                'title' => 'Toyota RAV4 Limited 4x4 Hybride - Arrivage Europe',
                'price' => 14500000, 'rating' => 'very_good', 'year' => 2020, 'km' => 64000,
                'fuel' => 'hybride', 'trans' => 'automatique', 'hp' => 219, 'color' => 'Gris Métallisé',
                'condition' => 'import_europe', 'city' => 'Douala', 'neighborhood' => 'Bonapriso',
                'dealer' => 0, 'featured' => true,
                'features' => ['Climatisation automatique', 'Caméra de recul 360°', 'Démarrage sans clé', 'Toit ouvrant', 'Apple CarPlay'],
                'images' => [
                    'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=1000&q=80',
                    'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1000&q=80',
                ],
                'desc' => 'Véhicule fraîchement dédouané au port de Douala. Dossier complet, carte grise prête, climatisation glaciale, entretien Toyota à jour.',
            ],
            [
                'brand' => 'Toyota', 'model' => 'Hilux', 'type' => 'pickup', 'body' => 'pickup',
                'title' => 'Toyota Hilux Double Cabine 2.8 D-4D 4x4',
                'price' => 22800000, 'rating' => 'good', 'year' => 2021, 'km' => 52000,
                'fuel' => 'diesel', 'trans' => 'automatique', 'hp' => 204, 'color' => 'Blanc',
                'condition' => 'occasion_cameroun', 'city' => 'Yaoundé', 'neighborhood' => 'Bastos',
                'dealer' => 1, 'featured' => true,
                'features' => ['4x4 permanent', 'Blocage différentiel', 'Crochet attelage', 'Écran tactile', 'Régulateur de vitesse'],
                'images' => [
                    'https://images.unsplash.com/photo-1559416523-140ddc3d238c?auto=format&fit=crop&w=1000&q=80',
                ],
                'desc' => 'Pick-up robuste idéal pour chantiers et voyages interurbains. Première main, suivi complet chez CFAO Motors.',
            ],
            [
                'brand' => 'Mercedes-Benz', 'model' => 'Classe C', 'type' => 'car', 'body' => 'berline',
                'title' => 'Mercedes-Benz C 300 AMG Line Pack Nuit',
                'price' => 16900000, 'rating' => 'very_good', 'year' => 2019, 'km' => 71500,
                'fuel' => 'essence', 'trans' => 'automatique', 'hp' => 258, 'color' => 'Noir Obsidienne',
                'condition' => 'import_europe', 'city' => 'Douala', 'neighborhood' => 'Akwa',
                'dealer' => 0, 'featured' => true,
                'features' => ['Pack AMG', 'Intérieur cuir', 'Feux LED High Performance', 'Aide au stationnement', 'Bluetooth'],
                'images' => [
                    'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1000&q=80',
                ],
                'desc' => 'Berline de direction en état irréprochable, importée d’Allemagne, zéro défaut mécanique ou électronique.',
            ],
            [
                'brand' => 'Toyota', 'model' => 'Corolla', 'type' => 'car', 'body' => 'berline',
                'title' => 'Toyota Corolla 1.8 VVT-i - Très économique',
                'price' => 6200000, 'rating' => 'very_good', 'year' => 2016, 'km' => 98000,
                'fuel' => 'essence', 'trans' => 'automatique', 'hp' => 140, 'color' => 'Argent',
                'condition' => 'occasion_cameroun', 'city' => 'Douala', 'neighborhood' => 'Makepe',
                'dealer' => 2, 'featured' => false,
                'features' => ['Climatisation', 'Vitres électriques', 'Airbags', 'Jantes alliage', 'Radio USB'],
                'images' => [
                    'https://images.unsplash.com/photo-1623869675781-80aa31012a5a?auto=format&fit=crop&w=1000&q=80',
                ],
                'desc' => 'Voiture personnelle très bien entretenue, visite technique et assurance à jour. Idéale pour la ville et les déplacements quotidiens.',
            ],
            [
                'brand' => 'Hyundai', 'model' => 'Tucson', 'type' => 'car', 'body' => 'suv',
                'title' => 'Hyundai Tucson 2.0 CRDi 4WD Executive',
                'price' => 11200000, 'rating' => 'good', 'year' => 2018, 'km' => 83000,
                'fuel' => 'diesel', 'trans' => 'automatique', 'hp' => 185, 'color' => 'Bleu Nuit',
                'condition' => 'import_europe', 'city' => 'Yaoundé', 'neighborhood' => 'Mvan',
                'dealer' => 1, 'featured' => true,
                'features' => ['Toit panoramique', 'Sièges chauffants', 'Caméra de recul', 'GPS intégré', 'Jantes 19"'],
                'images' => [
                    'https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&w=1000&q=80',
                ],
                'desc' => 'SUV familial spacieux et confortable, suspension parfaite pour les routes camerounaises.',
            ],
            [
                'brand' => 'Kia', 'model' => 'Sportage', 'type' => 'car', 'body' => 'suv',
                'title' => 'Kia Sportage GT-Line 2020 - Dédouané',
                'price' => 12800000, 'rating' => 'very_good', 'year' => 2020, 'km' => 59000,
                'fuel' => 'diesel', 'trans' => 'automatique', 'hp' => 177, 'color' => 'Rouge Rubis',
                'condition' => 'import_europe', 'city' => 'Douala', 'neighborhood' => 'Bonamoussadi',
                'dealer' => 0, 'featured' => false,
                'features' => ['Caméra 360°', 'Cuir intégral', 'Aide maintien de voie', 'Feux automatiques'],
                'images' => [
                    'https://images.unsplash.com/photo-1609521263047-f8f205293f24?auto=format&fit=crop&w=1000&q=80',
                ],
                'desc' => 'Superbe Kia Sportage GT-Line avec carnet d’entretien complet. Garantie moteur et boîte 3 mois.',
            ],
            [
                'brand' => 'Toyota', 'model' => 'Land Cruiser Prado', 'type' => 'car', 'body' => 'suv',
                'title' => 'Toyota Land Cruiser Prado TX-L V6 4x4',
                'price' => 28500000, 'rating' => 'good', 'year' => 2020, 'km' => 47000,
                'fuel' => 'diesel', 'trans' => 'automatique', 'hp' => 204, 'color' => 'Blanc Nacré',
                'condition' => 'occasion_cameroun', 'city' => 'Yaoundé', 'neighborhood' => 'Bastos',
                'dealer' => 1, 'featured' => true,
                'features' => ['7 places', '4x4 gamme courte/longue', 'Réfrigérateur central', 'Cuir beige', 'Caméra de recul'],
                'images' => [
                    'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1000&q=80',
                ],
                'desc' => 'Le roi des pistes camerounaises. Véhicule de diplomate, état neuf, 7 places réelles.',
            ],
            [
                'brand' => 'Suzuki', 'model' => 'Swift', 'type' => 'car', 'body' => 'citadine',
                'title' => 'Suzuki Swift 1.2 GLX - Faible consommation',
                'price' => 4500000, 'rating' => 'very_good', 'year' => 2017, 'km' => 76000,
                'fuel' => 'essence', 'trans' => 'manuelle', 'hp' => 90, 'color' => 'Orange',
                'condition' => 'occasion_cameroun', 'city' => 'Bafoussam', 'neighborhood' => 'Tamdja',
                'dealer' => 3, 'featured' => false,
                'features' => ['Climatisation', 'Bluetooth', 'Direction assistée', 'ABS'],
                'images' => [
                    'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=1000&q=80',
                ],
                'desc' => 'Citadine nerveuse et très économique (5L/100km), parfaite pour la ville.',
            ],
            [
                'brand' => 'Volkswagen', 'model' => 'Tiguan', 'type' => 'car', 'body' => 'suv',
                'title' => 'Volkswagen Tiguan 2.0 TDI 4Motion R-Line',
                'price' => 13900000, 'rating' => 'good', 'year' => 2019, 'km' => 79000,
                'fuel' => 'diesel', 'trans' => 'automatique', 'hp' => 150, 'color' => 'Gris Indium',
                'condition' => 'import_europe', 'city' => 'Douala', 'neighborhood' => 'Bonanjo',
                'dealer' => 0, 'featured' => false,
                'features' => ['Cockpit digital', '4Motion', 'Régulateur adaptatif', 'Toit ouvrant'],
                'images' => [
                    'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1000&q=80',
                ],
                'desc' => 'Importation directe d’Allemagne. Véhicule inspecté sur 110 points, prêt à immatriculer.',
            ],
            [
                'brand' => 'Peugeot', 'model' => '3008', 'type' => 'car', 'body' => 'suv',
                'title' => 'Peugeot 3008 Allure 1.6 HDi',
                'price' => 9800000, 'rating' => 'fair', 'year' => 2018, 'km' => 92000,
                'fuel' => 'diesel', 'trans' => 'automatique', 'hp' => 120, 'color' => 'Blanc',
                'condition' => 'import_europe', 'city' => 'Kribi', 'neighborhood' => 'Centre-ville',
                'dealer' => 2, 'featured' => false,
                'features' => ['i-Cockpit', 'Écran tactile', 'Aide au démarrage en côte', 'Radar de recul'],
                'images' => [
                    'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1000&q=80',
                ],
                'desc' => 'Très beau SUV compact visible à Kribi et Douala sur rendez-vous.',
            ],
            [
                'brand' => 'BMW', 'model' => 'X5', 'type' => 'car', 'body' => 'suv',
                'title' => 'BMW X5 xDrive30d Pack M Sport',
                'price' => 21500000, 'rating' => 'good', 'year' => 2018, 'km' => 88000,
                'fuel' => 'diesel', 'trans' => 'automatique', 'hp' => 258, 'color' => 'Noir Saphir',
                'condition' => 'import_europe', 'city' => 'Yaoundé', 'neighborhood' => 'Golf',
                'dealer' => 1, 'featured' => true,
                'features' => ['Pack M', 'Affichage tête haute', 'Sièges électriques mémoire', 'Suspension pneumatique'],
                'images' => [
                    'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1000&q=80',
                ],
                'desc' => 'Puissance, confort et sécurité. Révision complète effectuée avant mise en vente.',
            ],
            [
                'brand' => 'Mitsubishi', 'model' => 'L200', 'type' => 'pickup', 'body' => 'pickup',
                'title' => 'Mitsubishi L200 Double Cabine 4x4 - Neuf 0 km',
                'price' => 19500000, 'rating' => 'very_good', 'year' => 2024, 'km' => 120,
                'fuel' => 'diesel', 'trans' => 'manuelle', 'hp' => 150, 'color' => 'Gris Titane',
                'condition' => 'neuf', 'city' => 'Garoua', 'neighborhood' => 'Plateau',
                'dealer' => 3, 'featured' => false,
                'features' => ['Neuf 0 km', 'Garantie constructeur', '4x4 Super Select', 'Climatisation renforcée'],
                'images' => [
                    'https://images.unsplash.com/photo-1612544448445-b8232cff3b6c?auto=format&fit=crop&w=1000&q=80',
                ],
                'desc' => 'Pick-up neuf disponible immédiatement pour entreprises, ONG et particuliers dans le Grand Nord.',
            ],
            [
                'brand' => 'Mercedes-Benz', 'model' => 'Sprinter', 'type' => 'utility', 'body' => 'utilitaire',
                'title' => 'Mercedes-Benz Sprinter 314 CDI Fourgon L2H2',
                'price' => 13400000, 'rating' => 'good', 'year' => 2019, 'km' => 115000,
                'fuel' => 'diesel', 'trans' => 'manuelle', 'hp' => 143, 'color' => 'Blanc',
                'condition' => 'import_europe', 'city' => 'Douala', 'neighborhood' => 'Bonabéri',
                'dealer' => 0, 'featured' => false,
                'features' => ['Grand volume 11m³', 'Porte latérale coulissante', 'Climatisation', 'ABS/ESP'],
                'images' => [
                    'https://images.unsplash.com/photo-1570733577524-3a047079e80d?auto=format&fit=crop&w=1000&q=80',
                ],
                'desc' => 'Utilitaire idéal pour transport de marchandises, logistique et livraison interurbaine.',
            ],
            [
                'brand' => 'Yamaha', 'model' => 'MT-07', 'type' => 'moto', 'body' => 'moto',
                'title' => 'Yamaha MT-07 689cc ABS - État collection',
                'price' => 3800000, 'rating' => 'very_good', 'year' => 2021, 'km' => 11500,
                'fuel' => 'essence', 'trans' => 'manuelle', 'hp' => 74, 'color' => 'Bleu Racing',
                'condition' => 'import_europe', 'city' => 'Douala', 'neighborhood' => 'Bali',
                'dealer' => 2, 'featured' => false,
                'features' => ['ABS', 'Éclairage LED', 'Échappement Akrapovic', 'Double clé'],
                'images' => [
                    'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=1000&q=80',
                ],
                'desc' => 'Moto importée avec papiers complets de dédouanement. Pneus neufs Michelin.',
            ],
            [
                'brand' => 'Hyundai', 'model' => 'Kona', 'type' => 'car', 'body' => 'suv',
                'title' => 'Hyundai Kona Electric 64 kWh - 450 km autonomie',
                'price' => 15200000, 'rating' => 'very_good', 'year' => 2021, 'km' => 38000,
                'fuel' => 'electrique', 'trans' => 'automatique', 'hp' => 204, 'color' => 'Vert Émeraude',
                'condition' => 'import_europe', 'city' => 'Yaoundé', 'neighborhood' => 'Odza',
                'dealer' => 1, 'featured' => false,
                'features' => ['100% Électrique', 'Chargeur domestique inclus', 'Pompe à chaleur', 'Apple CarPlay'],
                'images' => [
                    'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=1000&q=80',
                ],
                'desc' => 'Zéro carburant ! Recharge facile sur prise secteur standard à la maison ou au bureau.',
            ],
            [
                'brand' => 'Toyota', 'model' => 'Yaris', 'type' => 'car', 'body' => 'citadine',
                'title' => 'Toyota Yaris 1.5 Hybride - Boîte auto',
                'price' => 5900000, 'rating' => 'good', 'year' => 2017, 'km' => 84000,
                'fuel' => 'hybride', 'trans' => 'automatique', 'hp' => 100, 'color' => 'Gris Clair',
                'condition' => 'import_europe', 'city' => 'Limbé', 'neighborhood' => 'Down Beach',
                'dealer' => 3, 'featured' => false,
                'features' => ['Hybride Toyota', 'Caméra de recul', 'Climatisation bi-zone', 'Bluetooth'],
                'images' => [
                    'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1000&q=80',
                ],
                'desc' => 'Consommation record de 3.8L/100km en ville. Fiabilité légendaire Toyota.',
            ],
        ];

        foreach ($listings as $item) {
            $brand = Brand::where('name', $item['brand'])->first();
            $model = CarModel::where('brand_id', $brand->id)->where('name', $item['model'])->first();

            $vehicle = Vehicle::create([
                'user_id' => $dealers[$item['dealer']]->id,
                'brand_id' => $brand->id,
                'car_model_id' => $model->id,
                'vehicle_type' => $item['type'],
                'title' => $item['title'],
                'description' => $item['desc'],
                'price_fcfa' => $item['price'],
                'price_rating' => $item['rating'],
                'year' => $item['year'],
                'mileage_km' => $item['km'],
                'fuel_type' => $item['fuel'],
                'transmission' => $item['trans'],
                'body_type' => $item['body'],
                'power_hp' => $item['hp'],
                'color' => $item['color'],
                'condition' => $item['condition'],
                'city' => $item['city'],
                'neighborhood' => $item['neighborhood'],
                'features' => $item['features'],
                'status' => 'active',
                'is_featured' => $item['featured'],
                'views_count' => rand(45, 420),
            ]);

            foreach ($item['images'] as $index => $url) {
                VehicleImage::create([
                    'vehicle_id' => $vehicle->id,
                    'path' => $url,
                    'is_primary' => $index === 0,
                    'sort_order' => $index,
                ]);
            }
        }
    }
}
