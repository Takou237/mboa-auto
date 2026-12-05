<?php

use App\Models\User;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('spare_parts', 'vehicle_category')) {
            Schema::table('spare_parts', function (Blueprint $table) {
                $table->string('vehicle_category', 30)->default('car')->index()->after('part_type');
            });
        }

        // Seed additional spare parts for moto, utility, and heavy_machinery if none exist yet
        $hasMoto = DB::table('spare_parts')->where('vehicle_category', 'moto')->exists();
        if (! $hasMoto) {
            $ownerId = User::query()->value('id');
            if ($ownerId) {
                $now = now();
                $extraParts = [
                    [
                        'title' => 'Kit chaîne renforcé DID 520VX3 Yamaha MT-07 / Tracer',
                        'part_type' => 'transmission',
                        'vehicle_category' => 'moto',
                        'manufacturer' => 'Origine OEM',
                        'oem_reference' => 'DID-520VX3-110',
                        'compatible_brands' => json_encode(['Yamaha', 'Kawasaki', 'Honda']),
                        'compatible_models' => 'MT-07, Z650, CB650R',
                        'condition' => 'neuf',
                        'price_fcfa' => 62000,
                        'quantity' => 8,
                        'city' => 'Douala',
                        'neighborhood' => 'Akwa',
                        'contact_phone' => '+237 699 45 12 80',
                        'description' => 'Kit chaîne complet avec pignon, couronne acier et chaîne X-Ring haute durabilité.',
                        'image_url' => 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=700&q=80',
                        'is_featured' => true,
                    ],
                    [
                        'title' => 'Plaquettes de frein moto Brembo Sintered 07YA23SA',
                        'part_type' => 'freinage',
                        'vehicle_category' => 'moto',
                        'manufacturer' => 'Brembo',
                        'oem_reference' => '07YA23SA',
                        'compatible_brands' => json_encode(['Yamaha', 'Suzuki', 'KTM']),
                        'compatible_models' => 'R6, GSX-R, Duke 390, Haojue',
                        'condition' => 'neuf',
                        'price_fcfa' => 26000,
                        'quantity' => 15,
                        'city' => 'Yaoundé',
                        'neighborhood' => 'Bastos',
                        'contact_phone' => '+237 677 12 34 56',
                        'description' => 'Plaquettes frittées haute performance par temps sec et pluie.',
                        'image_url' => 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=700&q=80',
                        'is_featured' => false,
                    ],
                    [
                        'title' => 'Turbo compresseur Holset HX40W Camion Mercedes Actros / MAN',
                        'part_type' => 'moteur',
                        'vehicle_category' => 'utility',
                        'manufacturer' => 'Bosch',
                        'oem_reference' => 'A5410901280',
                        'compatible_brands' => json_encode(['Mercedes-Benz', 'MAN', 'Volvo']),
                        'compatible_models' => 'Actros MP3, TGA, FH12',
                        'condition' => 'reconditionne',
                        'price_fcfa' => 420000,
                        'quantity' => 2,
                        'city' => 'Douala',
                        'neighborhood' => 'Bonabéri',
                        'contact_phone' => '+237 699 45 12 80',
                        'description' => 'Turbocompresseur révisé et équilibré sur banc, garanti 6 mois.',
                        'image_url' => 'https://images.unsplash.com/photo-1586191582151-f73872dfd183?auto=format&fit=crop&w=700&q=80',
                        'is_featured' => true,
                    ],
                    [
                        'title' => 'Kit embrayage complet Valeo Poids Lourd / Sprinter',
                        'part_type' => 'transmission',
                        'vehicle_category' => 'utility',
                        'manufacturer' => 'Valeo',
                        'oem_reference' => 'VAL-828410',
                        'compatible_brands' => json_encode(['Mercedes-Benz', 'Iveco', 'Renault']),
                        'compatible_models' => 'Sprinter 313/515, Daily, Master',
                        'condition' => 'neuf',
                        'price_fcfa' => 185000,
                        'quantity' => 5,
                        'city' => 'Douala',
                        'neighborhood' => 'Ndokotti',
                        'contact_phone' => '+237 678 11 22 33',
                        'description' => 'Mécanisme, disque renforcé et butée pour utilitaires de transport.',
                        'image_url' => 'https://images.unsplash.com/photo-1586191582151-f73872dfd183?auto=format&fit=crop&w=700&q=80',
                        'is_featured' => false,
                    ],
                    [
                        'title' => 'Kit filtration hydraulique Caterpillar CAT 320D / 330D',
                        'part_type' => 'filtration',
                        'vehicle_category' => 'heavy_machinery',
                        'manufacturer' => 'Mann-Filter',
                        'oem_reference' => 'CAT-1R-0750',
                        'compatible_brands' => json_encode(['Caterpillar', 'Komatsu', 'Volvo CE']),
                        'compatible_models' => 'CAT 320D, 330D, 950H',
                        'condition' => 'neuf',
                        'price_fcfa' => 95000,
                        'quantity' => 10,
                        'city' => 'Douala',
                        'neighborhood' => 'Zone Industrielle Bassa',
                        'contact_phone' => '+237 699 45 12 80',
                        'description' => 'Lot de filtres hydrauliques et gasoil haute pression pour pelles et chargeuses.',
                        'image_url' => 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=700&q=80',
                        'is_featured' => true,
                    ],
                    [
                        'title' => 'Vérin hydraulique de godet pelle Komatsu PC200-8',
                        'part_type' => 'suspension',
                        'vehicle_category' => 'heavy_machinery',
                        'manufacturer' => 'Origine OEM',
                        'oem_reference' => '707-01-0G240',
                        'compatible_brands' => json_encode(['Komatsu', 'Caterpillar', 'Hitachi']),
                        'compatible_models' => 'PC200-8, PC210, EX200',
                        'condition' => 'occasion',
                        'price_fcfa' => 650000,
                        'quantity' => 1,
                        'city' => 'Yaoundé',
                        'neighborhood' => 'Mvan',
                        'contact_phone' => '+237 655 88 99 10',
                        'description' => 'Vérin d’origine testé sous pression, joints neufs posés.',
                        'image_url' => 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=700&q=80',
                        'is_featured' => true,
                    ],
                ];

                foreach ($extraParts as $part) {
                    DB::table('spare_parts')->insert(array_merge($part, [
                        'user_id' => $ownerId,
                        'status' => 'active',
                        'views_count' => rand(18, 160),
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]));
                }
            }
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('spare_parts', 'vehicle_category')) {
            Schema::table('spare_parts', function (Blueprint $table) {
                $table->dropColumn('vehicle_category');
            });
        }
    }
};
