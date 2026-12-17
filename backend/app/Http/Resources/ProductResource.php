<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Product */
class ProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $images = $this->relationLoaded('images') ? $this->images->map->url()->values() : collect();

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'detail' => $this->detail,
            'sku' => $this->sku,
            'oem_number' => $this->oem_number,
            'ean' => $this->ean,
            'headline' => $this->headline,
            'description' => $this->description,
            'specifications' => $this->specifications ?? [],
            'price' => (float) $this->price,
            'old_price' => $this->old_price !== null ? (float) $this->old_price : null,
            'is_best_seller' => $this->is_best_seller,
            'in_stock' => $this->stock_quantity > 0,
            'stock_quantity' => $this->stock_quantity,
            'is_low_stock' => $this->stock_quantity > 0 && $this->isLowStock(),
            'image' => $images->first(),
            'images' => $images,
            'category' => $this->whenLoaded('category', fn () => ['id' => $this->category->id, 'name' => $this->category->name, 'slug' => $this->category->slug]),
            'brand' => $this->whenLoaded('brand', fn () => ['id' => $this->brand->id, 'name' => $this->brand->name, 'slug' => $this->brand->slug]),
            'rating' => isset($this->rating_avg) ? round((float) $this->rating_avg, 1) : null,
            'reviews_count' => (int) ($this->reviews_count ?? 0),
            'compatible_vehicles' => $this->whenLoaded('vehicleModels', fn () => $this->vehicleModels->map(fn ($m) => [
                'id' => $m->id, 'make' => $m->make?->name, 'model' => $m->model_name, 'engine' => $m->engine,
                'year_from' => $m->year_from, 'year_to' => $m->year_to, 'label' => $m->label(),
            ])->values()),
        ];
    }
}
