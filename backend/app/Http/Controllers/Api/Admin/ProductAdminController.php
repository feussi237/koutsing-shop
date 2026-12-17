<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\MovementType;
use App\Exceptions\ApiException;
use App\Http\Controllers\Api\CatalogueController;
use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\StockMovement;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ProductAdminController extends Controller
{
    private function rules(?Product $product = null): array
    {
        $req = $product ? 'sometimes' : 'required';

        return [
            'category_id' => [$req, 'integer', 'exists:categories,id'],
            'brand_id' => [$req, 'integer', 'exists:brands,id'],
            'supplier_id' => ['nullable', 'integer', 'exists:suppliers,id'],
            'name' => [$req, 'string', 'max:190'],
            'slug' => ['sometimes', 'string', 'max:210', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/', Rule::unique('products', 'slug')->ignore($product?->id)],
            'detail' => ['nullable', 'string', 'max:120'],
            'sku' => [$req, 'string', 'max:80', Rule::unique('products', 'sku')->ignore($product?->id)],
            'oem_number' => ['nullable', 'string', 'max:120'],
            'ean' => ['nullable', 'string', 'max:20'],
            'headline' => ['nullable', 'string', 'max:190'],
            'description' => ['nullable', 'string', 'max:10000'],
            'specifications' => ['nullable', 'array', 'max:40'],
            'specifications.*.label' => ['required_with:specifications', 'string', 'max:120'],
            'specifications.*.value' => ['required_with:specifications', 'string', 'max:255'],
            'price' => [$req, 'numeric', 'min:0', 'max:999999999'],
            'old_price' => ['nullable', 'numeric', 'min:0', 'gt:price'],
            'stock_quantity' => ['sometimes', 'integer', 'min:0', 'max:1000000'],
            'low_stock_threshold' => ['sometimes', 'integer', 'min:0', 'max:100000'],
            'is_best_seller' => ['sometimes', 'boolean'],
            'status' => ['sometimes', 'boolean'],
        ];
    }

    private function uniqueSlug(string $name): string
    {
        $base = Str::slug($name) ?: 'produit';
        $slug = $base;
        for ($i = 2; Product::withTrashed()->where('slug', $slug)->exists(); $i++) {
            $slug = "$base-$i";
        }

        return $slug;
    }

    private function load(Product $p): Product
    {
        return CatalogueController::withRatings(Product::withTrashed()->with(['category', 'brand', 'images', 'vehicleModels.make']))->findOrFail($p->id);
    }

    private function present(Product $p): array
    {
        return (new ProductResource($this->load($p)))->resolve() + [
            'status' => $p->status, 'supplier_id' => $p->supplier_id, 'low_stock_threshold' => $p->low_stock_threshold,
            'ean' => $p->ean, 'deleted_at' => $p->deleted_at?->toIso8601String(),
        ];
    }

    public function index(Request $request)
    {
        $request->validate(['trashed' => ['nullable', 'in:with,only'], 'low_stock' => ['nullable', 'boolean'], 'per_page' => ['nullable', 'integer', 'min:1', 'max:100']]);
        $q = Product::query()->with(['category', 'brand', 'images'])->latest('id');
        if ($request->query('trashed') === 'only') {
            $q->onlyTrashed();
        } elseif ($request->query('trashed') === 'with') {
            $q->withTrashed();
        }
        if ($request->filled('q')) {
            $like = CatalogueController::like($request->query('q'));
            $q->where(fn ($w) => $w->where('name', 'like', $like)->orWhere('sku', 'like', $like)->orWhere('oem_number', 'like', $like));
        }
        foreach (['category_id', 'brand_id'] as $f) {
            if ($request->filled($f)) {
                $q->where($f, (int) $request->query($f));
            }
        }
        if ($request->boolean('low_stock')) {
            $q->whereColumn('stock_quantity', '<=', 'low_stock_threshold');
        }
        $page = $q->paginate($request->integer('per_page', 20));
        $page->getCollection()->transform(fn ($p) => (new ProductResource($p))->resolve() + ['status' => $p->status, 'low_stock_threshold' => $p->low_stock_threshold, 'deleted_at' => $p->deleted_at?->toIso8601String()]);

        return response()->json($page);
    }

    public function show(int $id)
    {
        return response()->json(['data' => $this->present(Product::withTrashed()->findOrFail($id))]);
    }

    public function store(Request $request)
    {
        $data = $request->validate($this->rules());
        $data['slug'] = $data['slug'] ?? $this->uniqueSlug($data['name']);
        $stock = $data['stock_quantity'] ?? 0;
        $data['stock_quantity'] = $stock;

        $product = DB::transaction(function () use ($data, $stock, $request) {
            $product = Product::create($data);
            if ($stock > 0) {
                StockMovement::create(['product_id' => $product->id, 'user_id' => $request->user()->id, 'movement_type' => MovementType::In->value,
                    'quantity' => $stock, 'stock_after' => $stock, 'reason' => 'Stock initial']);
            }

            return $product;
        });

        return response()->json(['data' => $this->present($product)], 201);
    }

    public function update(Request $request, int $id)
    {
        $product = Product::withTrashed()->findOrFail($id);
        $data = $request->validate($this->rules($product));
        if (isset($data['price']) && ! array_key_exists('old_price', $data) && $product->old_price !== null && (float) $product->old_price <= (float) $data['price']) {
            $data['old_price'] = null; // a "was" price must stay above the price
        }
        if (array_key_exists('old_price', $data) && $data['old_price'] !== null && ! isset($data['price']) && (float) $data['old_price'] <= (float) $product->price) {
            throw new ApiException("L'ancien prix doit être supérieur au prix actuel.", 'validation_error', 422);
        }
        // Stock is changed through the stock endpoint (so every change is logged).
        unset($data['stock_quantity']);
        $product->update($data);

        return response()->json(['data' => $this->present($product)]);
    }

    /** Soft delete: the product disappears from the shop but past orders keep pointing at it. */
    public function destroy(int $id)
    {
        Product::findOrFail($id)->delete();

        return response()->noContent();
    }

    public function restore(int $id)
    {
        $p = Product::onlyTrashed()->findOrFail($id);
        $p->restore();

        return response()->json(['data' => $this->present($p)]);
    }

    // ---- Images ---------------------------------------------------------------------------
    public function images(int $id)
    {
        return response()->json(['data' => Product::withTrashed()->findOrFail($id)->images->map(fn ($i) => ['id' => $i->id, 'url' => $i->url()])]);
    }

    public function addImage(Request $request, int $id)
    {
        $product = Product::findOrFail($id);
        $request->validate(['image' => ['required', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096']]);
        if ($product->images()->count() >= 10) {
            throw new ApiException('10 images maximum par produit.', 'too_many_images', 422);
        }
        $path = $request->file('image')->store("products/{$product->id}", 'public');
        $image = $product->images()->create(['image_url' => $path, 'sort_order' => (int) $product->images()->max('sort_order') + 1]);

        return response()->json(['data' => ['id' => $image->id, 'url' => $image->url(), 'sort_order' => $image->sort_order]], 201);
    }

    public function deleteImage(int $imageId)
    {
        $image = ProductImage::findOrFail($imageId);
        if (! str_starts_with($image->image_url, 'http') && ! str_starts_with($image->image_url, '/')) {
            Storage::disk('public')->delete($image->image_url);
        }
        $image->delete();

        return response()->noContent();
    }

    // ---- Vehicle compatibility ------------------------------------------------------------
    public function syncCompatibility(Request $request, int $id)
    {
        $product = Product::findOrFail($id);
        $data = $request->validate(['vehicle_model_ids' => ['present', 'array', 'max:500'], 'vehicle_model_ids.*' => ['integer', 'distinct', 'exists:vehicle_models,id']]);
        $product->vehicleModels()->sync($data['vehicle_model_ids']);

        return response()->json(['data' => $this->present($product)]);
    }

    // ---- Stock ----------------------------------------------------------------------------
    /** type=in adds, type=out removes, type=adjustment sets the counted quantity. Never below zero. */
    public function adjustStock(Request $request, int $id)
    {
        $data = $request->validate([
            'type' => ['required', Rule::in(['in', 'out', 'adjustment'])],
            'quantity' => ['required', 'integer', 'min:0', 'max:1000000'],
            'reason' => ['nullable', 'string', 'max:190'],
        ]);
        if ($data['type'] !== 'adjustment' && $data['quantity'] < 1) {
            throw new ApiException('La quantité doit être au moins 1.', 'validation_error', 422);
        }

        $product = DB::transaction(function () use ($data, $id, $request) {
            $p = Product::withTrashed()->lockForUpdate()->findOrFail($id);
            $new = match ($data['type']) {
                'in' => $p->stock_quantity + $data['quantity'],
                'out' => $p->stock_quantity - $data['quantity'],
                'adjustment' => $data['quantity'],
            };
            if ($new < 0) {
                throw new ApiException('Le stock ne peut pas être négatif.', 'insufficient_stock', 409, ['available' => $p->stock_quantity]);
            }
            $delta = $new - $p->stock_quantity;
            $p->update(['stock_quantity' => $new]);
            StockMovement::create(['product_id' => $p->id, 'user_id' => $request->user()->id, 'movement_type' => $data['type'],
                'quantity' => $delta, 'stock_after' => $new, 'reason' => $data['reason'] ?? null]);

            return $p;
        });

        if ($product->stock_quantity <= $product->low_stock_threshold) {
            \App\Services\Notifier::toAdmins(\App\Enums\NotificationType::Stock, 'Stock faible', "« {$product->name} » : il reste {$product->stock_quantity} unité(s).", ['product_id' => $product->id]);
        }

        return response()->json(['data' => $this->present($product)]);
    }

    public function movements(Request $request, int $id)
    {
        Product::withTrashed()->findOrFail($id);

        return response()->json(StockMovement::where('product_id', $id)->with('user:id,name')->latest('id')->paginate(30)
            ->through(fn ($m) => ['id' => $m->id, 'type' => $m->movement_type, 'quantity' => $m->quantity, 'stock_after' => $m->stock_after,
                'reason' => $m->reason, 'by' => $m->user?->name, 'created_at' => $m->created_at?->toIso8601String()]));
    }

    /** Inventory monitor: every product with its stock state, optionally only the ones to reorder. */
    public function inventory(Request $request)
    {
        $q = Product::query()->with('category:id,name')->orderByRaw('stock_quantity <= low_stock_threshold desc')->orderBy('stock_quantity');
        if ($request->boolean('low_stock')) {
            $q->whereColumn('stock_quantity', '<=', 'low_stock_threshold');
        }

        $page = $q->paginate($request->integer('per_page', 30))->through(fn ($p) => [
            'id' => $p->id, 'name' => $p->name, 'sku' => $p->sku, 'category' => $p->category?->name,
            'stock_quantity' => $p->stock_quantity, 'low_stock_threshold' => $p->low_stock_threshold,
            'state' => $p->stock_quantity === 0 ? 'out' : ($p->isLowStock() ? 'low' : 'ok'),
        ]);

        return response()->json(['summary' => [
                'products' => Product::count(),
                'out_of_stock' => Product::where('stock_quantity', 0)->count(),
                'low_stock' => Product::whereColumn('stock_quantity', '<=', 'low_stock_threshold')->where('stock_quantity', '>', 0)->count(),
                'stock_value' => (float) Product::sum(DB::raw('stock_quantity * price')),
            ],
        ] + $page->toArray());
    }
}
