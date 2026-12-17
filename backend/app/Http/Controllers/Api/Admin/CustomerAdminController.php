<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\OrderStatus;
use App\Enums\UserRole;
use App\Exceptions\ApiException;
use App\Http\Controllers\Api\CatalogueController;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;

class CustomerAdminController extends Controller
{
    private function row(User $u): array
    {
        return [
            'id' => $u->id, 'name' => $u->name, 'email' => $u->email, 'phone' => $u->phone, 'is_active' => $u->is_active,
            'created_at' => $u->created_at?->toIso8601String(),
            'orders_count' => (int) ($u->orders_count ?? 0),
            'total_spent' => (float) ($u->total_spent ?? 0),
        ];
    }

    private function base()
    {
        return User::query()->where('role', UserRole::Customer->value)->withCount('orders')
            ->withSum(['orders as total_spent' => fn ($q) => $q->where('status', '!=', OrderStatus::Cancelled->value)], 'total_amount');
    }

    public function index(Request $request)
    {
        $q = $this->base()->latest('id');
        if ($request->filled('q')) {
            $like = CatalogueController::like($request->query('q'));
            $q->where(fn ($w) => $w->where('name', 'like', $like)->orWhere('email', 'like', $like)->orWhere('phone', 'like', $like));
        }
        if ($request->filled('active')) {
            $q->where('is_active', $request->boolean('active'));
        }

        return response()->json($q->paginate(min($request->integer('per_page', 20), 100))->through(fn ($u) => $this->row($u)));
    }

    public function show(int $id)
    {
        $u = $this->base()->with(['addresses', 'orders' => fn ($q) => $q->latest('id')->limit(10)])->findOrFail($id);

        return response()->json(['data' => $this->row($u) + [
            'addresses' => $u->addresses->map(fn ($a) => ['id' => $a->id, 'label' => $a->label, 'address_line' => $a->address_line, 'city' => $a->city, 'is_default' => $a->is_default]),
            'recent_orders' => $u->orders->map(fn ($o) => ['order_number' => $o->order_number, 'status' => $o->status->value, 'total_amount' => (float) $o->total_amount, 'created_at' => $o->created_at?->toIso8601String()]),
        ]]);
    }

    /** Activate / deactivate (orders are kept: customers are never hard-deleted). */
    public function update(Request $request, int $id)
    {
        $data = $request->validate(['is_active' => ['required', 'boolean']]);
        $user = User::where('role', UserRole::Customer->value)->findOrFail($id);
        $user->forceFill(['is_active' => $data['is_active']])->save();
        if (! $user->is_active) {
            $user->apiTokens()->delete();
        }

        return response()->json(['data' => $this->row($this->base()->findOrFail($id))]);
    }
}
