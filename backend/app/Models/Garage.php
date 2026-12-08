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
        'photo_path',
        'opening_hours',
        'is_verified',
    ];

    protected $casts = [
        'specialties' => 'array',
        'is_verified' => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
