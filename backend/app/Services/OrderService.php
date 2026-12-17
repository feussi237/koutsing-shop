<?php

namespace App\Services;

use App\Enums\DeliveryStatus;
use App\Enums\MovementType;
use App\Enums\NotificationType;
use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentRecordStatus;
use App\Enums\PaymentStatus;
use App\Exceptions\ApiException;
use App\Models\Cart;
use App\Models\Delivery;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use App\Models\Setting;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

/** All order business rules live here so the customer API and the admin API behave identically. */
class OrderService
{
    public static function setting(string $key): string
    {
        return (string) (Setting::find($key)?->value ?? config("shop.defaults.$key.0"));
    }

    /** Prices are VAT-inclusive (FCFA, whole numbers): the VAT is extracted, not added. */
    public static function totals(float $subtotal): array
    {
        $rate = (float) self::setting('vat_rate');
        $freeFrom = (float) self::setting('free_shipping_from');
        $shipping = ($subtotal <= 0 || ($freeFrom > 0 && $subtotal >= $freeFrom)) ? 0.0 : (float) self::setting('shipping_fee');

        return [
            'subtotal' => $subtotal,
            'shipping_fee' => $shipping,
            'vat_amount' => round($subtotal * $rate / (100 + $rate)),
            'total_amount' => $subtotal + $shipping,
        ];
    }

    /**
     * Turns the customer's cart into an order in ONE transaction: stock is decremented with a guarded
     * UPDATE (never goes negative, safe under concurrent checkouts), then the order, its lines, the
     * delivery, the payment and the history are written. A replayed idempotency key returns the first order.
     *
     * @return array{0: Order, 1: bool} [order, created]
     */
    public function place(User $user, array $data): array
    {
        $key = $data['idempotency_key'] ?? null;
        if ($key && ($existing = Order::where('user_id', $user->id)->where('idempotency_key', $key)->first())) {
            return [$existing, false];
        }

        $address = $user->addresses()->find($data['address_id']);
        if (! $address) {
            throw new ApiException('Adresse de livraison introuvable.', 'address_not_found', 422);
        }

        try {
            $order = DB::transaction(function () use ($user, $data, $address, $key) {
                $cart = Cart::where('user_id', $user->id)->first();
                $lines = $cart ? $cart->items()->orderBy('product_id')->get() : collect();
                if ($lines->isEmpty()) {
                    throw new ApiException('Votre panier est vide.', 'cart_empty', 422);
                }

                // Lock products in id order (prevents deadlocks between concurrent checkouts).
                $products = Product::whereIn('id', $lines->pluck('product_id'))->orderBy('id')->lockForUpdate()->get()->keyBy('id');

                $subtotal = 0.0;
                foreach ($lines as $line) {
                    $p = $products[$line->product_id] ?? null;
                    if (! $p || ! $p->status || $p->trashed()) {
                        throw new ApiException("« {$p?->name} » n'est plus disponible.", 'product_unavailable', 409, ['slug' => $p?->slug]);
                    }
                    if ($p->stock_quantity < $line->quantity) {
                        throw new ApiException("Stock insuffisant pour « {$p->name} » ({$p->stock_quantity} disponible(s)).", 'insufficient_stock', 409, ['slug' => $p->slug, 'available' => $p->stock_quantity]);
                    }
                    $subtotal += (float) $p->price * $line->quantity;
                }

                $totals = self::totals($subtotal);
                $order = Order::create($totals + [
                    'user_id' => $user->id, 'order_number' => $this->orderNumber(),
                    'status' => OrderStatus::Pending, 'payment_status' => PaymentStatus::Unpaid,
                    'idempotency_key' => $key, 'customer_note' => $data['customer_note'] ?? null,
                ]);

                foreach ($lines as $line) {
                    $p = $products[$line->product_id];
                    $order->items()->create(['product_id' => $p->id, 'product_name' => $p->name, 'product_sku' => $p->sku,
                        'quantity' => $line->quantity, 'unit_price' => $p->price]);

                    $before = $p->stock_quantity;
                    $after = $before - $line->quantity;
                    $updated = Product::where('id', $p->id)->where('stock_quantity', '>=', $line->quantity)->decrement('stock_quantity', $line->quantity);
                    if (! $updated) { // belt and braces: the row is locked, this should never trigger
                        throw new ApiException("Stock insuffisant pour « {$p->name} ».", 'insufficient_stock', 409);
                    }
                    StockMovement::create(['product_id' => $p->id, 'user_id' => $user->id, 'movement_type' => MovementType::Out->value,
                        'quantity' => -$line->quantity, 'stock_after' => $after, 'reason' => "Commande {$order->order_number}",
                        'reference_type' => 'order', 'reference_id' => $order->id]);

                    if ($before > $p->low_stock_threshold && $after <= $p->low_stock_threshold) {
                        Notifier::toAdmins(NotificationType::Stock, 'Stock faible', "« {$p->name} » : il reste {$after} unité(s).", ['product_id' => $p->id]);
                    }
                }

                $order->history()->create(['user_id' => $user->id, 'from_status' => null, 'to_status' => OrderStatus::Pending->value, 'note' => 'Commande passée']);

                Delivery::create(['order_id' => $order->id, 'recipient_name' => $address->recipient_name, 'recipient_phone' => $address->phone,
                    'delivery_address' => $address->address_line, 'city' => $address->city, 'status' => DeliveryStatus::Pending]);

                Payment::create(['order_id' => $order->id, 'payment_method' => $data['payment_method'], 'amount' => $order->total_amount,
                    'payer_phone' => $data['payer_phone'] ?? null, 'status' => PaymentRecordStatus::Pending]);

                $cart->items()->delete();

                return $order;
            });
        } catch (\Illuminate\Database\UniqueConstraintViolationException $e) {
            // Two identical requests raced: return the one that won.
            if ($key && ($existing = Order::where('user_id', $user->id)->where('idempotency_key', $key)->first())) {
                return [$existing, false];
            }
            throw $e;
        }

        Notifier::to($user, NotificationType::Order, 'Commande enregistrée', "Votre commande {$order->order_number} a bien été enregistrée.", ['order_number' => $order->order_number]);
        Notifier::toAdmins(NotificationType::Order, 'Nouvelle commande', "Commande {$order->order_number} ({$order->total_amount} FCFA) de {$user->name}.", ['order_number' => $order->order_number]);
        Log::info('order.placed', ['order' => $order->order_number, 'user_id' => $user->id, 'total' => $order->total_amount]);

        // Sandbox driver settles immediately (development only); "manual" waits for the admin.
        if (config('shop.payment_driver') === 'sandbox') {
            $this->settleSandbox($order);
        }

        return [$order->refresh(), true];
    }

