<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Expense extends Model
{
    protected $fillable = [
        'user_id',
        'park_vehicle_id',
        'quote_id',
        'category',
        'title',
        'amount_fcfa',
        'liters',
        'odometer_km',
        'expense_date',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'amount_fcfa' => 'integer',
            'liters' => 'float',
            'odometer_km' => 'integer',
            'expense_date' => 'date:Y-m-d',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function parkVehicle(): BelongsTo
    {
        return $this->belongsTo(ParkVehicle::class);
    }

    public function quote(): BelongsTo
    {
        return $this->belongsTo(Quote::class);
    }
}
