<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class QuoteItem extends Model
{
    protected $fillable = [
        'quote_id',
        'designation',
        'item_type',
        'work_category',
        'quantity',
        'unit_price_fcfa',
        'total_price_fcfa',
        'is_part_replaced',
    ];

    protected function casts(): array
    {
        return [
            'quantity' => 'integer',
            'unit_price_fcfa' => 'integer',
            'total_price_fcfa' => 'integer',
            'is_part_replaced' => 'boolean',
        ];
    }

    public function quote(): BelongsTo
    {
        return $this->belongsTo(Quote::class);
    }
}