    private function orderNumber(): string
    {
        do {
            $n = 'KS-'.now()->format('ymd').'-'.Str::upper(Str::random(5));
        } while (Order::where('order_number', $n)->exists());

        return $n;
    }

    /** Customer chooses/changes how they will pay (only while the payment is not settled). */
    public function updatePayment(Order $order, array $data): Order
    {
        return DB::transaction(function () use ($order, $data) {
            $order = Order::lockForUpdate()->findOrFail($order->id);
            $payment = $order->payment;
            if ($order->status === OrderStatus::Cancelled) {
                throw new ApiException('Cette commande est annulée.', 'order_cancelled', 409);
            }
            if ($payment->status === PaymentRecordStatus::Success) {
                throw new ApiException('Cette commande est déjà payée.', 'already_paid', 409);
            }
            $payment->update(['payment_method' => $data['payment_method'], 'payer_phone' => $data['payer_phone'] ?? $payment->payer_phone,
                'transaction_ref' => $data['transaction_ref'] ?? $payment->transaction_ref, 'status' => PaymentRecordStatus::Pending]);
            $order->update(['payment_status' => PaymentStatus::Unpaid]);

            return $order;
        });
    }

    public function settleSandbox(Order $order): void
    {
        $payment = $order->payment;
        if ($payment->status === PaymentRecordStatus::Success || $payment->payment_method === PaymentMethod::CashOnDelivery) {
            return;
        }
        // Test rule: a payer number ending in 0000 simulates a refused payment.
        if (str_ends_with((string) $payment->payer_phone, '0000')) {
            $this->failPayment($order);

            return;
        }
        $this->confirmPayment($order, null, 'SBX-'.Str::upper(Str::random(10)));
    }

