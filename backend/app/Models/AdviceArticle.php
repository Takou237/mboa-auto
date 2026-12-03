<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AdviceArticle extends Model
{
    protected $fillable = [
        'category',
        'title',
        'summary',
        'content',
        'is_published',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'is_published' => 'boolean',
            'sort_order' => 'integer',
        ];
    }
}
