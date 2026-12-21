import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { api } from '../lib/api'
import { formatPrice } from '../lib/format'
import type { Order } from '../lib/types'
import { Badge, btn, errMessage, inputCls, Loading, Notice, orderTone, Pager, panel, td, th, useL, useResource, type Page } from './shared'

const STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']

function Detail({ number, onClose, onChange }: { number: string; onClose: () => void; onChange: () => void }) {
  const l = useL()
  const { data, reload } = useResource<{ data: Order }>(`/admin/orders/${number}`)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  if (!data) return <Loading />
  const o = data.data

  const run = async (fn: () => Promise<unknown>) => {
    try {
      await fn()
      setMsg({ ok: true, text: '✓' })
      reload()
      onChange()
    } catch (err) {
      setMsg({ ok: false, text: errMessage(err) })
    }
  }
  const setStatus = (status: string) => {
    const note = status === 'cancelled' ? window.prompt(l('Motif de l’annulation (facultatif)', 'Cancellation reason (optional)')) : null
    if (status === 'cancelled' && note === null) return
    void run(() => api(`/admin/orders/${number}/status`, { method: 'POST', body: { status, note: note || undefined } }))
  }
  const saveDelivery = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const d = new FormData(e.currentTarget)
    void run(() => api(`/admin/orders/${number}/delivery`, { method: 'PATCH', body: { carrier: String(d.get('carrier')) || null, tracking_number: String(d.get('tracking_number')) || null } }))
  }
  const confirmPayment = () => {
    const ref = window.prompt(l('Référence de la transaction (facultatif)', 'Transaction reference (optional)'))
    if (ref === null) return
    void run(() => api(`/admin/orders/${number}/payment/confirm`, { method: 'POST', body: { transaction_ref: ref || undefined } }))
  }

  return (
    <div className={`${panel} flex flex-col gap-4 p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-[18px] font-bold">{o.order_number}</h2><button type="button" className={btn()} onClick={onClose}>✕</button></div>
      <p className="text-[13px]"><Badge tone={orderTone(o.status)}>{o.status}</Badge> <Badge tone={orderTone(o.payment_status)}>{o.payment_status}</Badge> · {o.customer?.name} · {o.customer?.email} · {o.customer?.phone}</p>
      <ul className="divide-y divide-line text-[13px]">{o.items?.map((i) => (<li key={i.product_id} className="flex justify-between py-1"><span>{i.name} × {i.quantity}</span><span>{formatPrice(i.line_total)}</span></li>))}</ul>
      <p className="text-[13px]">{l('Total', 'Total')} <strong>{formatPrice(o.total_amount)}</strong> ({l('dont TVA', 'incl. VAT')} {formatPrice(o.vat_amount)}, {l('livraison', 'delivery')} {formatPrice(o.shipping_fee)})</p>
      {o.customer_note && <p className="rounded bg-soft p-2 text-[12px]">{o.customer_note}</p>}
      <p className="text-[12px] text-muted">{o.payment?.method} · {o.payment?.payer_phone} {o.payment?.transaction_ref && `· ${o.payment.transaction_ref}`}</p>

      <div className="flex flex-wrap gap-2">
        {o.status === 'pending' && <button type="button" className={btn('primary')} onClick={() => void run(() => api(`/admin/orders/${number}/validate`, { method: 'POST' }))}>{l('Valider la commande', 'Validate order')}</button>}
        {o.next_statuses.filter((s) => !(o.status === 'pending' && s === 'confirmed')).map((s) => (<button key={s} type="button" className={btn(s === 'cancelled' ? 'danger' : 'soft')} onClick={() => setStatus(s)}>→ {s}</button>))}
        {o.payment_status !== 'paid' && o.status !== 'cancelled' && <button type="button" className={btn()} onClick={confirmPayment}>{l('Confirmer le paiement', 'Confirm payment')}</button>}
      </div>
      {msg && <Notice ok={msg.ok}>{msg.text}</Notice>}

      <form onSubmit={saveDelivery} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <input name="carrier" defaultValue={o.delivery?.carrier ?? ''} placeholder={l('Transporteur', 'Carrier')} className={inputCls} aria-label={l('Transporteur', 'Carrier')} />
        <input name="tracking_number" defaultValue={o.delivery?.tracking_number ?? ''} placeholder={l('N° de suivi', 'Tracking no.')} className={inputCls} aria-label={l('N° de suivi', 'Tracking no.')} />
        <button className={btn()} type="submit">{l('Enregistrer la livraison', 'Save delivery')}</button>
      </form>
      <p className="text-[12px] text-muted">{l('Livraison', 'Delivery')} : {o.delivery?.status} · {o.delivery?.recipient_name}, {o.delivery?.address}, {o.delivery?.city} · {o.delivery?.recipient_phone}</p>
      <ol className="space-y-1 text-[12px]">{o.history?.map((h, i) => (<li key={i}>● {h.to} · {new Date(h.at).toLocaleString()} {h.note && `— ${h.note}`}</li>))}</ol>
    </div>
  )
}

export default function Orders() {
  const l = useL()
  // Liens depuis le tableau de bord : ?statut=pending filtre la liste, ?commande=N° ouvre le détail.
  const [params] = useSearchParams()
  const initialStatus = params.get('statut') ?? ''
  const [status, setStatus] = useState(STATUSES.includes(initialStatus) ? initialStatus : '')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState<string | null>(params.get('commande'))
  const { data, error, reload } = useResource<Page<Order>>('/admin/orders', { status, q, page, per_page: 15 })
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-[26px] font-bold">{l('Commandes & livraisons', 'Orders & deliveries')}</h1>
      <div className="flex flex-wrap gap-3">
        <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} placeholder={l('N° de commande, client…', 'Order no., customer…')} aria-label={l('Rechercher', 'Search')} className={`${inputCls} max-w-[280px]`} />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }} aria-label={l('Statut', 'Status')} className={`${inputCls} max-w-[200px]`}><option value="">{l('Tous les statuts', 'All statuses')}</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
      </div>
      {open && <Detail key={open} number={open} onClose={() => setOpen(null)} onChange={reload} />}
      <div className={`${panel} overflow-x-auto`}>
        {!data ? <Loading error={error} /> : (
          <table className="w-full min-w-[720px]">
            <thead><tr><th className={th}>N°</th><th className={th}>{l('Client', 'Customer')}</th><th className={th}>{l('Date', 'Date')}</th><th className={th}>{l('Total', 'Total')}</th><th className={th}>{l('Statut', 'Status')}</th><th className={th}>{l('Paiement', 'Payment')}</th><th className={th} /></tr></thead>
            <tbody className="divide-y divide-line">
              {data.data.map((o) => (<tr key={o.id}><td className={td}>{o.order_number}</td><td className={td}>{o.customer?.name}</td><td className={td}>{new Date(o.created_at).toLocaleDateString()}</td><td className={td}>{formatPrice(o.total_amount)}</td><td className={td}><Badge tone={orderTone(o.status)}>{o.status}</Badge></td><td className={td}><Badge tone={orderTone(o.payment_status)}>{o.payment_status}</Badge></td><td className={td}><button type="button" className={btn()} onClick={() => setOpen(o.order_number)}>{l('Ouvrir', 'Open')}</button></td></tr>))}
            </tbody>
          </table>
        )}
        {data && <Pager page={data.current_page} last={data.last_page} onPage={setPage} />}
      </div>
    </div>
  )
}