    public function confirmPayment(Order $order, ?User $actor, ?string $ref = null): Order
    {
        $order = DB::transaction(function () use ($order, $ref) {
            $order = Order::lockForUpdate()->findOrFail($order->id);
            $payment = $order->payment;
            if ($order->status === OrderStatus::Cancelled) {
                throw new ApiException('Impossible de payer une commande annulée.', 'order_cancelled', 409);
            }
            if ($payment->status === PaymentRecordStatus::Success) {
                return $order; // idempotent
            }
            $payment->update(['status' => PaymentRecordStatus::Success, 'paid_at' => now(), 'transaction_ref' => $ref ?? $payment->transaction_ref]);
            $order->update(['payment_status' => PaymentStatus::Paid]);

            return $order;
        });
        Notifier::to($order->user_id, NotificationType::Payment, 'Paiement reçu', "Le paiement de la commande {$order->order_number} est confirmé.", ['order_number' => $order->order_number]);

        return $order->refresh();
    }

    public function failPayment(Order $order): void
    {
        $order->payment->update(['status' => PaymentRecordStatus::Failed]);
        $order->update(['payment_status' => PaymentStatus::Failed]);
        Notifier::to($order->user_id, NotificationType::Payment, 'Paiement refusé', "Le paiement de la commande {$order->order_number} a échoué. Vous pouvez réessayer.", ['order_number' => $order->order_number]);
    }

    /** Applies a status change if the state machine allows it; cancelling puts the stock back. */
    public function transition(Order $order, OrderStatus $target, User $actor, ?string $note = null): Order
    {
        $order = DB::transaction(function () use ($order, $target, $actor, $note) {
            $order = Order::lockForUpdate()->findOrFail($order->id);
            if (! $order->status->canBecome($target)) {
                throw new ApiException("Transition impossible : {$order->status->value} → {$target->value}.", 'invalid_transition', 409,
                    ['from' => $order->status->value, 'allowed' => array_map(fn ($s) => $s->value, $order->status->next())]);
            }
            $from = $order->status;
            $order->status = $target;
            $delivery = $order->delivery;

            if ($target === OrderStatus::Cancelled) {
                $order->cancelled_at = now();
                foreach ($order->items()->orderBy('product_id')->get() as $item) {
                    $product = Product::withTrashed()->lockForUpdate()->find($item->product_id);
                    $product->increment('stock_quantity', $item->quantity);
                    StockMovement::create(['product_id' => $product->id, 'user_id' => $actor->id, 'movement_type' => MovementType::Return->value,
                        'quantity' => $item->quantity, 'stock_after' => $product->stock_quantity + 0, 'reason' => "Annulation {$order->order_number}",
                        'reference_type' => 'order', 'reference_id' => $order->id]);
                }
                if ($order->payment_status === PaymentStatus::Paid) {
                    $order->payment_status = PaymentStatus::Refunded;
                    $order->payment->update(['status' => PaymentRecordStatus::Refunded]);
                }
                $delivery?->update(['status' => DeliveryStatus::Failed]);
            }
            if ($target === OrderStatus::Shipped) {
                $delivery?->update(['status' => DeliveryStatus::Shipped, 'shipped_at' => now()]);
            }
            if ($target === OrderStatus::Delivered) {
                $delivery?->update(['status' => DeliveryStatus::Delivered, 'delivered_at' => now()]);
                // Cash on delivery is settled when the parcel is handed over.
                if ($order->payment->payment_method === PaymentMethod::CashOnDelivery && $order->payment_status !== PaymentStatus::Paid) {
                    $order->payment->update(['status' => PaymentRecordStatus::Success, 'paid_at' => now()]);
                    $order->payment_status = PaymentStatus::Paid;
                }
            }
            $order->save();
            $order->history()->create(['user_id' => $actor->id, 'from_status' => $from->value, 'to_status' => $target->value, 'note' => $note]);

            return $order;
        });

        $labels = ['confirmed' => 'confirmée', 'processing' => 'en préparation', 'shipped' => 'expédiée', 'delivered' => 'livrée', 'cancelled' => 'annulée'];
        Notifier::to($order->user_id, $target === OrderStatus::Shipped || $target === OrderStatus::Delivered ? NotificationType::Delivery : NotificationType::Order,
            'Commande '.($labels[$target->value] ?? $target->value), "Votre commande {$order->order_number} est {$labels[$target->value]}.", ['order_number' => $order->order_number]);
        Log::info('order.transition', ['order' => $order->order_number, 'to' => $target->value, 'by' => $actor->id]);

        return $order->refresh();
    }
}
