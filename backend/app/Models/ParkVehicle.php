<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class ParkVehicle extends Model
{
    protected $fillable = [
        'user_id',
        'vehicle_code',
        'brand_name',
        'model_name',
        'plate_number',
        'year',
        'mileage_km',
        'fuel_type',
        'transmission',
        'color',
        'vin',
        'photo_path',
        'insurance_expires_at',
        'technical_visit_expires_at',
        'vignette_expires_at',
        'next_oil_change_date',
        'next_oil_change_km',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'year' => 'integer',
            'mileage_km' => 'integer',
            'next_oil_change_km' => 'integer',
            'insurance_expires_at' => 'date:Y-m-d',
            'technical_visit_expires_at' => 'date:Y-m-d',
            'vignette_expires_at' => 'date:Y-m-d',
            'next_oil_change_date' => 'date:Y-m-d',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (ParkVehicle $vehicle) {
            if (empty($vehicle->vehicle_code)) {
                do {
                    $code = 'VEH-' . strtoupper(Str::random(6));
                } while (static::where('vehicle_code', $code)->exists());

                $vehicle->vehicle_code = $code;
            }
        });
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function constats(): HasMany
    {
        return $this->hasMany(VehicleConstat::class);
    }

    public function quotes(): HasMany
    {
        return $this->hasMany(Quote::class);
    }

    public function workOrders(): HasMany
    {
        return $this->hasMany(WorkOrder::class);
    }

    public function expenses(): HasMany
    {
        return $this->hasMany(Expense::class);
    }
}
