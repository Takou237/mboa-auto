<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class GarageAppointment extends Model
{
    protected $fillable = [
        'garage_id',
        'client_id',
        'park_vehicle_id',
        'specialty',
        'preferred_date',
        'message',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'preferred_date' => 'datetime',
        ];
    }

    public function garage(): BelongsTo
    {
        return $this->belongsTo(User::class, 'garage_id');
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(User::class, 'client_id');
    }

    public function parkVehicle(): BelongsTo
    {
        return $this->belongsTo(ParkVehicle::class);
    }
}
