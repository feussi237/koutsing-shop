<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Language;
use App\Models\Order;
use App\Models\Product;
use App\Models\VehicleModel;
use Database\Seeders\CatalogueSeeder;
use Database\Seeders\SettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminTest extends TestCase
{
    use RefreshDatabase;

    private $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([SettingsSeeder::class, CatalogueSeeder::class]);
        config(['shop.payment_driver' => 'manual']);
        $this->admin = $this->makeUser([], true);
    }

    private function as($user)
    {
        return $this->actingAsToken($user);
    }

    private function productPayload(array $o = []): array
    {
        return $o + ['category_id' => Category::first()->id, 'brand_id' => Brand::first()->id, 'name' => 'Courroie Test', 'sku' => 'CT-001',
            'price' => 12500, 'old_price' => 15000, 'stock_quantity' => 5, 'oem_number' => 'OEM123',
            'specifications' => [['label' => 'Largeur', 'value' => '20 mm']]];
    }

    public function test_every_admin_route_is_closed_to_visitors_and_customers(): void
    {
        $this->getJson('/api/admin/dashboard')->assertUnauthorized();
        $customer = $this->makeUser();
        foreach (['dashboard', 'products', 'orders', 'customers', 'settings', 'inventory', 'part-requests', 'reports/sales', 'ref/brands', 'languages', 'deliveries'] as $path) {
            $this->as($customer)->getJson("/api/admin/$path")->assertForbidden()->assertJsonPath('code', 'forbidden');
        }
        $this->as($customer)->postJson('/api/admin/products', $this->productPayload())->assertForbidden();
        $this->as($this->admin)->getJson('/api/admin/dashboard')->assertOk();
    }

    public function test_product_crud_soft_delete_and_validation(): void
    {
        $res = $this->as($this->admin)->postJson('/api/admin/products', $this->productPayload())->assertCreated();
        $id = $res->json('data.id');
        $res->assertJsonPath('data.slug', 'courroie-test')->assertJsonPath('data.stock_quantity', 5);
        $this->assertDatabaseHas('stock_movements', ['product_id' => $id, 'quantity' => 5, 'reason' => 'Stock initial']);
        $this->getJson('/api/products/courroie-test')->assertOk();

        $this->as($this->admin)->postJson('/api/admin/products', $this->productPayload())->assertStatus(422)->assertJsonValidationErrors('sku');
        $this->as($this->admin)->postJson('/api/admin/products', $this->productPayload(['sku' => 'X', 'old_price' => 100]))->assertStatus(422)->assertJsonValidationErrors('old_price');
        $this->as($this->admin)->postJson('/api/admin/products', $this->productPayload(['sku' => 'Y', 'price' => -5]))->assertStatus(422);

        $this->as($this->admin)->putJson("/api/admin/products/$id", ['price' => 13000, 'stock_quantity' => 999])->assertOk()->assertJsonPath('data.price', 13000)->assertJsonPath('data.stock_quantity', 5);
        $this->as($this->admin)->putJson("/api/admin/products/$id", ['status' => false])->assertOk();
        $this->getJson('/api/products/courroie-test')->assertNotFound();

        $this->as($this->admin)->deleteJson("/api/admin/products/$id")->assertNoContent();
        $this->as($this->admin)->getJson('/api/admin/products?trashed=only')->assertJsonPath('total', 1);
        $this->as($this->admin)->postJson("/api/admin/products/$id/restore")->assertOk();
    }

    public function test_images_compatibility_and_stock(): void
    {
        Storage::fake('public');
        $id = $this->as($this->admin)->postJson('/api/admin/products', $this->productPayload())->json('data.id');

        $this->as($this->admin)->post("/api/admin/products/$id/images", ['image' => UploadedFile::fake()->image('a.jpg')], ['Accept' => 'application/json'])->assertCreated();
        $this->as($this->admin)->post("/api/admin/products/$id/images", ['image' => UploadedFile::fake()->create('evil.php', 10, 'application/x-php')], ['Accept' => 'application/json'])->assertStatus(422);
        $imageId = \App\Models\ProductImage::where('product_id', $id)->value('id');
        $this->as($this->admin)->deleteJson("/api/admin/product-images/$imageId")->assertNoContent();

        $models = VehicleModel::limit(2)->pluck('id')->all();
        $this->as($this->admin)->putJson("/api/admin/products/$id/compatibility", ['vehicle_model_ids' => $models])->assertOk()->assertJsonCount(2, 'data.compatible_vehicles');
        $this->as($this->admin)->putJson("/api/admin/products/$id/compatibility", ['vehicle_model_ids' => [99999]])->assertStatus(422);

        $this->as($this->admin)->postJson("/api/admin/products/$id/stock", ['type' => 'in', 'quantity' => 10])->assertOk()->assertJsonPath('data.stock_quantity', 15);
        $this->as($this->admin)->postJson("/api/admin/products/$id/stock", ['type' => 'out', 'quantity' => 100])->assertStatus(409)->assertJsonPath('code', 'insufficient_stock');
        $this->as($this->admin)->postJson("/api/admin/products/$id/stock", ['type' => 'adjustment', 'quantity' => 2, 'reason' => 'Inventaire'])->assertJsonPath('data.stock_quantity', 2);
        $this->as($this->admin)->getJson("/api/admin/products/$id/stock-movements")->assertJsonPath('total', 3);
        $this->assertSame(1, $this->admin->notificationsList()->where('type', 'stock')->count(), 'low-stock alert after adjustment');

        $this->as($this->admin)->getJson('/api/admin/inventory?low_stock=1')->assertOk()->assertJsonStructure(['summary' => ['out_of_stock', 'low_stock', 'stock_value'], 'data']);
    }

    public function test_reference_data_crud_and_in_use_protection(): void
    {
        $r = $this->as($this->admin)->postJson('/api/admin/ref/categories', ['name' => 'Éclairage'])->assertCreated();
        $this->assertSame('eclairage', $r->json('data.slug'));
        $this->as($this->admin)->postJson('/api/admin/ref/categories', ['name' => 'Éclairage'])->assertStatus(422);
        $this->as($this->admin)->putJson('/api/admin/ref/categories/'.$r->json('data.id'), ['name' => 'Éclairage auto'])->assertOk();
        $this->as($this->admin)->deleteJson('/api/admin/ref/categories/'.$r->json('data.id'))->assertNoContent();

        $used = Category::has('products')->first();
        $this->as($this->admin)->deleteJson("/api/admin/ref/categories/{$used->id}")->assertStatus(409)->assertJsonPath('code', 'in_use');
        $this->as($this->admin)->deleteJson('/api/admin/ref/brands/'.Brand::has('products')->first()->id)->assertStatus(409);

        $make = $this->as($this->admin)->postJson('/api/admin/ref/vehicle-makes', ['name' => 'Kia'])->assertCreated()->json('data.id');
        $this->as($this->admin)->postJson('/api/admin/ref/vehicle-models', ['make_id' => $make, 'model_name' => 'Corolla', 'year_from' => 2010, 'year_to' => 2005])->assertStatus(422);
        $this->as($this->admin)->postJson('/api/admin/ref/vehicle-models', ['make_id' => $make, 'model_name' => 'Corolla', 'year_from' => 2010])->assertCreated();
        $this->as($this->admin)->deleteJson("/api/admin/ref/vehicle-makes/$make")->assertStatus(409);
        $this->as($this->admin)->getJson('/api/admin/ref/nonsense')->assertNotFound();
        $this->as($this->admin)->postJson('/api/admin/ref/suppliers', ['name' => 'Fournisseur X'])->assertCreated();
    }

    private function placeOrder(): string
    {
        $user = $this->makeUser();
        $this->as($user)->postJson('/api/cart/items', ['slug' => 'filtre-mann', 'quantity' => 1])->assertCreated();
        $addr = $user->addresses()->create(['recipient_name' => 'Client', 'phone' => '699000111', 'address_line' => 'Rue 1', 'city' => 'Douala']);

        return $this->as($user)->postJson('/api/orders', ['address_id' => $addr->id, 'payment_method' => 'mobile_money', 'payer_phone' => '699123456'])->assertCreated()->json('data.order_number');
    }

    public function test_order_management_validation_status_delivery_and_payment(): void
    {
        $n = $this->placeOrder();
        $this->as($this->admin)->getJson('/api/admin/orders?status=pending&q='.substr($n, 0, 8))->assertJsonCount(1, 'data')->assertJsonPath('data.0.customer.name', fn ($v) => $v !== null);

        $this->as($this->admin)->postJson("/api/admin/orders/$n/status", ['status' => 'delivered'])->assertStatus(409)->assertJsonPath('code', 'invalid_transition');
        $this->as($this->admin)->postJson("/api/admin/orders/$n/status", ['status' => 'bogus'])->assertStatus(422);
        $this->as($this->admin)->postJson("/api/admin/orders/$n/validate")->assertOk()->assertJsonPath('data.status', 'confirmed');
        $this->as($this->admin)->postJson("/api/admin/orders/$n/validate")->assertStatus(409);

        $this->as($this->admin)->postJson("/api/admin/orders/$n/payment/confirm", ['transaction_ref' => 'MM-1'])->assertOk()->assertJsonPath('data.payment_status', 'paid');
        $this->as($this->admin)->postJson("/api/admin/orders/$n/payment/confirm")->assertOk(); // idempotent

        $this->as($this->admin)->postJson("/api/admin/orders/$n/status", ['status' => 'processing'])->assertOk();
        $this->as($this->admin)->postJson("/api/admin/orders/$n/status", ['status' => 'shipped'])->assertOk()->assertJsonPath('data.delivery.status', 'shipped');
        $this->as($this->admin)->patchJson("/api/admin/orders/$n/delivery", ['carrier' => 'DHL', 'tracking_number' => 'TRK9', 'status' => 'in_transit'])->assertOk()->assertJsonPath('data.delivery.carrier', 'DHL');
        $this->as($this->admin)->postJson("/api/admin/orders/$n/status", ['status' => 'delivered'])->assertOk()->assertJsonPath('data.delivery.status', 'delivered');
        $this->as($this->admin)->getJson('/api/admin/deliveries?status=delivered')->assertJsonPath('total', 1);

        $customer = Order::where('order_number', $n)->first()->user;
        $this->assertGreaterThanOrEqual(4, $customer->notificationsList()->count());
    }

    public function test_customers_can_be_deactivated(): void
    {
        $n = $this->placeOrder();
        $customer = Order::where('order_number', $n)->first()->user;
        $this->as($this->admin)->getJson('/api/admin/customers?q='.$customer->email)->assertJsonPath('data.0.orders_count', 1);
        $this->as($this->admin)->patchJson("/api/admin/customers/{$customer->id}", ['is_active' => false])->assertOk();
        $this->as($customer)->getJson('/api/me')->assertForbidden();
        $this->as($this->admin)->patchJson("/api/admin/customers/{$this->admin->id}", ['is_active' => false])->assertNotFound(); // admins are not "customers"
        $this->as($this->admin)->getJson("/api/admin/customers/{$customer->id}")->assertOk()->assertJsonCount(1, 'data.recent_orders');
    }

    public function test_part_requests_can_be_answered(): void
    {
        $user = $this->makeUser();
        $id = $this->as($user)->postJson('/api/part-requests', ['description' => 'Rétroviseur Peugeot 206 gauche'])->json('data.id');
        $this->as($this->admin)->getJson('/api/admin/part-requests?status=pending')->assertJsonPath('total', 1);
        $this->as($this->admin)->patchJson("/api/admin/part-requests/$id", ['status' => 'found', 'admin_response' => 'Disponible, 25 000 FCFA'])->assertOk()->assertJsonPath('data.status', 'found');
        $this->as($user)->getJson('/api/me/part-requests')->assertJsonPath('data.0.admin_response', 'Disponible, 25 000 FCFA');
        $this->assertSame(1, $user->notificationsList()->where('type', 'request')->count());
        $this->as($this->admin)->patchJson("/api/admin/part-requests/$id", ['status' => 'nope'])->assertStatus(422);
    }

    public function test_dashboard_and_reports(): void
    {
        $n = $this->placeOrder();
        $this->as($this->admin)->postJson("/api/admin/orders/$n/validate")->assertOk();
        $stats = $this->as($this->admin)->getJson('/api/admin/dashboard')->assertOk();
        $stats->assertJsonPath('data.orders_today', 1)->assertJsonPath('data.orders_by_status.confirmed', 1)->assertJsonCount(1, 'data.top_products');
        $this->assertGreaterThan(0, $stats->json('data.revenue_today'));

        $this->as($this->admin)->getJson('/api/admin/reports/sales')->assertOk()->assertJsonCount(1, 'data');
        $this->as($this->admin)->getJson('/api/admin/reports/inventory')->assertOk();
        $csv = $this->as($this->admin)->get('/api/admin/reports/products?format=csv');
        $csv->assertOk()->assertHeader('content-type', 'text/csv; charset=UTF-8');
        $this->assertStringContainsString('Produit', $csv->streamedContent());
        $this->as($this->admin)->getJson('/api/admin/reports/bogus')->assertNotFound();
        $this->as($this->admin)->getJson('/api/admin/reports/sales?from=2026-12-10&to=2026-12-01')->assertStatus(422);
    }

    public function test_settings_languages_and_broadcast(): void
    {
        $this->as($this->admin)->putJson('/api/admin/settings', ['whatsapp_number' => '237677000111', 'shipping_fee' => 4000, 'evil' => 'x'])->assertOk()->assertJsonPath('data.shipping_fee', '4000');
        $this->getJson('/api/settings')->assertJsonPath('settings.whatsapp_number', '237677000111');
        $this->as($this->admin)->putJson('/api/admin/settings', ['whatsapp_number' => 'abc'])->assertStatus(422);
        $this->assertDatabaseMissing('settings', ['key' => 'evil']);

        $this->as($this->admin)->putJson('/api/admin/languages/en', ['is_active' => false])->assertOk();
        $this->getJson('/api/settings')->assertJsonCount(1, 'languages');
        $this->as($this->admin)->putJson('/api/admin/languages/fr', ['is_active' => false])->assertStatus(409);
        $this->as($this->admin)->putJson('/api/admin/languages/en', ['is_active' => true, 'is_default' => true])->assertOk();
        $this->assertSame('en', Language::where('is_default', true)->value('code'));
        $this->as($this->admin)->putJson('/api/admin/languages/es', [])->assertStatus(422);

        $a = $this->makeUser();
        $b = $this->makeUser();
        $this->as($this->admin)->postJson('/api/admin/notifications', ['audience' => 'all', 'type' => 'promotion', 'title' => 'Promo', 'message' => '-10% ce week-end'])->assertCreated()->assertJsonPath('sent', 2);
        $this->assertSame(1, $a->notificationsList()->where('type', 'promotion')->count());
        $this->as($this->admin)->postJson('/api/admin/notifications', ['audience' => 'user', 'user_id' => $b->id, 'title' => 'Hi', 'message' => 'Bonjour'])->assertCreated()->assertJsonPath('sent', 1);
        $this->as($this->admin)->postJson('/api/admin/notifications', ['audience' => 'user', 'user_id' => 99999, 'title' => 'Hi', 'message' => 'x'])->assertStatus(422);
    }

    public function test_inventory_is_a_flat_paginated_payload_with_summary(): void
    {
        $this->as($this->admin)->getJson('/api/admin/inventory')
            ->assertOk()
            ->assertJsonStructure(['summary' => ['products', 'out_of_stock', 'low_stock', 'stock_value'], 'data' => [['id', 'name', 'sku', 'stock_quantity', 'state']], 'current_page', 'last_page', 'total']);
    }

    public function test_public_on_sale_filter_only_returns_discounted_products(): void
    {
        $expected = Product::whereNotNull('old_price')->count();
        $this->getJson('/api/products?on_sale=1')->assertOk()->assertJsonCount($expected, 'data');
    }
}
