<?php

namespace App\Http\Controllers\Api;

use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Services\OrderService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class OrderController extends Controller
{
    public const WITH = ['items.product.images', 'payment', 'delivery', 'history'];

    public function __construct(private OrderService $orders) {}

    /** Ownership is enforced in the query: someone else's order is a 404, never a 403 (no IDOR, no enumeration). */
    private function own(Request $request, string $number): Order
    {
        return Order::where('user_id', $request->user()->id)->where('order_number', $number)->with(self::WITH)->firstOrFail();
    }

    public function index(Request $request)
    {
        $request->validate(['status' => ['nullable', Rule::enum(OrderStatus::class)]]);
        $q = Order::where('user_id', $request->user()->id)->with(self::WITH)->latest('id');
        if ($request->filled('status')) {
            $q->where('status', $request->query('status'));
        }

        return OrderResource::collection($q->paginate(min((int) $request->query('per_page', 10), 50)));
    }

    public function show(Request $request, string $number)
    {
        return new OrderResource($this->own($request, $number));
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'address_id' => ['required', 'integer'],
            'payment_method' => ['required', Rule::enum(PaymentMethod::class)],
            'payer_phone' => ['nullable', 'string', 'regex:'.\App\Support\Phone::REGEX, 'required_if:payment_method,mobile_money'],
            'customer_note' => ['nullable', 'string', 'max:500'],
        ]);
        $data['idempotency_key'] = $request->header('Idempotency-Key') ? substr($request->header('Idempotency-Key'), 0, 80) : null;

        [$order, $created] = $this->orders->place($request->user(), $data);

        return (new OrderResource($order->load(self::WITH)))->response()->setStatusCode($created ? 201 : 200);
    }

    public function cancel(Request $request, string $number)
    {
        $order = $this->own($request, $number);
        $data = $request->validate(['reason' => ['nullable', 'string', 'max:255']]);
        // Customers can cancel only before the parcel leaves (state machine allows pending/confirmed/processing).
        $order = $this->orders->transition($order, OrderStatus::Cancelled, $request->user(), $data['reason'] ?? 'Annulée par le client');

        return new OrderResource($order->load(self::WITH));
    }

    /** (Re)choose the payment method / submit the mobile-money reference; settles at once on the sandbox driver. */
    public function pay(Request $request, string $number)
    {
        $order = $this->own($request, $number);
        $data = $request->validate([
            'payment_method' => ['required', Rule::enum(PaymentMethod::class)],
            'payer_phone' => ['nullable', 'string', 'regex:'.\App\Support\Phone::REGEX, 'required_if:payment_method,mobile_money'],
            'transaction_ref' => ['nullable', 'string', 'max:120', Rule::unique('payments', 'transaction_ref')->ignore($order->payment?->id)],
        ]);
        $order = $this->orders->updatePayment($order, $data);
        if (config('shop.payment_driver') === 'sandbox') {
            $this->orders->settleSandbox($order->refresh()->load('payment'));
        }

        return new OrderResource($this->own($request, $number));
    }
}
