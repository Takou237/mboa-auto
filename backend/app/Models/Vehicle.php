<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Vehicle extends Model
{
    protected $fillable = [
        'user_id',
        'park_vehicle_id',
        'brand_id',
        'car_model_id',
        'vehicle_type',
        'listing_type',
        'title',
        'description',
        'price_fcfa',
        'rent_period',
        'price_rating',
        'year',
        'mileage_km',
        'fuel_type',
        'transmission',
        'body_type',
        'power_hp',
        'color',
        'condition',
        'city',
        'neighborhood',
        'features',
        'status',
        'seller_type',
        'price_type',
        'first_registration_month',
        'doors',
        'seats',
        'youtube_url',
        'vehicle_details_json',
        'equipment_details_json',
        'contact_details_json',
        'completed_steps_json',
        'is_featured',
        'has_verified_history',
        'views_count',
    ];

    protected function casts(): array
    {
        return [
            'price_fcfa' => 'integer',
            'year' => 'integer',
            'first_registration_month' => 'integer',
            'seats' => 'integer',
            'mileage_km' => 'integer',
            'power_hp' => 'integer',
            'features' => 'array',
            'vehicle_details_json' => 'array',
            'equipment_details_json' => 'array',
            'contact_details_json' => 'array',
            'completed_steps_json' => 'array',
            'is_featured' => 'boolean',
            'has_verified_history' => 'boolean',
            'views_count' => 'integer',
        ];
    }

    public function parkVehicle(): BelongsTo
    {
        return $this->belongsTo(ParkVehicle::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function brand(): BelongsTo
    {
        return $this->belongsTo(Brand::class);
    }

    public function carModel(): BelongsTo
    {
        return $this->belongsTo(CarModel::class);
    }

    public function images(): HasMany
    {
        return $this->hasMany(VehicleImage::class)->orderBy('sort_order');
    }

    public function favorites(): HasMany
    {
        return $this->hasMany(Favorite::class);
    }

    public function inquiries(): HasMany
    {
        return $this->hasMany(Inquiry::class);
    }
}
