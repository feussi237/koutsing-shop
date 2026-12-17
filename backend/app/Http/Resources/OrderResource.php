<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Order */
class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'order_number' => $this->order_number,
            'status' => $this->status->value,
            'payment_status' => $this->payment_status->value,
            'subtotal' => (float) $this->subtotal,
            'shipping_fee' => (float) $this->shipping_fee,
            'vat_amount' => (float) $this->vat_amount,
            'total_amount' => (float) $this->total_amount,
            'customer_note' => $this->customer_note,
            'can_cancel' => $this->status->canBecome(\App\Enums\OrderStatus::Cancelled),
            'next_statuses' => array_map(fn ($s) => $s->value, $this->status->next()),
            'created_at' => $this->created_at?->toIso8601String(),
            'customer' => $this->when($request->user()?->role === \App\Enums\UserRole::Admin, fn () => $this->user ? ['id' => $this->user->id, 'name' => $this->user->name, 'email' => $this->user->email, 'phone' => $this->user->phone] : null),
            'items' => $this->whenLoaded('items', fn () => $this->items->map(fn ($i) => [
                'product_id' => $i->product_id, 'slug' => $i->product?->slug, 'name' => $i->product_name, 'sku' => $i->product_sku,
                'quantity' => $i->quantity, 'unit_price' => (float) $i->unit_price, 'line_total' => (float) $i->unit_price * $i->quantity,
                'image' => $i->product?->images->first()?->url(),
            ])),
            'payment' => $this->whenLoaded('payment', fn () => $this->payment ? [
                'method' => $this->payment->payment_method->value, 'status' => $this->payment->status->value,
                'payer_phone' => $this->payment->payer_phone, 'transaction_ref' => $this->payment->transaction_ref,
                'paid_at' => $this->payment->paid_at?->toIso8601String(),
            ] : null),
            'delivery' => $this->whenLoaded('delivery', fn () => $this->delivery ? [
                'status' => $this->delivery->status->value, 'recipient_name' => $this->delivery->recipient_name,
                'recipient_phone' => $this->delivery->recipient_phone, 'address' => $this->delivery->delivery_address, 'city' => $this->delivery->city,
                'carrier' => $this->delivery->carrier, 'tracking_number' => $this->delivery->tracking_number,
                'shipped_at' => $this->delivery->shipped_at?->toIso8601String(), 'delivered_at' => $this->delivery->delivered_at?->toIso8601String(),
            ] : null),
            'history' => $this->whenLoaded('history', fn () => $this->history->map(fn ($h) => [
                'from' => $h->from_status, 'to' => $h->to_status, 'note' => $h->note, 'at' => $h->created_at?->toIso8601String(),
            ])),
        ];
    }
}
