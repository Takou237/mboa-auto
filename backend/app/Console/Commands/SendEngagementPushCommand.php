<?php

namespace App\Console\Commands;

use App\Models\DeviceToken;
use App\Models\Vehicle;
use App\Services\PushNotificationService;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;

class SendEngagementPushCommand extends Command
{
    protected $signature = 'app:send-engagement-push {--force : Ignorer le délai de 36h}';

    protected $description = 'Envoie une notification push d\'encouragement toutes les 36 heures aux utilisateurs.';

    public function handle(PushNotificationService $push): int
    {
        $lastSent = Cache::get('engagement_push_last_sent_at');
        if (! $this->option('force') && $lastSent) {
            $hoursSince = Carbon::parse($lastSent)->diffInHours(now());
            if ($hoursSince < 36) {
                $this->info("Dernier envoi il y a {$hoursSince}h (< 36h). Ignoré.");

                return self::SUCCESS;
            }
        }

        if (! $push->isConfigured()) {
            $this->warn('Firebase FCM non configuré (FIREBASE_PROJECT_ID / FIREBASE_CREDENTIALS).');

            return self::SUCCESS;
        }

        $activeCount = Vehicle::where('status', 'active')->count();
        $messages = [
            [
                'title' => 'Trouvez votre prochain véhicule sur MboaAuto',
                'body' => sprintf(
                    '%d véhicules disponibles à l\'achat ou en location au Cameroun. Jetez un œil aux dernières offres !',
                    $activeCount
                ),
            ],
            [
                'title' => 'Nouvelles arrivées Auto & Moto',
                'body' => 'De nouvelles annonces vérifiées viennent d\'être publiées près de chez vous sur MboaAuto.',
            ],
            [
                'title' => 'Besoin d\'un véhicule ou d\'une pièce ?',
                'body' => 'Comparez les meilleurs prix Auto, Moto, Pièces et Garages partenaires sur MboaAuto.',
            ],
        ];

        $pick = $messages[(int) floor(now()->timestamp / (36 * 3600)) % count($messages)];

        $tokens = DeviceToken::query()
            ->where('engagement_enabled', true)
            ->pluck('token')
            ->all();

        $sent = 0;
        foreach ($tokens as $token) {
            if ($push->sendToToken($token, $pick['title'], $pick['body'], ['type' => 'engagement'], 'engagement')) {
                $sent++;
            }
        }

        Cache::forever('engagement_push_last_sent_at', now()->toIso8601String());
        $this->info("{$sent} notification(s) d'encouragement envoyée(s).");

        return self::SUCCESS;
    }
}
