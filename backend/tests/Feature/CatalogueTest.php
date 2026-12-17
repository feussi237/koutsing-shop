<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\VehicleModel;
use Database\Seeders\CatalogueSeeder;
use Database\Seeders\SettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CatalogueTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([SettingsSeeder::class, CatalogueSeeder::class]);
    }

    public function test_listing_is_paginated_and_shaped_for_the_storefront(): void
    {
        $this->getJson('/api/products?per_page=4')->assertOk()
            ->assertJsonCount(4, 'data')->assertJsonPath('meta.total', 6)
            ->assertJsonStructure(['data' => [['slug', 'name', 'price', 'image', 'in_stock', 'category' => ['slug'], 'brand' => ['name']]], 'links', 'meta']);
    }

    public function test_search_filters_and_sorting(): void
    {
        $this->getJson('/api/products?q=bosch')->assertOk()->assertJsonPath('data.0.slug', 'disques-bosch');
        $this->getJson('/api/products?q='.urlencode('%'))->assertOk()->assertJsonCount(0, 'data'); // wildcards are escaped
        $this->getJson('/api/products?brand=mann-filter')->assertOk();

        $prices = collect($this->getJson('/api/products?sort=price_asc&per_page=50')->json('data'))->pluck('price');
        $this->assertSame($prices->sort()->values()->all(), $prices->all());

        $this->getJson('/api/products?sort=evil;drop')->assertStatus(422)->assertJsonPath('code', 'validation_error');
        $this->getJson('/api/products?per_page=1000')->assertStatus(422);
    }

    public function test_vehicle_filter_and_compatibility_check(): void
    {
        $fits = VehicleModel::where('model_name', 'like', '308%')->firstOrFail();
        $this->getJson("/api/products?model_id={$fits->id}")->assertOk()->assertJson(fn ($j) => $j->where('meta.total', fn ($t) => $t > 0)->etc());
        $this->getJson("/api/products/disques-bosch/compatibility?model_id={$fits->id}")->assertOk()->assertJsonPath('compatible', true);

        $other = VehicleModel::whereDoesntHave('products', fn ($q) => $q->where('slug', 'disques-bosch'))->first();
        if ($other) {
            $this->getJson("/api/products/disques-bosch/compatibility?model_id={$other->id}")->assertJsonPath('compatible', false);
        }
        $this->getJson('/api/products/disques-bosch/compatibility?model_id=999999')->assertStatus(422);
    }

    public function test_hidden_and_deleted_products_are_not_public(): void
    {
        $p = Product::where('slug', 'filtre-mann')->first();
        $p->update(['status' => false]);
        $this->getJson('/api/products/filtre-mann')->assertNotFound()->assertJsonPath('code', 'not_found');
        $this->getJson('/api/products')->assertJsonMissing(['slug' => 'filtre-mann']);
        $p->update(['status' => true]);
        $p->delete();
        $this->getJson('/api/products/filtre-mann')->assertNotFound();
    }

    public function test_detail_lists_compatible_vehicles_and_reference_data(): void
    {
        $this->getJson('/api/products/disques-bosch')->assertOk()
            ->assertJsonStructure(['data' => ['images', 'specifications', 'compatible_vehicles' => [['label']]]]);
        $this->getJson('/api/categories')->assertOk()->assertJsonStructure(['data' => [['id', 'name', 'slug', 'products_count']]]);
        $this->getJson('/api/brands')->assertOk();
        $this->getJson('/api/vehicles')->assertOk()->assertJsonStructure(['data' => [['name', 'models' => [['id', 'label']]]]]);
        $this->getJson('/api/settings')->assertOk()
            ->assertJsonPath('settings.currency', 'FCFA')->assertJsonMissingPath('settings.low_stock_threshold')
            ->assertJsonPath('languages.0.code', 'fr');
    }

    public function test_cart_lifecycle_and_stock_limits(): void
    {
        $user = $this->makeUser();
        $p = Product::where('slug', 'filtre-mann')->first();
        $p->update(['stock_quantity' => 3]);

        $this->getJson('/api/cart')->assertUnauthorized();

        $this->actingAsToken($user)->postJson('/api/cart/items', ['slug' => 'filtre-mann', 'quantity' => 2])->assertCreated()
            ->assertJsonPath('data.items_count', 2);
        $this->actingAsToken($user)->postJson('/api/cart/items', ['slug' => 'filtre-mann', 'quantity' => 2])
            ->assertStatus(409)->assertJsonPath('code', 'insufficient_stock')->assertJsonPath('details.available', 3);
        $this->actingAsToken($user)->patchJson('/api/cart/items/filtre-mann', ['quantity' => 3])->assertOk()
            ->assertJson(fn ($j) => $j->where('data.subtotal', fn ($v) => $v == (float) $p->price * 3)->etc());
        $this->actingAsToken($user)->postJson('/api/cart/items', ['slug' => 'nope'])->assertNotFound();
        $this->actingAsToken($user)->postJson('/api/cart/items', ['slug' => 'filtre-mann', 'quantity' => 0])->assertStatus(422);

        $this->actingAsToken($user)->deleteJson('/api/cart/items/filtre-mann')->assertOk()->assertJsonPath('data.items_count', 0);

        $p->update(['stock_quantity' => 0]);
        $this->actingAsToken($user)->postJson('/api/cart/items', ['slug' => 'filtre-mann'])->assertStatus(409)->assertJsonPath('code', 'out_of_stock');
    }

    public function test_guest_cart_merge_caps_quantities_and_skips_bad_lines(): void
    {
        $user = $this->makeUser();
        Product::where('slug', 'filtre-mann')->update(['stock_quantity' => 2]);
        Product::where('slug', 'huile-castrol')->update(['stock_quantity' => 0]);

        $res = $this->actingAsToken($user)->postJson('/api/cart/merge', ['items' => [
            ['slug' => 'filtre-mann', 'quantity' => 5],
            ['slug' => 'huile-castrol', 'quantity' => 1],
            ['slug' => 'ghost', 'quantity' => 1],
        ]])->assertOk();
        $res->assertJsonCount(1, 'data.items')->assertJsonPath('data.items.0.quantity', 2);

        // Merging twice never exceeds the stock.
        $this->actingAsToken($user)->postJson('/api/cart/merge', ['items' => [['slug' => 'filtre-mann', 'quantity' => 5]]])
            ->assertJsonPath('data.items.0.quantity', 2);
    }

    public function test_carts_are_private_per_user(): void
    {
        $a = $this->makeUser();
        $b = $this->makeUser();
        $this->actingAsToken($a)->postJson('/api/cart/items', ['slug' => 'filtre-mann'])->assertCreated();
        $this->actingAsToken($b)->getJson('/api/cart')->assertJsonCount(0, 'data.items');
        $this->actingAsToken($b)->patchJson('/api/cart/items/filtre-mann', ['quantity' => 2])->assertNotFound();
    }

    public function test_part_request_by_visitor_and_customer(): void
    {
        $admin = $this->makeUser([], true);
        $this->postJson('/api/part-requests', ['description' => 'Rétroviseur gauche Peugeot 206'])->assertStatus(422);
        $this->postJson('/api/part-requests', ['contact_name' => 'Visiteur', 'contact_email' => 'v@example.test', 'description' => 'Rétroviseur gauche Peugeot 206', 'vehicle' => '206 2004'])
            ->assertCreated()->assertJsonPath('data.status', 'pending');
        $this->assertDatabaseHas('spare_parts_requests', ['contact_email' => 'v@example.test', 'user_id' => null]);

        $user = $this->makeUser();
        $this->actingAsToken($user)->postJson('/api/part-requests', ['description' => 'Pompe à eau Toyota Corolla 2010'])->assertCreated();
        $this->assertDatabaseHas('spare_parts_requests', ['user_id' => $user->id, 'contact_email' => $user->email]);
        $this->actingAsToken($user)->getJson('/api/me/part-requests')->assertJsonCount(1, 'data');

        $this->assertSame(2, $admin->notificationsList()->where('type', 'request')->count(), 'admins are notified');
    }

    public function test_reviews_require_a_delivered_purchase(): void
    {
        $user = $this->makeUser();
        $payload = ['rating' => 5, 'title' => 'Parfait', 'comment' => 'Très bon produit'];
        $this->actingAsToken($user)->postJson('/api/products/filtre-mann/reviews', $payload)->assertForbidden()->assertJsonPath('code', 'review_not_allowed');
        $this->getJson('/api/products/filtre-mann/reviews')->assertOk()->assertJsonPath('summary.count', 0);

        $this->deliveredOrder($user, 'filtre-mann');

        $this->actingAsToken($user)->getJson('/api/products/filtre-mann/reviews')->assertJsonPath('viewer.can_review', true);
        $this->actingAsToken($user)->postJson('/api/products/filtre-mann/reviews', ['rating' => 9])->assertStatus(422);
        $this->actingAsToken($user)->postJson('/api/products/filtre-mann/reviews', $payload)->assertCreated();
        $this->actingAsToken($user)->postJson('/api/products/filtre-mann/reviews', $payload)->assertStatus(409)->assertJsonPath('code', 'already_reviewed');

        $res = $this->getJson('/api/products/filtre-mann/reviews')->assertOk();
        $res->assertJsonPath('summary.count', 1)->assertJsonPath('summary.average', 5);
        $this->assertStringNotContainsString($user->name, json_encode($res->json('data')), 'full name must not leak');

        // Another customer can vote helpful once (toggle), the author cannot.
        $other = $this->makeUser();
        $id = $res->json('data.0.id');
        $this->actingAsToken($other)->postJson("/api/reviews/$id/helpful")->assertJsonPath('helpful_count', 1);
        $this->actingAsToken($user)->postJson("/api/reviews/$id/helpful")->assertForbidden();
        $this->actingAsToken($other)->patchJson("/api/reviews/$id", ['rating' => 1])->assertNotFound(); // not the owner
    }

    private function deliveredOrder($user, string $slug): void
    {
        $p = Product::where('slug', $slug)->first();
        $id = \DB::table('orders')->insertGetId([
            'user_id' => $user->id, 'order_number' => 'KS-TEST-'.$user->id, 'subtotal' => $p->price, 'shipping_fee' => 0,
            'vat_amount' => 0, 'total_amount' => $p->price, 'status' => 'delivered', 'payment_status' => 'paid',
            'created_at' => now(), 'updated_at' => now(),
        ]);
        \DB::table('order_items')->insert(['order_id' => $id, 'product_id' => $p->id, 'product_name' => $p->name, 'product_sku' => $p->sku,
            'quantity' => 1, 'unit_price' => $p->price, 'created_at' => now(), 'updated_at' => now()]);
    }
}
