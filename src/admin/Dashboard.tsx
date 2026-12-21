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
  const tiles: [string, string, string][] = [
    [l('CA aujourd’hui', 'Revenue today'), formatPrice(s.revenue_today), '/admin/rapports'],
    [l('CA du mois', 'Revenue this month'), formatPrice(s.revenue_month), '/admin/rapports'],
    [l('Commandes aujourd’hui', 'Orders today'), String(s.orders_today), '/admin/commandes'],
    [l('Clients', 'Customers'), String(s.customers), '/admin/clients'],
    [l('Produits', 'Products'), String(s.products), '/admin/produits'],
    [l('Stock faible', 'Low stock'), String(s.low_stock), '/admin/stock'],
    [l('Demandes en attente', 'Pending requests'), String(s.pending_requests), '/admin/demandes'],
    [l('CA total', 'Total revenue'), formatPrice(s.revenue_total), '/admin/rapports'],
  ]
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[26px] font-bold">{l('Vue d’ensemble', 'Overview')}</h1>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map(([label, value, to]) => {
          return (
            <Link key={label} to={to} className={`${panel} block p-5 transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-accent`}>
              <p className="text-[12px] text-muted">{label}</p>
              <p className="mt-2 text-[24px] font-bold">{value}</p>
              <p className="mt-2 text-[11px] font-medium text-accent">{l('Voir le détail', 'View details')} →</p>
            </Link>
          )
        })}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className={`${panel} p-5`}>
          <h2 className="text-[16px] font-semibold">{l('Commandes par statut', 'Orders by status')}</h2>
          <ul className="mt-3 space-y-2 text-[13px]">
            {Object.entries(s.orders_by_status).map(([k, v]) => (<li key={k}><Link to={`/admin/commandes?statut=${k}`} className="flex justify-between rounded px-1 py-[2px] hover:bg-soft"><Badge tone={orderTone(k)}>{k}</Badge><span className="font-semibold">{v}</span></Link></li>))}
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
          {s.recent_orders.map((o) => (<li key={o.order_number}><Link to={`/admin/commandes?commande=${encodeURIComponent(o.order_number)}`} className="flex flex-wrap justify-between gap-2 px-1 py-2 hover:bg-soft"><span>{o.order_number} · {o.customer}</span><span><Badge tone={orderTone(o.status)}>{o.status}</Badge> {formatPrice(o.total_amount)}</span></Link></li>))}
        </ul>
      </section>
    </div>
  )
}
