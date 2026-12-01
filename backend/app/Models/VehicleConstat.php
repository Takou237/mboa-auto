<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VehicleConstat extends Model
{
    protected $fillable = [
        'park_vehicle_id',
        'author_id',
        'type',
        'title',
        'description',
        'audio_path',
        'audio_duration_sec',
        'mileage_at_constat',
        'constat_date',
        'attachments_json',
    ];

    protected function casts(): array
    {
        return [
            'audio_duration_sec' => 'integer',
            'mileage_at_constat' => 'integer',
            'constat_date' => 'date:Y-m-d',
            'attachments_json' => 'array',
        ];
    }

    public function parkVehicle(): BelongsTo
    {
        return $this->belongsTo(ParkVehicle::class);
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }
}
