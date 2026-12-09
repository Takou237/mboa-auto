<?php

namespace App\Models;

use App\Services\PushNotificationService;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserNotification extends Model
{
    protected static function booted(): void
    {
        static::created(function (UserNotification $notification) {
            try {
                app(PushNotificationService::class)->sendToUser(
                    $notification->user_id,
                    $notification->title,
                    $notification->body,
                    array_merge($notification->data_json ?? [], [
                        'notification_id' => $notification->id,
                        'type' => $notification->type,
                    ]),
                    'park_alerts',
                );
            } catch (\Throwable) {
                // Ne jamais bloquer la création d'alerte en base si le push échoue
            }
        });
    }
    protected $fillable = [
        'user_id',
        'type',
        'title',
        'body',
        'data_json',
        'read_at',
        'unique_key',
    ];

    protected function casts(): array
    {
        return [
            'data_json' => 'array',
            'read_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
