<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\DeliveryStatus;
use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Exceptions\ApiException;
use App\Http\Controllers\Api\CatalogueController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Delivery;
use App\Models\Order;
use App\Services\OrderService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class OrderAdminController extends Controller
{
    public function __construct(private OrderService $orders) {}

    private function find(string $number): Order
    {
        return Order::where('order_number', $number)->with([...OrderController::WITH, 'user'])->firstOrFail();
    }

    public function index(Request $request)
    {
        $request->validate([
            'status' => ['nullable', Rule::enum(OrderStatus::class)], 'payment_status' => ['nullable', Rule::enum(PaymentStatus::class)],
            'from' => ['nullable', 'date'], 'to' => ['nullable', 'date', 'after_or_equal:from'], 'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);
        $q = Order::query()->with([...OrderController::WITH, 'user'])->latest('id');
        foreach (['status', 'payment_status'] as $f) {
            if ($request->filled($f)) {
                $q->where($f, $request->query($f));
            }
        }
        if ($request->filled('from')) {
            $q->whereDate('created_at', '>=', $request->query('from'));
        }
        if ($request->filled('to')) {
            $q->whereDate('created_at', '<=', $request->query('to'));
        }
        if ($request->filled('q')) {
            $like = CatalogueController::like($request->query('q'));
            $q->where(fn ($w) => $w->where('order_number', 'like', $like)->orWhereHas('user', fn ($u) => $u->where('name', 'like', $like)->orWhere('email', 'like', $like)));
        }

        return OrderResource::collection($q->paginate($request->integer('per_page', 20)));
    }

    public function show(string $number)
    {
        return new OrderResource($this->find($number));
    }

    /** "Validate" an order = pending → confirmed. */
    public function validateOrder(Request $request, string $number)
    {
        $order = $this->orders->transition($this->find($number), OrderStatus::Confirmed, $request->user(), $request->input('note', 'Commande validée'));

        return new OrderResource($this->find($order->order_number));
    }

    public function updateStatus(Request $request, string $number)
    {
        $data = $request->validate(['status' => ['required', Rule::enum(OrderStatus::class)], 'note' => ['nullable', 'string', 'max:255']]);
        $order = $this->orders->transition($this->find($number), OrderStatus::from($data['status']), $request->user(), $data['note'] ?? null);

        return new OrderResource($this->find($order->order_number));
    }

    public function confirmPayment(Request $request, string $number)
    {
        $data = $request->validate(['transaction_ref' => ['nullable', 'string', 'max:120', Rule::unique('payments', 'transaction_ref')->ignore($this->find($number)->payment?->id)]]);
        $this->orders->confirmPayment($this->find($number), $request->user(), $data['transaction_ref'] ?? null);

        return new OrderResource($this->find($number));
    }

    // ---- Deliveries -----------------------------------------------------------------------
    public function deliveries(Request $request)
    {
        $request->validate(['status' => ['nullable', Rule::enum(DeliveryStatus::class)]]);
        $q = Delivery::with('order:id,order_number,status')->latest('id');
        if ($request->filled('status')) {
            $q->where('status', $request->query('status'));
        }

        return response()->json($q->paginate($request->integer('per_page', 20))->through(fn ($d) => [
            'id' => $d->id, 'order_number' => $d->order->order_number, 'order_status' => $d->order->status->value, 'status' => $d->status->value,
            'recipient_name' => $d->recipient_name, 'recipient_phone' => $d->recipient_phone, 'address' => $d->delivery_address, 'city' => $d->city,
            'carrier' => $d->carrier, 'tracking_number' => $d->tracking_number,
            'shipped_at' => $d->shipped_at?->toIso8601String(), 'delivered_at' => $d->delivered_at?->toIso8601String(),
        ]));
    }

    /** Carrier/tracking and the in-transit step (the order status itself moves via /status). */
    public function updateDelivery(Request $request, string $number)
    {
        $order = $this->find($number);
        $data = $request->validate([
            'carrier' => ['nullable', 'string', 'max:80'], 'tracking_number' => ['nullable', 'string', 'max:120'],
            'status' => ['sometimes', Rule::in(['in_transit'])],
        ]);
        if (isset($data['status']) && $order->delivery->status !== DeliveryStatus::Shipped) {
            throw new ApiException("Le colis doit d'abord être expédié.", 'invalid_transition', 409);
        }
        if ($order->status === OrderStatus::Cancelled) {
            throw new ApiException('Commande annulée.', 'order_cancelled', 409);
        }
        $order->delivery->update($data);

        return new OrderResource($this->find($number));
    }
}
