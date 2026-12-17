<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class VehicleModel extends Model
{
    protected $guarded = [];

    public function make(): BelongsTo { return $this->belongsTo(VehicleMake::class, 'make_id'); }

    public function products(): BelongsToMany
    {
        return $this->belongsToMany(Product::class, 'vehicle_compatibilities')->withTimestamps();
    }

    public function label(): string
    {
        return trim("{$this->make?->name} {$this->model_name}".($this->engine ? " · {$this->engine}" : ''));
    }
}
