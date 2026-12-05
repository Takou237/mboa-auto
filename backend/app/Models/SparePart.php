<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SparePart extends Model
{
    protected $fillable = [
        'user_id',
        'title',
        'part_type',
        'vehicle_category',
        'manufacturer',
        'oem_reference',
        'compatible_brands',
        'compatible_models',
        'condition',
        'price_fcfa',
        'quantity',
        'city',
        'neighborhood',
        'contact_phone',
        'description',
        'image_url',
        'is_featured',
        'status',
        'views_count',
    ];

    protected function casts(): array
    {
        return [
            'compatible_brands' => 'array',
            'is_featured' => 'boolean',
            'price_fcfa' => 'integer',
            'quantity' => 'integer',
            'views_count' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
