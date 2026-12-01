<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class QuoteHeader extends Model
{
    protected $fillable = [
        'user_id',
        'company_name',
        'activity_label',
        'logo_path',
        'phone',
        'email',
        'address',
        'city',
        'tax_id',
        'footer_note',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
