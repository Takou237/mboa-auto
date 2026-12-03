<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HomeCard extends Model
{
    protected $fillable = [
        'section',
        'key_slug',
        'title_fr',
        'title_en',
        'subtitle_fr',
        'subtitle_en',
        'query_url',
        'image_url',
        'tint_class',
        'icon_name',
        'tags_fr',
        'tags_en',
        'sort_order',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'tags_fr' => 'array',
            'tags_en' => 'array',
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }
}
