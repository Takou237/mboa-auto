<?php

namespace App\Console\Commands;

use App\Models\ParkVehicle;
use App\Models\UserNotification;
use Carbon\Carbon;
use Illuminate\Console\Command;

class CheckVehicleAlertsCommand extends Command
{
    protected $signature = 'app:check-vehicle-alerts';

    protected $description = 'Génère les alertes d\'échéance (1 mois, 1 semaine, 1 jour avant) pour les véhicules du parc.';

    public function handle(): int
    {
        $count = static::generateAlerts();
        $this->info("{$count} alerte(s) générée(s).");

        return self::SUCCESS;
    }

    public static function generateForUser(int $userId): int
    {
        return static::generateAlerts($userId);
    }

    public static function generateAlerts(?int $userId = null): int
    {
        $today = Carbon::today();
        $query = ParkVehicle::query();
        if ($userId !== null) {
            $query->where('user_id', $userId);
        }

        $vehicles = $query->get();
        $created = 0;

        $fields = [
            'insurance_expires_at' => 'Assurance automobile',
            'technical_visit_expires_at' => 'Visite technique',
            'vignette_expires_at' => 'Vignette automobile',
            'next_oil_change_date' => 'Vidange moteur',
        ];

        $thresholds = [
            ['days' => 30, 'type' => 'expiry_1_month', 'label' => 'dans 1 mois'],
            ['days' => 7, 'type' => 'expiry_1_week', 'label' => 'dans 1 semaine'],
            ['days' => 1, 'type' => 'expiry_1_day', 'label' => 'demain (1 jour)'],
        ];

        foreach ($vehicles as $vehicle) {
            foreach ($fields as $column => $docLabel) {
                $dateValue = $vehicle->{$column};
                if (! $dateValue) {
                    continue;
                }

                $expiryDate = Carbon::parse($dateValue)->startOfDay();
                $diffDays = (int) $today->diffInDays($expiryDate, false);

                if ($diffDays < 0) {
                    continue;
                }

                foreach ($thresholds as $t) {
                    // Trigger when remaining days is <= threshold and > next smaller threshold (or exact match)
                    $matches = match ($t['days']) {
                        30 => $diffDays <= 30 && $diffDays > 7,
                        7 => $diffDays <= 7 && $diffDays > 1,
                        1 => $diffDays <= 1 && $diffDays >= 0,
                        default => false,
                    };

                    if (! $matches) {
                        continue;
                    }

                    $uniqueKey = sprintf(
                        '%s:%d:%s:%s',
                        $t['type'],
                        $vehicle->id,
                        $column,
                        $expiryDate->toDateString()
                    );

                    if (UserNotification::where('unique_key', $uniqueKey)->exists()) {
                        continue;
                    }

                    UserNotification::create([
                        'user_id' => $vehicle->user_id,
                        'type' => $t['type'],
                        'title' => sprintf('%s — échéance %s', $docLabel, $t['label']),
                        'body' => sprintf(
                            '%s pour votre %s %s (%s) expire le %s (dans %d jour%s).',
                            $docLabel,
                            $vehicle->brand_name,
                            $vehicle->model_name,
                            $vehicle->plate_number ?: $vehicle->vehicle_code,
                            $expiryDate->format('d/m/Y'),
                            $diffDays,
                            $diffDays > 1 ? 's' : ''
                        ),
                        'data_json' => [
                            'park_vehicle_id' => $vehicle->id,
                            'field' => $column,
                            'days_left' => $diffDays,
                        ],
                        'unique_key' => $uniqueKey,
                    ]);
                    $created++;
                }
            }
        }

        return $created;
    }
}
