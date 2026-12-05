<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            BrandAndModelSeeder::class,
            VehicleSeeder::class,
            GarageSeeder::class,
            AdminCmsSeeder::class,
            CatalogAndImagesSeeder::class,
        ]);
    }
}
