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
        if (! Schema::hasTable('spare_parts')) {
            Schema::create('spare_parts', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->string('title', 180);
                $table->string('part_type', 40)->index();
                $table->string('manufacturer', 80)->index();
                $table->string('oem_reference', 80)->nullable();
                $table->json('compatible_brands')->nullable();
                $table->string('compatible_models', 255)->nullable();
                $table->string('condition', 30)->default('neuf');
                $table->unsignedBigInteger('price_fcfa');
                $table->unsignedInteger('quantity')->default(1);
                $table->string('city', 80)->default('Douala');
                $table->string('neighborhood', 100)->nullable();
                $table->string('contact_phone', 40)->nullable();
                $table->text('description')->nullable();
                $table->string('image_url', 500)->nullable();
                $table->boolean('is_featured')->default(false);
                $table->string('status', 20)->default('active')->index();
                $table->unsignedInteger('views_count')->default(0);
                $table->timestamps();
            });
        }

        if (DB::table('spare_parts')->count() === 0) {
            $ownerId = User::query()->value('id');
            if ($ownerId) {
                $now = now();
                $seedParts = [
                    [
                        'title' => 'Jeu de plaquettes de frein avant céramique Brembo P85112',
                        'part_type' => 'freinage',
                        'manufacturer' => 'Brembo',
                        'oem_reference' => 'P85112-OEM',
                        'compatible_brands' => json_encode(['Toyota', 'Volkswagen', 'Hyundai']),
                        'compatible_models' => 'RAV4, Corolla, Tiguan, Tucson',
                        'condition' => 'neuf',
                        'price_fcfa' => 38000,
                        'quantity' => 12,
                        'city' => 'Douala',
                        'neighborhood' => 'Akwa',
                        'contact_phone' => '+237 699 45 12 80',
                        'description' => 'Plaquettes haute performance faible poussière, livrées avec témoins d’usure.',
                        'image_url' => 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=700&q=80',
                        'is_featured' => true,
                    ],
                    [
                        'title' => 'Alternateur Bosch 12V 140A haute capacité',
                        'part_type' => 'electricite',
                        'manufacturer' => 'Bosch',
                        'oem_reference' => '0986049120',
                        'compatible_brands' => json_encode(['Mercedes-Benz', 'BMW', 'Toyota']),
                        'compatible_models' => 'Classe C, Série 3, Hilux, Prado',
                        'condition' => 'neuf',
                        'price_fcfa' => 145000,
                        'quantity' => 4,
                        'city' => 'Douala',
                        'neighborhood' => 'Bonabéri',
                        'contact_phone' => '+237 677 12 34 56',
                        'description' => 'Alternateur neuf d’origine Bosch avec poulie débrayable incluse.',
                        'image_url' => 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=700&q=80',
                        'is_featured' => true,
                    ],
                    [
                        'title' => 'Paire d’amortisseurs avant à gaz KYB Excel-G',
                        'part_type' => 'suspension',
                        'manufacturer' => 'KYB',
                        'oem_reference' => '339114-KYB',
                        'compatible_brands' => json_encode(['Toyota', 'Nissan', 'Mitsubishi']),
                        'compatible_models' => 'Hilux, Prado, Qashqai, Pajero',
                        'condition' => 'neuf',
                        'price_fcfa' => 92000,
                        'quantity' => 8,
                        'city' => 'Yaoundé',
                        'neighborhood' => 'Bastos',
                        'contact_phone' => '+237 655 88 99 10',
                        'description' => 'Amortisseurs renforcés adaptés aux routes et pistes camerounaises.',
                        'image_url' => 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=700&q=80',
                        'is_featured' => true,
                    ],
                    [
                        'title' => 'Kit complet filtration (Huile + Air + Gasoil) Mann-Filter',
                        'part_type' => 'filtration',
                        'manufacturer' => 'Mann-Filter',
                        'oem_reference' => 'WK853-KIT',
                        'compatible_brands' => json_encode(['Toyota', 'Kia', 'Peugeot', 'Renault']),
                        'compatible_models' => 'Hilux 2.5/3.0 D4D, Sportage, Duster, 3008',
                        'condition' => 'neuf',
                        'price_fcfa' => 28500,
                        'quantity' => 25,
                        'city' => 'Douala',
                        'neighborhood' => 'Makepe',
                        'contact_phone' => '+237 699 45 12 80',
                        'description' => 'Pack révision complet qualité allemande Mann-Filter.',
                        'image_url' => 'https://images.unsplash.com/photo-1530046339160-ce3e530c7d2f?auto=format&fit=crop&w=700&q=80',
                        'is_featured' => true,
                    ],
                    [
                        'title' => 'Pneu Michelin Primacy 4 225/55 R17 101W XL',
                        'part_type' => 'pneumatiques',
                        'manufacturer' => 'Michelin',
                        'oem_reference' => 'MICH-2255517',
                        'compatible_brands' => json_encode(['Toyota', 'Mercedes-Benz', 'Hyundai', 'Kia']),
                        'compatible_models' => 'RAV4, Tucson, Sportage, Classe E',
                        'condition' => 'neuf',
                        'price_fcfa' => 85000,
                        'quantity' => 16,
                        'city' => 'Yaoundé',
                        'neighborhood' => 'Mvan',
                        'contact_phone' => '+237 691 22 33 44',
                        'description' => 'Pneu neuf DOT récent, excellente adhérence sur sol mouillé.',
                        'image_url' => 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=700&q=80',
                        'is_featured' => true,
                    ],
                    [
                        'title' => 'Kit d’embrayage complet Valeo 3 pièces avec butée',
                        'part_type' => 'transmission',
                        'manufacturer' => 'Valeo',
                        'oem_reference' => '826362-VAL',
                        'compatible_brands' => json_encode(['Peugeot', 'Renault', 'Toyota']),
                        'compatible_models' => '308, Partner, Duster, Corolla',
                        'condition' => 'neuf',
                        'price_fcfa' => 115000,
                        'quantity' => 5,
                        'city' => 'Bafoussam',
                        'neighborhood' => 'Centre-ville',
                        'contact_phone' => '+237 670 44 55 66',
                        'description' => 'Disque, mécanisme et butée hydraulique Valeo d’origine.',
                        'image_url' => 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=700&q=80',
                        'is_featured' => false,
                    ],
                    [
                        'title' => 'Compresseur de climatisation Denso 10S17C',
                        'part_type' => 'refroidissement',
                        'manufacturer' => 'Denso',
                        'oem_reference' => 'DCP50304',
                        'compatible_brands' => json_encode(['Toyota', 'Lexus']),
                        'compatible_models' => 'Camry, RAV4, Corolla, Prado',
                        'condition' => 'neuf',
                        'price_fcfa' => 165000,
                        'quantity' => 3,
                        'city' => 'Douala',
                        'neighborhood' => 'Bali',
                        'contact_phone' => '+237 699 45 12 80',
                        'description' => 'Compresseur neuf pré-lubrifié, froid glacial garanti.',
                        'image_url' => 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=700&q=80',
                        'is_featured' => true,
                    ],
                    [
                        'title' => 'Jeu de 4 bougies Iridium IX NGK BKR6EIX',
                        'part_type' => 'moteur',
                        'manufacturer' => 'NGK',
                        'oem_reference' => 'NGK-6418',
                        'compatible_brands' => json_encode(['Toyota', 'Honda', 'Nissan', 'Hyundai']),
                        'compatible_models' => 'Yaris, Corolla, Civic, Elantra',
                        'condition' => 'neuf',
                        'price_fcfa' => 24000,
                        'quantity' => 30,
                        'city' => 'Douala',
                        'neighborhood' => 'Deido',
                        'contact_phone' => '+237 699 45 12 80',
                        'description' => 'Allumage optimal et réduction de la consommation de carburant.',
                        'image_url' => 'https://images.unsplash.com/photo-1530046339160-ce3e530c7d2f?auto=format&fit=crop&w=700&q=80',
                        'is_featured' => false,
                    ],
                    [
                        'title' => 'Amortisseurs arrière Monroe Adventure 4x4',
                        'part_type' => 'suspension',
                        'manufacturer' => 'Monroe',
                        'oem_reference' => 'D8024-MON',
                        'compatible_brands' => json_encode(['Toyota', 'Ford', 'Mitsubishi']),
                        'compatible_models' => 'Land Cruiser, Hilux, Ranger, L200',
                        'condition' => 'neuf',
                        'price_fcfa' => 108000,
                        'quantity' => 6,
                        'city' => 'Garoua',
                        'neighborhood' => 'Plateau',
                        'contact_phone' => '+237 678 11 22 33',
                        'description' => 'Conçus pour charges lourdes et pistes difficiles.',
                        'image_url' => 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=700&q=80',
                        'is_featured' => false,
                    ],
                    [
                        'title' => 'Pare-chocs avant complet Toyota RAV4 2019–2023 (OEM)',
                        'part_type' => 'carrosserie',
                        'manufacturer' => 'Origine OEM',
                        'oem_reference' => '52119-0R919',
                        'compatible_brands' => json_encode(['Toyota']),
                        'compatible_models' => 'RAV4 XA50 (2019-2023)',
                        'condition' => 'neuf',
                        'price_fcfa' => 195000,
                        'quantity' => 2,
                        'city' => 'Douala',
                        'neighborhood' => 'Ndokotti',
                        'contact_phone' => '+237 699 45 12 80',
                        'description' => 'Pare-chocs prêt à peindre avec grilles et supports.',
                        'image_url' => 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=700&q=80',
                        'is_featured' => true,
                    ],
                    [
                        'title' => 'Disques de frein ventilés Bosch BD1240 (paire)',
                        'part_type' => 'freinage',
                        'manufacturer' => 'Bosch',
                        'oem_reference' => '0986479240',
                        'compatible_brands' => json_encode(['Mercedes-Benz', 'BMW', 'Audi']),
                        'compatible_models' => 'ML, X5, Q7',
                        'condition' => 'neuf',
                        'price_fcfa' => 78000,
                        'quantity' => 7,
                        'city' => 'Yaoundé',
                        'neighborhood' => 'Nlongkak',
                        'contact_phone' => '+237 655 88 99 10',
                        'description' => 'Disques revêtus anti-corrosion haute endurance.',
                        'image_url' => 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=700&q=80',
                        'is_featured' => false,
                    ],
                    [
                        'title' => 'Phare avant LED droit Mercedes Classe C W205',
                        'part_type' => 'eclairage',
                        'manufacturer' => 'Valeo',
                        'oem_reference' => 'A2059067403',
                        'compatible_brands' => json_encode(['Mercedes-Benz']),
                        'compatible_models' => 'Classe C W205 (2015-2020)',
                        'condition' => 'occasion',
                        'price_fcfa' => 240000,
                        'quantity' => 1,
                        'city' => 'Douala',
                        'neighborhood' => 'Bonapriso',
                        'contact_phone' => '+237 699 45 12 80',
                        'description' => 'Optique LED d’origine importée d’Europe, testée et fonctionnelle.',
                        'image_url' => 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=700&q=80',
                        'is_featured' => true,
                    ],
                ];

                foreach ($seedParts as $part) {
                    DB::table('spare_parts')->insert(array_merge($part, [
                        'user_id' => $ownerId,
                        'status' => 'active',
                        'views_count' => rand(12, 180),
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]));
                }
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('spare_parts');
    }
};
