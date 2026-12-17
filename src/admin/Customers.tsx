import { useState } from 'react'
import { api } from '../lib/api'
import { formatPrice } from '../lib/format'
import { Badge, btn, inputCls, Loading, Pager, panel, td, th, useL, useResource, type Page } from './shared'

type Customer = { id: number; name: string; email: string; phone: string; is_active: boolean; created_at: string; orders_count: number; total_spent: number }

export default function Customers() {
  const l = useL()
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const { data, error, reload } = useResource<Page<Customer>>('/admin/customers', { q, page })
  const toggle = async (c: Customer) => {
    if (c.is_active && !window.confirm(l(`Désactiver ${c.name} ? Il sera déconnecté.`, `Deactivate ${c.name}? They will be signed out.`))) return
    await api(`/admin/customers/${c.id}`, { method: 'PATCH', body: { is_active: !c.is_active } })
    reload()
  }
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-[26px] font-bold">{l('Clients', 'Customers')}</h1>
      <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} placeholder={l('Nom, e-mail, téléphone…', 'Name, e-mail, phone…')} aria-label={l('Rechercher', 'Search')} className={`${inputCls} max-w-[320px]`} />
      <div className={`${panel} overflow-x-auto`}>
        {!data ? <Loading error={error} /> : (
          <table className="w-full min-w-[720px]">
            <thead><tr><th className={th}>{l('Client', 'Customer')}</th><th className={th}>{l('Contact', 'Contact')}</th><th className={th}>{l('Commandes', 'Orders')}</th><th className={th}>{l('Total dépensé', 'Total spent')}</th><th className={th}>{l('Statut', 'Status')}</th><th className={th} /></tr></thead>
            <tbody className="divide-y divide-line">
              {data.data.map((c) => (<tr key={c.id}><td className={td}><strong>{c.name}</strong></td><td className={td}>{c.email}<br /><span className="text-muted">{c.phone}</span></td><td className={td}>{c.orders_count}</td><td className={td}>{formatPrice(c.total_spent)}</td><td className={td}><Badge tone={c.is_active ? 'ok' : 'bad'}>{c.is_active ? l('Actif', 'Active') : l('Désactivé', 'Disabled')}</Badge></td><td className={td}><button type="button" className={btn(c.is_active ? 'danger' : 'soft')} onClick={() => void toggle(c)}>{c.is_active ? l('Désactiver', 'Deactivate') : l('Réactiver', 'Reactivate')}</button></td></tr>))}
            </tbody>
          </table>
        )}
        {data && <Pager page={data.current_page} last={data.last_page} onPage={setPage} />}
      </div>
    </div>
  )
}
