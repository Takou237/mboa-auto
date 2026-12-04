<?php

namespace App\Providers;

use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleImage;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        if (app()->environment('production') && ! app()->runningInConsole()) {
            $marker = sys_get_temp_dir().'/.mboa_seeded_v3';
            if (! file_exists($marker)) {
                try {
                    if (Schema::hasTable('vehicles') && Vehicle::count() < 73) {
                        Artisan::call('db:seed', ['--force' => true]);
                    }
                    if (Schema::hasTable('users') && ! User::where('is_admin', true)->exists()) {
                        Artisan::call('db:seed', ['--class' => 'AdminCmsSeeder', '--force' => true]);
                    }
                    @touch($marker);
                } catch (\Throwable $e) {
                    report($e);
                }
            }

            $mediaMarker = sys_get_temp_dir().'/.mboa_media_v1';
            if (! file_exists($mediaMarker)) {
                try {
                    $this->syncSeededVehicleImages();
                    @touch($mediaMarker);
                } catch (\Throwable $e) {
                    report($e);
                }
            }
        }
    }

    /**
     * Download seeded vehicle images from GitHub if missing on ephemeral container storage.
     */
    private function syncSeededVehicleImages(): void
    {
        if (! file_exists(public_path('storage'))) {
            @symlink(storage_path('app/public'), public_path('storage'));
        }

        $targetDir = storage_path('app/public/vehicles');
        if (! is_dir($targetDir)) {
            @mkdir($targetDir, 0755, true);
        }

        if (! Schema::hasTable('vehicle_images')) {
            return;
        }

        $paths = VehicleImage::where('path', 'like', '/storage/vehicles/%')
            ->pluck('path')
            ->unique()
            ->values();

        $missing = [];
        foreach ($paths as $path) {
            $filename = basename($path);
            if ($filename !== '' && ! file_exists($targetDir.'/'.$filename)) {
                $missing[] = $filename;
            }
        }

        if ($missing === []) {
            return;
        }

        $baseUrl = 'https://raw.githubusercontent.com/Takou237/mboa-auto/main/backend/storage/app/public/vehicles/';
        foreach (array_chunk($missing, 20) as $chunk) {
            $mh = curl_multi_init();
            $handles = [];
            foreach ($chunk as $filename) {
                $ch = curl_init($baseUrl.rawurlencode($filename));
                curl_setopt_array($ch, [
                    CURLOPT_RETURNTRANSFER => true,
                    CURLOPT_FOLLOWLOCATION => true,
                    CURLOPT_TIMEOUT => 20,
                    CURLOPT_CONNECTTIMEOUT => 10,
                ]);
                curl_multi_add_handle($mh, $ch);
                $handles[$filename] = $ch;
            }

            do {
                $status = curl_multi_exec($mh, $active);
                if ($active) {
                    curl_multi_select($mh, 1.0);
                }
            } while ($active && $status === CURLM_OK);

            foreach ($handles as $filename => $ch) {
                $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
                $body = curl_multi_getcontent($ch);
                if ($httpCode === 200 && is_string($body) && $body !== '') {
                    @file_put_contents($targetDir.'/'.$filename, $body);
                }
                curl_multi_remove_handle($mh, $ch);
                curl_close($ch);
            }
            curl_multi_close($mh);
        }
    }
}
