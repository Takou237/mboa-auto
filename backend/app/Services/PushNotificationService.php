<?php

namespace App\Services;

use App\Models\DeviceToken;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class PushNotificationService
{
    public function isConfigured(): bool
    {
        $projectId = (string) env('FIREBASE_PROJECT_ID', '');
        $credPath = (string) env('FIREBASE_CREDENTIALS', '');
        if ($projectId === '' || $credPath === '') {
            return false;
        }
        $resolved = str_starts_with($credPath, '/') ? $credPath : base_path($credPath);

        return is_file($resolved);
    }

    public function sendToUser(
        int $userId,
        string $title,
        string $body,
        array $data = [],
        string $channelId = 'park_alerts',
    ): int {
        if (! $this->isConfigured()) {
            return 0;
        }

        $tokens = DeviceToken::query()
            ->where('user_id', $userId)
            ->pluck('token')
            ->all();

        $sent = 0;
        foreach ($tokens as $token) {
            if ($this->sendToToken($token, $title, $body, $data, $channelId)) {
                $sent++;
            }
        }

        return $sent;
    }

    public function sendToToken(
        string $fcmToken,
        string $title,
        string $body,
        array $data = [],
        string $channelId = 'park_alerts',
    ): bool {
        $accessToken = $this->getAccessToken();
        $projectId = (string) env('FIREBASE_PROJECT_ID', '');
        if (! $accessToken || $projectId === '') {
            return false;
        }

        $stringData = [];
        foreach ($data as $k => $v) {
            $stringData[(string) $k] = is_scalar($v) ? (string) $v : json_encode($v);
        }

        $payload = [
            'message' => [
                'token' => $fcmToken,
                'notification' => [
                    'title' => $title,
                    'body' => $body,
                ],
                'data' => $stringData,
                'android' => [
                    'priority' => $channelId === 'park_alerts' ? 'HIGH' : 'NORMAL',
                    'notification' => [
                        'channel_id' => $channelId,
                        'sound' => 'default',
                    ],
                ],
                'apns' => [
                    'payload' => [
                        'aps' => [
                            'sound' => 'default',
                        ],
                    ],
                ],
            ],
        ];

        try {
            $res = Http::withToken($accessToken)
                ->timeout(8)
                ->post("https://fcm.googleapis.com/v1/projects/{$projectId}/messages:send", $payload);

            if ($res->successful()) {
                return true;
            }

            if (in_array($res->status(), [404, 410], true)) {
                DeviceToken::where('token', $fcmToken)->delete();
            } else {
                Log::warning('FCM send failed', ['status' => $res->status(), 'body' => $res->body()]);
            }
        } catch (\Throwable $e) {
            Log::warning('FCM exception', ['error' => $e->getMessage()]);
        }

        return false;
    }

    private function getAccessToken(): ?string
    {
        return Cache::remember('fcm_oauth_access_token', 3000, function () {
            $credPath = (string) env('FIREBASE_CREDENTIALS', '');
            $resolved = str_starts_with($credPath, '/') ? $credPath : base_path($credPath);
            if (! is_file($resolved)) {
                return null;
            }

            $json = json_decode((string) file_get_contents($resolved), true);
            $clientEmail = $json['client_email'] ?? null;
            $privateKey = $json['private_key'] ?? null;
            if (! $clientEmail || ! $privateKey) {
                return null;
            }

            $now = time();
            $header = $this->base64UrlEncode(json_encode(['alg' => 'RS256', 'typ' => 'JWT']));
            $claims = $this->base64UrlEncode(json_encode([
                'iss' => $clientEmail,
                'scope' => 'https://www.googleapis.com/auth/firebase.messaging',
                'aud' => 'https://oauth2.googleapis.com/token',
                'iat' => $now,
                'exp' => $now + 3600,
            ]));

            $signature = '';
            $ok = openssl_sign("{$header}.{$claims}", $signature, $privateKey, OPENSSL_ALGO_SHA256);
            if (! $ok) {
                return null;
            }

            $jwt = "{$header}.{$claims}." . $this->base64UrlEncode($signature);
            $resp = Http::asForm()->timeout(8)->post('https://oauth2.googleapis.com/token', [
                'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
                'assertion' => $jwt,
            ]);

            if (! $resp->successful()) {
                return null;
            }

            return $resp->json('access_token');
        });
    }

    private function base64UrlEncode(string $data): string
    {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }
}
