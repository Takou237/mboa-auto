<?php

use App\Models\HomeCard;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Remove duplicate home_cards created by concurrent initial seeding.
        $keepIds = DB::table('home_cards')
            ->selectRaw('MIN(id) as id')
            ->groupBy('section', 'title_fr')
            ->pluck('id')
            ->all();

        if ($keepIds !== []) {
            DB::table('home_cards')->whereNotIn('id', $keepIds)->delete();
        }

        // Replace E-Bikes card with Motos électriques if present, and ensure Motos à essence exists.
        $ebike = HomeCard::where('section', 'selected_category')
            ->where('title_fr', 'E-Bikes')
            ->first();

        if ($ebike) {
            $ebike->update([
                'title_fr' => 'Motos électriques',
                'title_en' => 'Electric Motorbikes',
                'subtitle_fr' => 'Zéro émission',
                'subtitle_en' => 'Zero emission',
                'query_url' => '/recherche?vehicle_type=moto&fuel_type=electrique',
                'icon_name' => 'Plug',
            ]);
        } else {
            HomeCard::firstOrCreate(
                ['section' => 'selected_category', 'title_fr' => 'Motos électriques'],
                [
                    'title_en' => 'Electric Motorbikes',
                    'subtitle_fr' => 'Zéro émission',
                    'subtitle_en' => 'Zero emission',
                    'query_url' => '/recherche?vehicle_type=moto&fuel_type=electrique',
                    'image_url' => 'https://images.unsplash.com/photo-1571068316344-75bc76f77890?auto=format&fit=crop&w=500&q=75',
                    'tint_class' => 'bg-[#1D2B53]',
                    'icon_name' => 'Plug',
                    'sort_order' => 5,
                    'is_active' => true,
                ]
            );
        }

        HomeCard::firstOrCreate(
            ['section' => 'selected_category', 'title_fr' => 'Motos à essence'],
            [
                'title_en' => 'Petrol Motorbikes',
                'subtitle_fr' => 'Thermiques & Sport',
                'subtitle_en' => 'Petrol & Sport',
                'query_url' => '/recherche?vehicle_type=moto&fuel_type=essence',
                'image_url' => 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=500&q=75',
                'tint_class' => 'bg-[#131418]',
                'icon_name' => 'Bike',
                'sort_order' => 6,
                'is_active' => true,
            ]
        );
    }

    public function down(): void
    {
        //
    }
};
