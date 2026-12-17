<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class ProductImage extends Model
{
    protected $guarded = [];

    public function product(): BelongsTo { return $this->belongsTo(Product::class); }

    /** Absolute URLs and frontend paths ("/assets/...") are returned untouched; uploads use the public disk. */
    public function url(): string
    {
        $path = $this->image_url;

        return (str_starts_with($path, 'http') || str_starts_with($path, '/')) ? $path : Storage::disk('public')->url($path);
    }
}
