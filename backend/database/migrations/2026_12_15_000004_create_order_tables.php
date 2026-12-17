<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private function check(string $table, string $name, string $expression): void
    {
        if (in_array(DB::getDriverName(), ['mysql', 'mariadb'], true)) {
            DB::statement("ALTER TABLE `{$table}` ADD CONSTRAINT `{$name}` CHECK ({$expression})");
        }
    }

    public function up(): void
    {
        // Orders are never deleted (accounting): foreign keys restrict.
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->restrictOnDelete()->cascadeOnUpdate();
            $table->string('order_number', 40)->unique();
            $table->decimal('subtotal', 12, 2);
            $table->decimal('shipping_fee', 12, 2)->default(0);
            $table->decimal('vat_amount', 12, 2)->default(0);       // VAT already included in the total
            $table->decimal('total_amount', 12, 2);
            $table->enum('status', ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'])->default('pending');
            $table->enum('payment_status', ['unpaid', 'paid', 'failed', 'refunded'])->default('unpaid');
            $table->string('idempotency_key', 80)->nullable();
            $table->text('customer_note')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->timestamps();
            $table->index(['user_id', 'created_at']);
            $table->index(['status', 'created_at']);
            $table->unique(['user_id', 'idempotency_key'], 'uq_orders_idempotency');
        });
        $this->check('orders', 'ck_orders_total', 'total_amount >= 0');

        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete()->cascadeOnUpdate();
            $table->foreignId('product_id')->constrained()->restrictOnDelete()->cascadeOnUpdate();
            $table->string('product_name', 190);                    // snapshot
            $table->string('product_sku', 80);                      // snapshot
            $table->unsignedInteger('quantity');
            $table->decimal('unit_price', 12, 2);                   // snapshot of the price paid
            $table->timestamps();
            $table->unique(['order_id', 'product_id'], 'uq_order_product');
        });
        $this->check('order_items', 'ck_order_items_qty', 'quantity > 0');
        $this->check('order_items', 'ck_order_items_price', 'unit_price >= 0');

        Schema::create('order_status_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('from_status', 20)->nullable();
            $table->string('to_status', 20);
            $table->string('note', 255)->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->index('order_id');
        });

        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->restrictOnDelete()->cascadeOnUpdate();
            $table->enum('payment_method', ['mobile_money', 'card', 'bank_transfer', 'cash_on_delivery']);
            $table->decimal('amount', 12, 2);
            $table->string('payer_phone', 30)->nullable();
            $table->string('transaction_ref', 120)->nullable()->unique();
            $table->enum('status', ['pending', 'success', 'failed', 'refunded'])->default('pending');
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
            $table->unique('order_id', 'uq_payments_order');       // 0..1 payment per order
        });
        $this->check('payments', 'ck_payments_amount', 'amount >= 0');

        Schema::create('deliveries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->restrictOnDelete()->cascadeOnUpdate();
            $table->string('recipient_name', 150);
            $table->string('recipient_phone', 30);
            $table->string('delivery_address', 255);
            $table->string('city', 120);
            $table->string('carrier', 80)->nullable();
            $table->string('tracking_number', 120)->nullable()->index();
            $table->enum('status', ['pending', 'shipped', 'in_transit', 'delivered', 'failed'])->default('pending');
            $table->timestamp('shipped_at')->nullable();
            $table->timestamp('delivered_at')->nullable();
            $table->timestamps();
            $table->unique('order_id', 'uq_deliveries_order');     // 0..1 delivery per order
        });
    }

    public function down(): void
    {
        foreach (['deliveries', 'payments', 'order_status_histories', 'order_items', 'orders'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
