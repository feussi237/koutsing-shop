<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\OrderStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use App\Models\SparePartsRequest;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    /** Revenue counts every order that is not cancelled. */
    private function sales()
    {
        return Order::where('status', '!=', OrderStatus::Cancelled->value);
    }

    public function stats()
    {
        $today = now()->startOfDay();
        $month = now()->startOfMonth();

        return response()->json(['data' => [
            'revenue_today' => (float) $this->sales()->where('created_at', '>=', $today)->sum('total_amount'),
            'revenue_month' => (float) $this->sales()->where('created_at', '>=', $month)->sum('total_amount'),
            'revenue_total' => (float) $this->sales()->sum('total_amount'),
            'orders_today' => Order::where('created_at', '>=', $today)->count(),
            'orders_by_status' => collect(OrderStatus::cases())->mapWithKeys(fn ($s) => [$s->value => Order::where('status', $s->value)->count()]),
            'customers' => User::where('role', UserRole::Customer->value)->count(),
            'products' => Product::count(),
            'low_stock' => Product::whereColumn('stock_quantity', '<=', 'low_stock_threshold')->count(),
            'pending_requests' => SparePartsRequest::where('status', 'pending')->count(),
            'top_products' => DB::table('order_items')->join('orders', 'orders.id', '=', 'order_items.order_id')->where('orders.status', '!=', 'cancelled')
                ->select('order_items.product_name as name', DB::raw('sum(order_items.quantity) as units'), DB::raw('sum(order_items.quantity * order_items.unit_price) as revenue'))
                ->groupBy('order_items.product_id', 'order_items.product_name')->orderByDesc('units')->limit(5)->get()
                ->map(fn ($r) => ['name' => $r->name, 'units' => (int) $r->units, 'revenue' => (float) $r->revenue]),
            'recent_orders' => Order::with('user:id,name')->latest('id')->limit(5)->get()
                ->map(fn ($o) => ['order_number' => $o->order_number, 'customer' => $o->user?->name, 'status' => $o->status->value, 'total_amount' => (float) $o->total_amount, 'created_at' => $o->created_at?->toIso8601String()]),
        ]]);
    }

    /** Sales / inventory / customers reports; add ?format=csv to download. */
    public function report(Request $request, string $type)
    {
        $request->validate(['from' => ['nullable', 'date'], 'to' => ['nullable', 'date', 'after_or_equal:from'], 'group' => ['nullable', 'in:day,month'], 'format' => ['nullable', 'in:json,csv']]);
        $from = $request->query('from', now()->subDays(29)->toDateString());
        $to = $request->query('to', now()->toDateString());

        [$headers, $rows] = match ($type) {
            'sales' => $this->salesReport($from, $to, $request->query('group', 'day')),
            'products' => $this->productsReport($from, $to),
            'inventory' => $this->inventoryReport(),
            'customers' => $this->customersReport($from, $to),
            default => abort(404),
        };

        if ($request->query('format') === 'csv') {
            return response()->streamDownload(function () use ($headers, $rows) {
                $out = fopen('php://output', 'w');
                fwrite($out, "\xEF\xBB\xBF"); // UTF-8 BOM so Excel shows accents correctly
                fputcsv($out, $headers, ';');
                foreach ($rows as $row) {
                    // Neutralise spreadsheet formula injection from user-supplied text.
                    fputcsv($out, array_map(fn ($v) => is_string($v) && preg_match('/^[=+\-@\t\r]/', $v) ? "'".$v : $v, array_values($row)), ';');
                }
                fclose($out);
            }, "rapport-$type-$from-$to.csv", ['Content-Type' => 'text/csv; charset=UTF-8']);
        }

        return response()->json(['type' => $type, 'from' => $from, 'to' => $to, 'headers' => $headers, 'data' => $rows]);
    }

    private function salesReport(string $from, string $to, string $group): array
    {
        $fmt = $group === 'month' ? '%Y-%m' : '%Y-%m-%d';
        $rows = $this->sales()->whereDate('created_at', '>=', $from)->whereDate('created_at', '<=', $to)
            ->select(DB::raw("DATE_FORMAT(created_at, '$fmt') as period"), DB::raw('count(*) as orders'), DB::raw('sum(total_amount) as revenue'), DB::raw('sum(vat_amount) as vat'))
            ->groupBy('period')->orderBy('period')->get()->map(fn ($r) => ['period' => $r->period, 'orders' => (int) $r->orders, 'revenue' => (float) $r->revenue, 'vat' => (float) $r->vat])->all();

        return [['Période', 'Commandes', 'Chiffre d\'affaires', 'TVA incluse'], $rows];
    }

    private function productsReport(string $from, string $to): array
    {
        $rows = DB::table('order_items')->join('orders', 'orders.id', '=', 'order_items.order_id')->where('orders.status', '!=', 'cancelled')
            ->whereDate('orders.created_at', '>=', $from)->whereDate('orders.created_at', '<=', $to)
            ->select('order_items.product_sku as sku', 'order_items.product_name as name', DB::raw('sum(order_items.quantity) as units'), DB::raw('sum(order_items.quantity * order_items.unit_price) as revenue'))
            ->groupBy('order_items.product_id', 'order_items.product_sku', 'order_items.product_name')->orderByDesc('units')->get()
            ->map(fn ($r) => ['sku' => $r->sku, 'name' => $r->name, 'units' => (int) $r->units, 'revenue' => (float) $r->revenue])->all();

        return [['Référence', 'Produit', 'Unités vendues', 'Chiffre d\'affaires'], $rows];
    }

    private function inventoryReport(): array
    {
        $rows = Product::orderBy('stock_quantity')->get(['sku', 'name', 'stock_quantity', 'low_stock_threshold', 'price'])
            ->map(fn ($p) => ['sku' => $p->sku, 'name' => $p->name, 'stock' => $p->stock_quantity, 'threshold' => $p->low_stock_threshold, 'value' => (float) $p->price * $p->stock_quantity])->all();

        return [['Référence', 'Produit', 'Stock', 'Seuil', 'Valeur du stock'], $rows];
    }

    private function customersReport(string $from, string $to): array
    {
        $rows = User::where('role', UserRole::Customer->value)->whereDate('created_at', '>=', $from)->whereDate('created_at', '<=', $to)
            ->withCount('orders')->orderByDesc('id')->get()->map(fn ($u) => ['name' => $u->name, 'email' => $u->email, 'phone' => $u->phone, 'registered' => $u->created_at?->toDateString(), 'orders' => $u->orders_count])->all();

        return [['Nom', 'E-mail', 'Téléphone', 'Inscrit le', 'Commandes'], $rows];
    }
}
