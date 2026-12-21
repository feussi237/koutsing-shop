<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProductImage extends Model
{
    protected $guarded = [];

    public function product(): BelongsTo { return $this->belongsTo(Product::class); }

    /**
     * Absolute URLs and frontend paths ("/assets/...") are returned untouched. Uploads are returned as a
     * relative "/storage/..." path so they never depend on APP_URL being right (the frontend resolves it).
     */
    public function url(): string
    {
        $path = $this->image_url;

        return (str_starts_with($path, 'http') || str_starts_with($path, '/')) ? $path : '/storage/'.ltrim($path, '/');
    }
}
