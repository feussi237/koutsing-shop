<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Models\Cart;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CartController extends Controller
{
    private const MAX_LINE_QTY = 99;

    private function cart(Request $request): Cart
    {
        return Cart::firstOrCreate(['user_id' => $request->user()->id]);
    }

    private function product(string $slug): Product
    {
        return Product::query()->active()->where('slug', $slug)->firstOrFail();
    }

    private function payload(Cart $cart): array
    {
        $items = $cart->items()->with(['product' => fn ($q) => $q->with(['images', 'brand'])])->orderBy('id')->get();

        $lines = $items->map(function ($item) {
            $p = $item->product;
            $available = $p->trashed() || ! $p->status ? false : $p->stock_quantity >= $item->quantity;

            return [
                'product_id' => $p->id, 'slug' => $p->slug, 'name' => $p->name, 'detail' => $p->detail,
                'brand' => $p->brand?->name, 'image' => $p->images->first()?->url(),
                'unit_price' => (float) $p->price, 'quantity' => $item->quantity,
                'line_total' => (float) $p->price * $item->quantity,
                'stock_quantity' => $p->stock_quantity,
                'available' => $available, // false = sold out / withdrawn / not enough stock; blocks checkout
            ];
        })->values();

        return ['data' => [
            'items' => $lines,
            'items_count' => $lines->sum('quantity'),
            'subtotal' => $lines->sum('line_total'),
        ]];
    }

    public function show(Request $request)
    {
        return response()->json($this->payload($this->cart($request)));
    }

    public function addItem(Request $request)
    {
        $data = $request->validate([
            'slug' => ['required', 'string', 'max:210'],
            'quantity' => ['sometimes', 'integer', 'min:1', 'max:'.self::MAX_LINE_QTY],
        ]);
        $product = $this->product($data['slug']);
        $cart = $this->cart($request);

        DB::transaction(function () use ($cart, $product, $data) {
            $item = $cart->items()->lockForUpdate()->firstOrNew(['product_id' => $product->id]);
            $quantity = ($item->quantity ?? 0) + ($data['quantity'] ?? 1);
            $this->assertStock($product, $quantity);
            $item->quantity = $quantity;
            $item->save();
        });

        return response()->json($this->payload($cart), 201);
    }

    public function updateItem(Request $request, string $slug)
    {
        $data = $request->validate(['quantity' => ['required', 'integer', 'min:1', 'max:'.self::MAX_LINE_QTY]]);
        $cart = $this->cart($request);
        $item = $cart->items()->whereHas('product', fn ($q) => $q->where('slug', $slug))->firstOrFail();
        $this->assertStock($item->product, $data['quantity']);
        $item->update(['quantity' => $data['quantity']]);

        return response()->json($this->payload($cart));
    }

    public function removeItem(Request $request, string $slug)
    {
        $cart = $this->cart($request);
        $cart->items()->whereHas('product', fn ($q) => $q->where('slug', $slug))->delete();

        return response()->json($this->payload($cart));
    }

    public function clear(Request $request)
    {
        $cart = $this->cart($request);
        $cart->items()->delete();

        return response()->json($this->payload($cart));
    }

    /**
     * Merges the guest cart (kept in the browser) into the customer's cart after login.
     * Unknown / withdrawn / sold-out products are skipped, quantities are capped to the stock.
     */
    public function merge(Request $request)
    {
        $data = $request->validate([
            'items' => ['present', 'array', 'max:100'],
            'items.*.slug' => ['required', 'string', 'max:210'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:'.self::MAX_LINE_QTY],
        ]);
        $cart = $this->cart($request);

        DB::transaction(function () use ($data, $cart) {
            foreach ($data['items'] as $line) {
                $product = Product::query()->active()->where('slug', $line['slug'])->first();
                if (! $product || $product->stock_quantity < 1) {
                    continue;
                }
                $item = $cart->items()->lockForUpdate()->firstOrNew(['product_id' => $product->id]);
                $item->quantity = min(($item->quantity ?? 0) + $line['quantity'], $product->stock_quantity, self::MAX_LINE_QTY);
                $item->save();
            }
        });

        return response()->json($this->payload($cart));
    }

    private function assertStock(Product $product, int $quantity): void
    {
        if ($product->stock_quantity < 1) {
            throw new ApiException('Ce produit est en rupture de stock.', 'out_of_stock', 409);
        }
        if ($quantity > $product->stock_quantity) {
            throw new ApiException("Stock insuffisant : {$product->stock_quantity} disponible(s).", 'insufficient_stock', 409, ['available' => $product->stock_quantity]);
        }
    }
}
