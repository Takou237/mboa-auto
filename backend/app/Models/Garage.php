<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Garage extends Model
{
    protected $fillable = [
        'user_id',
        'name',
        'city',
        'address',
        'phone',
        'whatsapp_number',
        'description',
        'specialties',
        'vehicle_types',
        'photo_path',
        'opening_hours',
        'latitude',
        'longitude',
        'is_verified',
    ];

    protected $casts = [
        'specialties' => 'array',
        'vehicle_types' => 'array',
        'is_verified' => 'boolean',
        'latitude' => 'float',
        'longitude' => 'float',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
