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

        foreach ($vehicles as $vehicle) {
            foreach ($fields as $column => $docLabel) {
                $dateValue = $vehicle->{$column};
                if (! $dateValue) {
                    continue;
                }

                $expiryDate = Carbon::parse($dateValue)->startOfDay();
                $diffDays = (int) $today->diffInDays($expiryDate, false);

                if ($diffDays < 0 || $diffDays > 30) {
                    continue;
                }

                // 1) Palier J-30 (entre J-30 et J-8, une seule fois)
                if ($diffDays > 7) {
                    $uniqueKey = sprintf('expiry_1_month:%d:%s:%s', $vehicle->id, $column, $expiryDate->toDateString());
                    if (! UserNotification::where('unique_key', $uniqueKey)->exists()) {
                        UserNotification::create([
                            'user_id' => $vehicle->user_id,
                            'type' => 'expiry_1_month',
                            'title' => sprintf('%s — échéance dans 1 mois', $docLabel),
                            'body' => sprintf(
                                '%s pour votre %s %s (%s) expire le %s (dans %d jours).',
                                $docLabel,
                                $vehicle->brand_name,
                                $vehicle->model_name,
                                $vehicle->plate_number ?: $vehicle->vehicle_code,
                                $expiryDate->format('d/m/Y'),
                                $diffDays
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
                    continue;
                }

                // 2) Dernière semaine : alerte QUOTIDIENNE de J-7 jusqu'à J-0
                $dailyUniqueKey = sprintf(
                    'expiry_daily:%d:%s:%s:%s',
                    $vehicle->id,
                    $column,
                    $expiryDate->toDateString(),
                    $today->toDateString()
                );

                if (UserNotification::where('unique_key', $dailyUniqueKey)->exists()) {
                    continue;
                }

                $type = $diffDays <= 1 ? 'expiry_1_day' : 'expiry_1_week';
                $whenLabel = match ($diffDays) {
                    0 => "expire aujourd'hui !",
                    1 => 'expire demain (J-1) !',
                    default => "expire dans {$diffDays} jours (J-{$diffDays})",
                };

                UserNotification::create([
                    'user_id' => $vehicle->user_id,
                    'type' => $type,
                    'title' => sprintf('%s — %s', $docLabel, $whenLabel),
                    'body' => sprintf(
                        '%s pour votre %s %s (%s) %s (%s).',
                        $docLabel,
                        $vehicle->brand_name,
                        $vehicle->model_name,
                        $vehicle->plate_number ?: $vehicle->vehicle_code,
                        $diffDays === 0 ? "arrive à expiration aujourd'hui" : "expire le {$expiryDate->format('d/m/Y')}",
                        $diffDays === 0 ? 'J-0' : "dans {$diffDays} jour" . ($diffDays > 1 ? 's' : '')
                    ),
                    'data_json' => [
                        'park_vehicle_id' => $vehicle->id,
                        'field' => $column,
                        'days_left' => $diffDays,
                    ],
                    'unique_key' => $dailyUniqueKey,
                ]);
                $created++;
            }

            if ($vehicle->next_oil_change_km && $vehicle->mileage_km) {
                $remainingKm = (int) $vehicle->next_oil_change_km - (int) $vehicle->mileage_km;
                if ($remainingKm <= 500) {
                    $uniqueKey = sprintf('mileage_oil_change:%d:%d', $vehicle->id, $vehicle->next_oil_change_km);
                    if (! UserNotification::where('unique_key', $uniqueKey)->exists()) {
                        UserNotification::create([
                            'user_id' => $vehicle->user_id,
                            'type' => $remainingKm <= 0 ? 'expiry_1_day' : 'expiry_1_week',
                            'title' => $remainingKm <= 0 ? 'Vidange moteur dépassée !' : 'Vidange moteur bientôt due',
                            'body' => sprintf(
                                'Votre %s %s (%s) affiche %s km (vidange prévue à %s km).',
                                $vehicle->brand_name,
                                $vehicle->model_name,
                                $vehicle->plate_number ?: $vehicle->vehicle_code,
                                number_format($vehicle->mileage_km, 0, ',', ' '),
                                number_format($vehicle->next_oil_change_km, 0, ',', ' ')
                            ),
                            'data_json' => [
                                'park_vehicle_id' => $vehicle->id,
                                'remaining_km' => $remainingKm,
                            ],
                            'unique_key' => $uniqueKey,
                        ]);
                        $created++;
                    }
                }
            }
        }

        return $created;
    }
}
