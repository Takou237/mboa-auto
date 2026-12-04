<?php

use App\Models\HomeCard;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Ensure no duplicate home_cards exist.
        $keepIds = DB::table('home_cards')
            ->selectRaw('MIN(id) as id')
            ->groupBy('section', 'title_fr')
            ->pluck('id')
            ->all();

        if ($keepIds !== []) {
            DB::table('home_cards')->whereNotIn('id', $keepIds)->delete();
        }

        // Remove Motos à essence and Motos électriques, restore E-Bikes and keep Motos.
        HomeCard::where('section', 'selected_category')
            ->whereIn('title_fr', ['Motos à essence', 'Motos électriques'])
            ->delete();

        HomeCard::firstOrCreate(
            ['section' => 'selected_category', 'title_fr' => 'E-Bikes'],
            [
                'title_en' => 'E-Bikes',
                'subtitle_fr' => 'Plus de mouvement',
                'subtitle_en' => 'More movement',
                'query_url' => '/recherche?vehicle_type=moto&ev=1',
                'image_url' => 'https://images.unsplash.com/photo-1571068316344-75bc76f77890?auto=format&fit=crop&w=500&q=75',
                'tint_class' => 'bg-[#1D2B53]',
                'icon_name' => 'Plug',
                'sort_order' => 5,
                'is_active' => true,
            ]
        );

        HomeCard::firstOrCreate(
            ['section' => 'selected_category', 'title_fr' => 'Motos'],
            [
                'title_en' => 'Motorbikes',
                'subtitle_fr' => 'Ressentir la liberté',
                'subtitle_en' => 'Feel the freedom',
                'query_url' => '/recherche?vehicle_type=moto',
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
