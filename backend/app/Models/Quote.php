<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Quote extends Model
{
    protected $fillable = [
        'quote_number',
        'author_id',
        'client_id',
        'park_vehicle_id',
        'constat_id',
        'is_standalone',
        'standalone_client_name',
        'standalone_client_phone',
        'standalone_vehicle_label',
        'title',
        'work_category',
        'status',
        'total_fcfa',
        'advance_paid_fcfa',
        'payment_status',
        'notes',
        'validated_at',
        'updated_count',
    ];

    protected function casts(): array
    {
        return [
            'is_standalone' => 'boolean',
            'total_fcfa' => 'integer',
            'advance_paid_fcfa' => 'integer',
            'updated_count' => 'integer',
            'validated_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Quote $quote) {
            if (empty($quote->quote_number)) {
                do {
                    $num = 'DEV-' . now()->format('Y') . '-' . strtoupper(Str::random(5));
                } while (static::where('quote_number', $num)->exists());

                $quote->quote_number = $num;
            }
        });
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(User::class, 'client_id');
    }

    public function parkVehicle(): BelongsTo
    {
        return $this->belongsTo(ParkVehicle::class);
    }

    public function constat(): BelongsTo
    {
        return $this->belongsTo(VehicleConstat::class, 'constat_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(QuoteItem::class);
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
