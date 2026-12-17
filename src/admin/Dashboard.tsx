import { Link } from 'react-router'
import { formatPrice } from '../lib/format'
import { Badge, Loading, orderTone, panel, useL, useResource } from './shared'

type Stats = {
  revenue_today: number; revenue_month: number; revenue_total: number; orders_today: number
  orders_by_status: Record<string, number>; customers: number; products: number; low_stock: number; pending_requests: number
  top_products: { name: string; units: number; revenue: number }[]
  recent_orders: { order_number: string; customer: string | null; status: string; total_amount: number; created_at: string }[]
}

export default function Dashboard() {
  const l = useL()
  const { data, error } = useResource<{ data: Stats }>('/admin/dashboard')
  if (!data) return <Loading error={error} />
  const s = data.data
  const tiles = [
    [l('CA aujourd’hui', 'Revenue today'), formatPrice(s.revenue_today), ''],
    [l('CA du mois', 'Revenue this month'), formatPrice(s.revenue_month), ''],
    [l('Commandes aujourd’hui', 'Orders today'), String(s.orders_today), ''],
    [l('Clients', 'Customers'), String(s.customers), ''],
    [l('Produits', 'Products'), String(s.products), ''],
    [l('Stock faible', 'Low stock'), String(s.low_stock), '/admin/stock'],
    [l('Demandes en attente', 'Pending requests'), String(s.pending_requests), '/admin/demandes'],
    [l('CA total', 'Total revenue'), formatPrice(s.revenue_total), ''],
  ]
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[26px] font-bold">{l('Vue d’ensemble', 'Overview')}</h1>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map(([label, value, to]) => {
          const inner = (<><p className="text-[12px] text-muted">{label}</p><p className="mt-2 text-[24px] font-bold">{value}</p></>)
          return to ? <Link key={label} to={to} className={`${panel} p-5 hover:border-accent`}>{inner}</Link> : <div key={label} className={`${panel} p-5`}>{inner}</div>
        })}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className={`${panel} p-5`}>
          <h2 className="text-[16px] font-semibold">{l('Commandes par statut', 'Orders by status')}</h2>
          <ul className="mt-3 space-y-2 text-[13px]">
            {Object.entries(s.orders_by_status).map(([k, v]) => (<li key={k} className="flex justify-between"><Badge tone={orderTone(k)}>{k}</Badge><span className="font-semibold">{v}</span></li>))}
          </ul>
        </section>
        <section className={`${panel} p-5`}>
          <h2 className="text-[16px] font-semibold">{l('Meilleures ventes', 'Top sellers')}</h2>
          <ul className="mt-3 space-y-2 text-[13px]">
            {s.top_products.map((p) => (<li key={p.name} className="flex justify-between gap-3"><span>{p.name}</span><span className="text-muted">{p.units} · {formatPrice(p.revenue)}</span></li>))}
            {!s.top_products.length && <li className="text-muted">—</li>}
          </ul>
        </section>
      </div>
      <section className={`${panel} p-5`}>
        <h2 className="text-[16px] font-semibold">{l('Dernières commandes', 'Latest orders')}</h2>
        <ul className="mt-3 divide-y divide-line text-[13px]">
          {s.recent_orders.map((o) => (<li key={o.order_number} className="flex flex-wrap justify-between gap-2 py-2"><span>{o.order_number} · {o.customer}</span><span><Badge tone={orderTone(o.status)}>{o.status}</Badge> {formatPrice(o.total_amount)}</span></li>))}
        </ul>
      </section>
    </div>
  )
}
