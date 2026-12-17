<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Services\OrderService;
use Database\Seeders\CatalogueSeeder;
use Database\Seeders\SettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OrderTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([SettingsSeeder::class, CatalogueSeeder::class]);
        config(['shop.payment_driver' => 'manual']);
    }

    private function customerWithCart(array $lines = ['filtre-mann' => 2]): array
    {
        $user = $this->makeUser();
        foreach ($lines as $slug => $qty) {
            $this->actingAsToken($user)->postJson('/api/cart/items', ['slug' => $slug, 'quantity' => $qty])->assertCreated();
        }
        $address = $user->addresses()->create(['recipient_name' => $user->name, 'phone' => '699000111', 'address_line' => 'Rue 1', 'city' => 'Douala']);

        return [$user, $address];
    }

    private function checkout($user, $address, array $extra = [], ?string $key = null)
    {
        $req = $this->actingAsToken($user);
        if ($key) {
            $req = $req->withHeader('Idempotency-Key', $key);
        }

        return $req->postJson('/api/orders', $extra + ['address_id' => $address->id, 'payment_method' => 'cash_on_delivery']);
    }

    public function test_checkout_creates_everything_atomically(): void
    {
        [$user, $address] = $this->customerWithCart(['filtre-mann' => 2]);
        $p = Product::where('slug', 'filtre-mann')->first();
        $before = $p->stock_quantity;
        $admin = $this->makeUser([], true);

        $res = $this->checkout($user, $address, ['customer_note' => 'Appelez avant'])->assertCreated();
        $res->assertJsonPath('data.status', 'pending')->assertJsonPath('data.payment_status', 'unpaid')
            ->assertJsonPath('data.delivery.city', 'Douala')->assertJsonPath('data.payment.method', 'cash_on_delivery')
            ->assertJsonCount(1, 'data.items');

        $subtotal = (float) $p->price * 2;
        $totals = OrderService::totals($subtotal);
        $this->assertEquals($totals['total_amount'], $res->json('data.total_amount'));
        $this->assertEquals($totals['vat_amount'], $res->json('data.vat_amount'));

        $this->assertSame($before - 2, $p->fresh()->stock_quantity);
        $this->assertDatabaseHas('stock_movements', ['product_id' => $p->id, 'quantity' => -2, 'stock_after' => $before - 2, 'reference_type' => 'order']);
        $this->assertDatabaseCount('cart_items', 0);
        $this->assertDatabaseHas('order_status_histories', ['to_status' => 'pending']);
        $this->assertSame(1, $user->notificationsList()->where('type', 'order')->count());
        $this->assertSame(1, $admin->notificationsList()->where('type', 'order')->count());
    }

    public function test_shipping_is_free_above_threshold(): void
    {
        $this->assertEquals(3870, OrderService::totals(10000)['shipping_fee']);
        $this->assertEquals(0, OrderService::totals(50000)['shipping_fee']);
        $this->assertEquals(round(120000 * 19.25 / 119.25), OrderService::totals(120000)['vat_amount']);
    }

    public function test_idempotency_key_prevents_duplicate_orders(): void
    {
        [$user, $address] = $this->customerWithCart();
        $first = $this->checkout($user, $address, [], 'abc-123')->assertCreated()->json('data.order_number');
        $again = $this->checkout($user, $address, [], 'abc-123')->assertOk()->json('data.order_number');
        $this->assertSame($first, $again);
        $this->assertSame(1, Order::count());
    }

    public function test_validation_empty_cart_and_foreign_address(): void
    {
        $user = $this->makeUser();
        $address = $user->addresses()->create(['recipient_name' => 'X', 'phone' => '699000111', 'address_line' => 'Rue', 'city' => 'Douala']);
        $this->checkout($user, $address)->assertStatus(422)->assertJsonPath('code', 'cart_empty');
        $this->actingAsToken($user)->postJson('/api/orders', [])->assertStatus(422)->assertJsonStructure(['errors' => ['address_id', 'payment_method']]);
        $this->actingAsToken($user)->postJson('/api/orders', ['address_id' => $address->id, 'payment_method' => 'mobile_money'])
            ->assertStatus(422)->assertJsonValidationErrors('payer_phone');

        [$alice, $aliceAddr] = $this->customerWithCart();
        [$bob] = $this->customerWithCart();
        $this->checkout($bob, $aliceAddr)->assertStatus(422)->assertJsonPath('code', 'address_not_found');
    }

    public function test_stock_cannot_be_oversold(): void
    {
        Product::where('slug', 'filtre-mann')->update(['stock_quantity' => 1]);
        [$a, $addrA] = $this->customerWithCart(['filtre-mann' => 1]);
        [$b, $addrB] = $this->customerWithCart(['filtre-mann' => 1]);
        $this->checkout($a, $addrA)->assertCreated();
        $this->checkout($b, $addrB)->assertStatus(409)->assertJsonPath('code', 'insufficient_stock');
        $this->assertSame(0, Product::where('slug', 'filtre-mann')->value('stock_quantity'));
        $this->assertSame(1, Order::count(), 'failed checkout leaves no order behind');
        $this->assertDatabaseCount('cart_items', 1);
    }

    public function test_low_stock_alert_fires_once_when_crossing_the_threshold(): void
    {
        $admin = $this->makeUser([], true);
        Product::where('slug', 'filtre-mann')->update(['stock_quantity' => 12, 'low_stock_threshold' => 10]);
        [$a, $addrA] = $this->customerWithCart(['filtre-mann' => 3]);
        $this->checkout($a, $addrA)->assertCreated();
        $this->assertSame(1, $admin->notificationsList()->where('type', 'stock')->count());
    }

    public function test_orders_are_private(): void
    {
        [$alice, $addr] = $this->customerWithCart();
        $number = $this->checkout($alice, $addr)->json('data.order_number');
        $bob = $this->makeUser();
        $this->actingAsToken($bob)->getJson("/api/orders/$number")->assertNotFound();
        $this->actingAsToken($bob)->postJson("/api/orders/$number/cancel")->assertNotFound();
        $this->actingAsToken($bob)->getJson('/api/orders')->assertJsonCount(0, 'data');
        $this->actingAsToken($alice)->getJson('/api/orders')->assertJsonCount(1, 'data');
        $this->actingAsToken($alice)->getJson("/api/orders/$number")->assertOk()->assertJsonPath('data.history.0.to', 'pending');
    }

    public function test_cancel_restores_stock_once_and_refuses_after_shipping(): void
    {
        [$user, $addr] = $this->customerWithCart(['filtre-mann' => 2]);
        $p = Product::where('slug', 'filtre-mann')->first();
        $before = $p->stock_quantity;
        $number = $this->checkout($user, $addr)->json('data.order_number');

        $this->actingAsToken($user)->postJson("/api/orders/$number/cancel", ['reason' => 'Erreur'])->assertOk()->assertJsonPath('data.status', 'cancelled');
        $this->assertSame($before, $p->fresh()->stock_quantity);
        $this->actingAsToken($user)->postJson("/api/orders/$number/cancel")->assertStatus(409)->assertJsonPath('code', 'invalid_transition');
        $this->assertSame($before, $p->fresh()->stock_quantity, 'second cancel must not restock again');

        [$u2, $a2] = $this->customerWithCart();
        $n2 = $this->checkout($u2, $a2)->json('data.order_number');
        $admin = $this->makeUser([], true);
        $order = Order::where('order_number', $n2)->first();
        foreach ([OrderStatus::Confirmed, OrderStatus::Processing, OrderStatus::Shipped] as $s) {
            app(OrderService::class)->transition($order, $s, $admin);
        }
        $this->actingAsToken($u2)->postJson("/api/orders/$n2/cancel")->assertStatus(409);
        $this->assertSame('shipped', $order->fresh()->delivery->status->value);
    }

    public function test_full_lifecycle_cash_on_delivery_settles_on_delivery(): void
    {
        [$user, $addr] = $this->customerWithCart();
        $number = $this->checkout($user, $addr)->json('data.order_number');
        $admin = $this->makeUser([], true);
        $order = Order::where('order_number', $number)->first();
        $svc = app(OrderService::class);

        $this->expectInvalidTransition(fn () => $svc->transition($order, OrderStatus::Delivered, $admin));
        foreach ([OrderStatus::Confirmed, OrderStatus::Processing, OrderStatus::Shipped, OrderStatus::Delivered] as $s) {
            $order = $svc->transition($order, $s, $admin);
        }
        $this->assertSame('paid', $order->payment_status->value);
        $this->assertNotNull($order->delivery->delivered_at);
        $this->assertSame(5, $order->history()->count());
        $this->expectInvalidTransition(fn () => $svc->transition($order, OrderStatus::Cancelled, $admin));
    }

    private function expectInvalidTransition(callable $fn): void
    {
        try {
            $fn();
            $this->fail('transition should have been refused');
        } catch (\App\Exceptions\ApiException $e) {
            $this->assertSame('invalid_transition', $e->errorCode);
        }
    }

    public function test_payment_sandbox_success_failure_and_manual_confirmation(): void
    {
        [$user, $addr] = $this->customerWithCart(['filtre-mann' => 1]);
        $number = $this->checkout($user, $addr, ['payment_method' => 'mobile_money', 'payer_phone' => '699000111'])->json('data.order_number');

        // manual driver: stays unpaid until an admin confirms
        $this->actingAsToken($user)->getJson("/api/orders/$number")->assertJsonPath('data.payment_status', 'unpaid');

        config(['shop.payment_driver' => 'sandbox']);
        $this->actingAsToken($user)->postJson("/api/orders/$number/payment", ['payment_method' => 'mobile_money', 'payer_phone' => '699000000'])
            ->assertOk()->assertJsonPath('data.payment_status', 'failed');
        $this->actingAsToken($user)->postJson("/api/orders/$number/payment", ['payment_method' => 'mobile_money', 'payer_phone' => '699123456'])
            ->assertOk()->assertJsonPath('data.payment_status', 'paid')->assertJsonPath('data.payment.status', 'success');
        $this->actingAsToken($user)->postJson("/api/orders/$number/payment", ['payment_method' => 'mobile_money', 'payer_phone' => '699123456'])
            ->assertStatus(409)->assertJsonPath('code', 'already_paid');

        $this->assertSame(2, $user->notificationsList()->where('type', 'payment')->count());
    }

    public function test_notifications_list_and_mark_read(): void
    {
        [$user, $addr] = $this->customerWithCart();
        $this->checkout($user, $addr)->assertCreated();
        $res = $this->actingAsToken($user)->getJson('/api/notifications')->assertOk()->assertJsonPath('unread_count', 1);
        $id = $res->json('data.0.id');

        $other = $this->makeUser();
        $this->actingAsToken($other)->postJson("/api/notifications/$id/read")->assertNotFound();
        $this->actingAsToken($user)->postJson("/api/notifications/$id/read")->assertJsonPath('unread_count', 0);
        $this->actingAsToken($user)->postJson('/api/notifications/read-all')->assertOk();
    }
}
