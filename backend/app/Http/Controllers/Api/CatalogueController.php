<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\VehicleMake;
use App\Models\VehicleModel;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

class CatalogueController extends Controller
{
    /** Escapes LIKE wildcards typed by the visitor. */
    public static function like(string $term): string
    {
        return '%'.addcslashes($term, '%_\\').'%';
    }

    public static function withRatings(Builder $query): Builder
    {
        $published = fn ($q) => $q->where('is_published', true);

        return $query->withAvg(['reviews as rating_avg' => $published], 'rating')
            ->withCount(['reviews as reviews_count' => $published]);
    }

    public function index(Request $request)
    {
        $data = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'category' => ['nullable', 'string', 'max:140'],
            'brand' => ['nullable', 'string', 'max:140'],
            'make_id' => ['nullable', 'integer'],
            'model_id' => ['nullable', 'integer'],
            'oem' => ['nullable', 'string', 'max:120'],
            'min_price' => ['nullable', 'numeric', 'min:0'],
            'max_price' => ['nullable', 'numeric', 'min:0'],
            'in_stock' => ['nullable', 'boolean'],
            'best_seller' => ['nullable', 'boolean'],
            'on_sale' => ['nullable', 'boolean'],
            'sort' => ['nullable', 'in:newest,price_asc,price_desc,name,best_sellers,rating'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);

        $query = self::withRatings(Product::query()->active()->with(['category', 'brand', 'images']));

        if (! empty($data['q'])) {
            $like = self::like($data['q']);
            $query->where(fn ($q) => $q->where('name', 'like', $like)->orWhere('sku', 'like', $like)
                ->orWhere('oem_number', 'like', $like)->orWhere('headline', 'like', $like)
                ->orWhereHas('brand', fn ($b) => $b->where('name', 'like', $like)));
        }
        if (! empty($data['category'])) {
            $query->whereHas('category', fn ($q) => $q->where('slug', $data['category']));
        }
        if (! empty($data['brand'])) {
            $query->whereHas('brand', fn ($q) => $q->where('slug', $data['brand']));
        }
        if (! empty($data['oem'])) {
            $query->where('oem_number', 'like', self::like($data['oem']));
        }
        if (! empty($data['model_id'])) {
            $query->whereHas('vehicleModels', fn ($q) => $q->where('vehicle_models.id', $data['model_id']));
        } elseif (! empty($data['make_id'])) {
            $query->whereHas('vehicleModels', fn ($q) => $q->where('make_id', $data['make_id']));
        }
        if (isset($data['min_price'])) {
            $query->where('price', '>=', $data['min_price']);
        }
        if (isset($data['max_price'])) {
            $query->where('price', '<=', $data['max_price']);
        }
        if ($request->boolean('in_stock')) {
            $query->where('stock_quantity', '>', 0);
        }
        if ($request->boolean('on_sale')) {
            $query->whereNotNull('old_price');
        }
        if ($request->boolean('best_seller')) {
            $query->where('is_best_seller', true);
        }

        match ($data['sort'] ?? 'newest') {
            'price_asc' => $query->orderBy('price'),
            'price_desc' => $query->orderByDesc('price'),
            'name' => $query->orderBy('name'),
            'best_sellers' => $query->orderByDesc('is_best_seller')->orderByDesc('id'),
            'rating' => $query->orderByDesc('rating_avg')->orderByDesc('id'),
            default => $query->orderByDesc('id'),
        };

        return ProductResource::collection($query->paginate($data['per_page'] ?? 12)->withQueryString());
    }

    public function show(string $slug)
    {
        $product = self::withRatings(Product::query()->active()
            ->with(['category', 'brand', 'images', 'vehicleModels.make']))
            ->where('slug', $slug)->firstOrFail();

        return new ProductResource($product);
    }

    /** "Does this part fit my car?" */
    public function compatibility(Request $request, string $slug)
    {
        $data = $request->validate(['model_id' => ['required', 'integer', 'exists:vehicle_models,id']]);
        $product = Product::query()->active()->where('slug', $slug)->firstOrFail();
        $model = VehicleModel::with('make')->findOrFail($data['model_id']);

        return response()->json([
            'compatible' => $product->vehicleModels()->where('vehicle_models.id', $model->id)->exists(),
            'vehicle' => $model->label(),
        ]);
    }

    public function categories()
    {
        return response()->json(['data' => Category::query()->orderBy('sort_order')->orderBy('name')
            ->withCount(['products as products_count' => fn ($q) => $q->where('status', true)])
            ->get(['id', 'name', 'slug', 'description'])]);
    }

    public function brands()
    {
        return response()->json(['data' => Brand::query()->orderBy('name')
            ->withCount(['products as products_count' => fn ($q) => $q->where('status', true)])
            ->get(['id', 'name', 'slug', 'logo'])]);
    }

    public function vehicles()
    {
        return response()->json(['data' => VehicleMake::query()->orderBy('name')->with(['models' => fn ($q) => $q->orderBy('model_name')->orderBy('year_from')])->get()
            ->map(fn ($make) => [
                'id' => $make->id, 'name' => $make->name,
                'models' => $make->models->map(fn ($m) => [
                    'id' => $m->id, 'model_name' => $m->model_name, 'engine' => $m->engine,
                    'year_from' => $m->year_from, 'year_to' => $m->year_to,
                    'label' => trim($m->model_name.($m->engine ? " · {$m->engine}" : '')." ({$m->year_from}".($m->year_to ? "–{$m->year_to}" : '+').')'),
                ])->values(),
            ])]);
    }
}
