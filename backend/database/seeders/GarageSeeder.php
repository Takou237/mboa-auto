<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class GarageSeeder extends Seeder
{
    public function run(): void
    {
        $garages = [
            [
                'email' => 'garage.akwa@mboaauto.cm',
                'name' => 'Jean-Paul Mbarga',
                'company_name' => 'Garage Pro Akwa',
                'city' => 'Douala',
                'phone' => '+237 699 45 12 80',
                'whatsapp_number' => '237699451280',
                'garage_address' => 'Akwa, Rue Castelnau, Douala',
                'garage_specialties' => ['mecanique', 'electricite', 'climatisation', 'freinage'],
                'garage_description' => 'Diagnostic électronique multimarque, mécanique générale, recharge clim et freinage.',
                'is_verified' => true,
            ],
            [
                'email' => 'garage.bonapriso@mboaauto.cm',
                'name' => 'Alain Ndjock',
                'company_name' => 'Wouri Auto Service & Carrosserie',
                'city' => 'Douala',
                'phone' => '+237 677 32 18 45',
                'whatsapp_number' => '237677321845',
                'garage_address' => 'Bonapriso, Avenue de Gaulle, Douala',
                'garage_specialties' => ['carrosserie', 'pneus', 'suspension', 'vidange'],
                'garage_description' => 'Carrosserie peinture au four, parallélisme 3D, géométrie et entretien rapide.',
                'is_verified' => true,
            ],
            [
                'email' => 'garage.bonamoussadi@mboaauto.cm',
                'name' => 'Serge Kamga',
                'company_name' => 'Makepe Auto Diagnostic',
                'city' => 'Douala',
                'phone' => '+237 655 19 88 10',
                'whatsapp_number' => '237655198810',
                'garage_address' => 'Makepe, Carrefour Makepe Missoke, Douala',
                'garage_specialties' => ['mecanique', 'vidange', 'climatisation'],
                'garage_description' => 'Entretien Toyota, Hyundai, Kia et véhicules allemands. Vidange et climatisation.',
                'is_verified' => true,
            ],
            [
                'email' => 'garage.bastos@mboaauto.cm',
                'name' => 'Michel Atangana',
                'company_name' => 'Centre Auto Bastos',
                'city' => 'Yaoundé',
                'phone' => '+237 691 22 40 55',
                'whatsapp_number' => '237691224055',
                'garage_address' => 'Bastos, Nouvelle Route Bastos, Yaoundé',
                'garage_specialties' => ['mecanique', 'electricite', 'climatisation', 'freinage', 'vidange'],
                'garage_description' => 'Garage moderne équipé de valises de diagnostic, géométrie et inspection pré-achat.',
                'is_verified' => true,
            ],
            [
                'email' => 'garage.mvan@mboaauto.cm',
                'name' => 'Christian Owona',
                'company_name' => 'Mvan Pneus & Suspension',
                'city' => 'Yaoundé',
                'phone' => '+237 675 84 11 29',
                'whatsapp_number' => '237675841129',
                'garage_address' => 'Mvan, Carrefour Mvan, Yaoundé',
                'garage_specialties' => ['pneus', 'suspension', 'freinage'],
                'garage_description' => 'Vente et montage de pneus, amortisseurs, rotules et train avant.',
                'is_verified' => true,
            ],
            [
                'email' => 'garage.bafoussam@mboaauto.cm',
                'name' => 'Hervé Fotso',
                'company_name' => 'Ouest Mécanique & Carrosserie',
                'city' => 'Bafoussam',
                'phone' => '+237 694 50 77 31',
                'whatsapp_number' => '237694507731',
                'garage_address' => 'Tamdja, Bafoussam',
                'garage_specialties' => ['mecanique', 'carrosserie', 'vidange'],
                'garage_description' => 'Réparation moteurs diesel/essence, tôlerie et peinture.',
                'is_verified' => true,
            ],
            [
                'email' => 'garage.kribi@mboaauto.cm',
                'name' => 'Patrick Ndi',
                'company_name' => 'Océan Auto Clim & Élec',
                'city' => 'Kribi',
                'phone' => '+237 698 11 63 20',
                'whatsapp_number' => '237698116320',
                'garage_address' => 'Centre-ville, Kribi',
                'garage_specialties' => ['climatisation', 'electricite', 'mecanique'],
                'garage_description' => 'Spécialiste climatisation, alternateurs, démarreurs et entretien courant.',
                'is_verified' => false,
            ],
            [
                'email' => 'garage.garoua@mboaauto.cm',
                'name' => 'Ibrahim Bello',
                'company_name' => 'Nord Auto 4x4 & Pick-up',
                'city' => 'Garoua',
                'phone' => '+237 696 72 09 44',
                'whatsapp_number' => '237696720944',
                'garage_address' => 'Plateau, Garoua',
                'garage_specialties' => ['mecanique', 'suspension', 'pneus', 'vidange'],
                'garage_description' => 'Entretien spécialisé 4x4, Hilux, Land Cruiser et utilitaires.',
                'is_verified' => true,
            ],
        ];

        foreach ($garages as $idx => $g) {
            User::updateOrCreate(
                ['email' => $g['email']],
                [
                    'name' => $g['name'],
                    'password' => Hash::make('password'),
                    'phone' => $g['phone'],
                    'whatsapp_number' => $g['whatsapp_number'],
                    'city' => $g['city'],
                    'account_type' => 'concessionnaire',
                    'company_name' => $g['company_name'],
                    'is_verified' => $g['is_verified'],
                    'is_garage' => true,
                    'garage_specialties' => $g['garage_specialties'],
                    'garage_address' => $g['garage_address'],
                    'garage_description' => $g['garage_description'],
                    'garage_photo_path' => '/garages/garage-' . (($idx % 6) + 1) . '.jpg',
                ]
            );
        }
    }
}
