import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { Field, button, card, container } from '../components/ui'
import { AddressForm } from './Checkout'
import { useAuth } from '../context/AuthContext'
import { useT } from '../i18n'
import { api, ApiError, type Paginated } from '../lib/api'
import { formatPrice } from '../lib/format'
import { strongPassword } from './Register'
import type { Address, Notification, Order, PartRequest } from '../lib/types'
import PhoneField from '../components/PhoneField'

type Status = { ok: boolean; text: string } | null
const Message = ({ status }: { status: Status }) => (
  <p role="status" className={`text-[12px] empty:hidden ${status?.ok ? 'text-success' : 'text-danger'}`}>{status?.text}</p>
)
const TABS = ['profile', 'orders', 'addresses', 'requests', 'notifications', 'security'] as const
type Tab = (typeof TABS)[number]
const date = (iso: string, lang: string) => new Date(iso).toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
const STATUS_STYLE: Record<string, string> = { pending: 'bg-warn-bg text-warn', confirmed: 'bg-soft', processing: 'bg-warn-bg text-warn', shipped: 'bg-soft', delivered: 'bg-success-bg text-success', cancelled: 'bg-accent-bg text-danger' }

function Profile() {
  const { t } = useT()
  const { user, refresh } = useAuth()
  const [status, setStatus] = useState<Status>(null)
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const d = new FormData(e.currentTarget)
    const body: Record<string, string> = { name: String(d.get('name')).trim(), phone: String(d.get('phone')).trim(), email: String(d.get('email')).trim() }
    if (body.email === user?.email) delete body.email
    else body.current_password = String(d.get('current_password') ?? '')
    try {
      await api('/me', { method: 'PATCH', body })
      await refresh()
      setStatus({ ok: true, text: `✓ ${t('acc.saved')}` })
    } catch (err) {
      setStatus({ ok: false, text: err instanceof ApiError ? Object.values(err.errors)[0]?.[0] ?? err.message : t('common.error') })
    }
  }
  return (
    <form onSubmit={submit} onChange={() => setStatus(null)} className={`${card} p-[23px]`}>
      <h2 className="text-[21px] font-bold">{t('acc.profile')}</h2>
      <div className="mt-6 grid gap-x-6 gap-y-5 sm:grid-cols-2">
        <Field label={t('acc.fullName')} name="name" defaultValue={user?.name} required wrapperClass="sm:col-span-2" />
        <Field label={t('auth.email')} name="email" type="email" defaultValue={user?.email} required hint={t('acc.emailHint')} />
        <PhoneField label={t('auth.phone')} name="phone" defaultValue={user?.phone} required />
        <Field label={t('acc.currentPassword')} name="current_password" type="password" autoComplete="current-password" hint={t('acc.currentPasswordHint')} />
      </div>
      <button type="submit" className={button('primary', 'mt-6 h-[46px] w-full max-w-[295px] text-[13px]')}>{t('common.save')}</button>
      <div className="mt-3"><Message status={status} /></div>
    </form>
  )
}

function OrderCard({ order, onChange }: { order: Order; onChange: () => void }) {
  const { t, lang } = useT()
  const [open, setOpen] = useState(false)
  const [msg, setMsg] = useState<Status>(null)
  const cancel = async () => {
    if (!window.confirm(t('acc.cancelConfirm'))) return
    try {
      await api(`/orders/${order.order_number}/cancel`, { method: 'POST' })
      onChange()
    } catch (err) {
      setMsg({ ok: false, text: err instanceof ApiError ? err.message : t('common.error') })
    }
  }
  const sendRef = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const ref = String(new FormData(e.currentTarget).get('ref') ?? '').trim()
    try {
      await api(`/orders/${order.order_number}/payment`, { method: 'POST', body: { payment_method: order.payment?.method, payer_phone: order.payment?.payer_phone, transaction_ref: ref || undefined } })
      setMsg({ ok: true, text: `✓ ${t('acc.refSent')}` })
      onChange()
    } catch (err) {
      setMsg({ ok: false, text: err instanceof ApiError ? Object.values(err.errors)[0]?.[0] ?? err.message : t('common.error') })
    }
  }
  const awaitingPayment = order.status !== 'cancelled' && order.payment_status !== 'paid' && order.payment?.method === 'mobile_money'

  return (
    <li className={`${card} p-5`}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <p className="text-[13px] font-semibold">N° {order.order_number}</p>
        <p className="text-[12px] text-muted">{date(order.created_at, lang)}</p>
        <p className={`rounded-[4px] px-[10px] py-[6px] text-[11px] font-medium ${STATUS_STYLE[order.status]}`}>{t(`status.${order.status}`)}</p>
        <p className="text-[11px] text-muted">{t(`paystatus.${order.payment_status}`)}</p>
        <p className="ml-auto text-[15px] font-semibold">{formatPrice(order.total_amount)}</p>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="text-[12px] font-medium text-accent">{t('acc.details')} →</button>
      </div>
      {open && (
        <div className="mt-4 grid gap-6 border-t border-line pt-4 text-[12px] md:grid-cols-2">
          <div>
            <ul className="space-y-2 text-muted">
              {order.items?.map((i) => (
                <li key={i.product_id} className="flex justify-between gap-3">
                  <span>{i.slug ? <Link to={`/produit/${i.slug}`} className="hover:text-accent">{i.name}</Link> : i.name} × {i.quantity}</span>
                  <span>{formatPrice(i.line_total)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-muted">{t('sum.shipping')} : {order.shipping_fee ? formatPrice(order.shipping_fee) : t('sum.free')}</p>
            {order.delivery && <p className="mt-3">{order.delivery.address}, {order.delivery.city}{order.delivery.tracking_number && <> · {order.delivery.carrier} {order.delivery.tracking_number}</>}</p>}
            {awaitingPayment && (
              <form onSubmit={sendRef} className="mt-4 flex gap-2">
                <input name="ref" placeholder={t('acc.refPlaceholder')} className="h-10 min-w-0 flex-1 rounded-[4px] border border-line px-3" />
                <button type="submit" className={button('soft', 'h-10 px-3')}>{t('acc.sendRef')}</button>
              </form>
            )}
            {order.can_cancel && <button type="button" onClick={() => void cancel()} className="mt-4 font-semibold text-danger">{t('acc.cancelOrder')}</button>}
            <Message status={msg} />
          </div>
          <ol className="space-y-2" aria-label={t('acc.tracking')}>
            {order.history?.map((h, idx) => (
              <li key={idx} className="flex gap-2"><span aria-hidden className="text-accent">●</span><span><strong>{t(`status.${h.to}`)}</strong> · {date(h.at, lang)}{h.note && <span className="text-muted"> — {h.note}</span>}</span></li>
            ))}
          </ol>
        </div>
      )}
    </li>
  )
}

function Orders() {
  const { t } = useT()
  const [orders, setOrders] = useState<Order[] | null>(null)
  const load = useCallback(() => { api<Paginated<Order>>('/orders', { query: { per_page: 20 } }).then((r) => setOrders(r.data)).catch(() => setOrders([])) }, [])
  useEffect(load, [load])
  if (!orders) return <p className="text-[13px] text-muted">{t('common.loading')}</p>
  return orders.length ? <ul className="flex flex-col gap-4">{orders.map((o) => <OrderCard key={o.id} order={o} onChange={load} />)}</ul> : <p className={`${card} p-8 text-center text-[14px] text-muted`}>{t('acc.noOrders')}</p>
}

function Addresses() {
  const { t } = useT()
  const [list, setList] = useState<Address[] | null>(null)
  const [editing, setEditing] = useState<Address | 'new' | null>(null)
  const load = useCallback(() => { api<{ data: Address[] }>('/me/addresses').then((r) => setList(r.data)) }, [])
  useEffect(load, [load])
  const remove = async (a: Address) => { if (window.confirm(t('acc.deleteAddress'))) { await api(`/me/addresses/${a.id}`, { method: 'DELETE' }); load() } }
  const makeDefault = async (a: Address) => { await api(`/me/addresses/${a.id}`, { method: 'PUT', body: { ...a, is_default: true } }); load() }
  return (
    <section className={`${card} p-[23px]`}>
      <h2 className="text-[21px] font-bold">{t('acc.addresses')}</h2>
      <ul className="mt-4 flex flex-col gap-3">
        {list?.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-line p-4 text-[13px]">
            <span><strong>{a.label}</strong>{a.is_default && <span className="ml-2 rounded bg-success-bg px-2 py-[2px] text-[10px] text-success">{t('acc.default')}</span>}<br /><span className="text-muted">{a.recipient_name} · {a.address_line}, {a.city} · {a.phone}</span></span>
            <span className="flex gap-4 text-[12px] font-medium">
              {!a.is_default && <button type="button" onClick={() => void makeDefault(a)}>{t('acc.makeDefault')}</button>}
              <button type="button" onClick={() => setEditing(a)}>{t('common.edit')}</button>
              <button type="button" onClick={() => void remove(a)} className="text-danger">{t('common.delete')}</button>
            </span>
          </li>
        ))}
      </ul>
      {editing ? <AddressForm key={editing === 'new' ? 'new' : editing.id} initial={editing === 'new' ? undefined : editing} onSaved={() => { setEditing(null); load() }} onCancel={() => setEditing(null)} /> : <button type="button" onClick={() => setEditing('new')} className="mt-4 text-[13px] font-semibold text-accent">+ {t('checkout.newAddress')}</button>}
    </section>
  )
}

function Requests() {
  const { t, lang } = useT()
  const [list, setList] = useState<PartRequest[] | null>(null)
  useEffect(() => { api<{ data: PartRequest[] }>('/me/part-requests').then((r) => setList(r.data)) }, [])
  return (
    <section className={`${card} p-[23px]`}>
      <div className="flex items-center justify-between"><h2 className="text-[21px] font-bold">{t('acc.requests')}</h2><Link to="/demande-piece" className="text-[13px] font-semibold text-accent">+ {t('footer.requestPart')}</Link></div>
      {list && !list.length && <p className="mt-4 text-[13px] text-muted">{t('acc.noRequests')}</p>}
      <ul className="mt-4 flex flex-col gap-3">
        {list?.map((r) => (
          <li key={r.id} className="rounded-[4px] border border-line p-4 text-[13px]">
            <p className="flex justify-between gap-3"><strong>{r.description}</strong><span className="text-[11px] text-muted">{t(`req.${r.status}`)}</span></p>
            <p className="mt-1 text-[12px] text-muted">{r.vehicle} {r.reference_number && `· ${r.reference_number}`} · {date(r.created_at, lang)}</p>
            {r.admin_response && <p className="mt-2 rounded bg-soft p-2 text-[12px]">{r.admin_response}</p>}
          </li>
        ))}
      </ul>
    </section>
  )
}

function Notifications() {
  const { t, lang } = useT()
  const [data, setData] = useState<{ list: Notification[]; unread: number } | null>(null)
  const load = useCallback(() => { api<{ data: Notification[]; unread_count: number }>('/notifications', { query: { per_page: 30 } }).then((r) => setData({ list: r.data, unread: r.unread_count })) }, [])
  useEffect(load, [load])
  return (
    <section className={`${card} p-[23px]`}>
      <div className="flex items-center justify-between"><h2 className="text-[21px] font-bold">{t('header.notifications')}</h2>{!!data?.unread && <button type="button" onClick={async () => { await api('/notifications/read-all', { method: 'POST' }); load() }} className="text-[12px] font-semibold text-accent">{t('acc.markAllRead')}</button>}</div>
      {data && !data.list.length && <p className="mt-4 text-[13px] text-muted">{t('acc.noNotifications')}</p>}
      <ul className="mt-4 flex flex-col gap-3">
        {data?.list.map((n) => (
          <li key={n.id} className={`rounded-[4px] border p-4 text-[13px] ${n.read ? 'border-line' : 'border-accent bg-[#fff9f6]'}`}>
            <p className="flex justify-between gap-3"><strong>{n.title}</strong><span className="text-[11px] text-muted">{date(n.created_at, lang)}</span></p>
            <p className="mt-1 text-muted">{n.message}</p>
            {!n.read && <button type="button" onClick={async () => { await api(`/notifications/${n.id}/read`, { method: 'POST' }); load() }} className="mt-2 text-[11px] font-semibold text-accent">{t('acc.markRead')}</button>}
          </li>
        ))}
      </ul>
    </section>
  )
}

function Security() {
  const { t } = useT()
  const [status, setStatus] = useState<Status>(null)
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const d = new FormData(form)
    const next = String(d.get('password'))
    if (!d.get('current_password')) return setStatus({ ok: false, text: t('auth.passwordRequired') })
    if (!strongPassword(next)) return setStatus({ ok: false, text: t('auth.passwordRule') })
    if (next !== d.get('confirmation')) return setStatus({ ok: false, text: t('auth.passwordMismatch') })
    try {
      await api('/me/password', { method: 'PUT', body: { current_password: d.get('current_password'), password: next, password_confirmation: next } })
      form.reset()
      setStatus({ ok: true, text: `✓ ${t('acc.passwordUpdated')}` })
    } catch (err) {
      setStatus({ ok: false, text: err instanceof ApiError ? Object.values(err.errors)[0]?.[0] ?? err.message : t('common.error') })
    }
  }
  return (
    <form noValidate onSubmit={submit} onChange={() => setStatus(null)} className={`${card} p-[23px]`}>
      <h2 className="text-[20px] font-bold">{t('acc.changePassword')}</h2>
      <div className="mt-5 grid gap-x-6 gap-y-4 lg:grid-cols-3">
        <Field label={t('acc.currentPassword')} name="current_password" type="password" autoComplete="current-password" />
        <Field label={t('auth.newPassword')} name="password" type="password" autoComplete="new-password" />
        <Field label={t('auth.confirmPassword')} name="confirmation" type="password" autoComplete="new-password" />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4"><button type="submit" className={button('primary', 'h-[46px] w-[184px] text-[13px]')}>{t('acc.update')}</button><Message status={status} /></div>
    </form>
  )
}

export default function Account() {
  const { t } = useT()
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab = (TABS as readonly string[]).includes(params.get('tab') ?? '') ? (params.get('tab') as Tab) : 'profile'
  if (loading) return null
  if (!user) return <Navigate to="/connexion?next=/compte" replace />

  return (
    <div className={`${container} pt-[33px] pb-[61px]`}>
      <h1 className="text-[32px] font-bold">{t('acc.hello', { name: user.name.split(' ')[0] })}</h1>
      <p className="mt-[9px] text-[14px] text-muted">{t('acc.subtitle')}</p>
      <div className="mt-9 grid items-start gap-6 md:grid-cols-[240px_minmax(0,1fr)]">
        <nav aria-label={t('acc.nav')} className={`${card} p-[13px] pt-4`}>
          <ul className="flex flex-col gap-[9px]">
            {TABS.map((k) => (
              <li key={k}>
                <button type="button" aria-current={tab === k} onClick={() => setParams({ tab: k })} className={`h-10 w-full rounded-[4px] px-[14px] text-left text-[13px] ${tab === k ? 'bg-accent-bg font-semibold text-accent' : 'hover:bg-soft'}`}>{t(`acc.tab.${k}`)}</button>
              </li>
            ))}
          </ul>
          <hr className="mx-[7px] mt-5 border-line" />
          <button type="button" onClick={() => void logout().then(() => navigate('/'))} className="mt-4 px-[14px] text-[13px] font-medium text-muted">↪&nbsp; {t('header.logout')}</button>
        </nav>
        <div className="min-w-0">
          {tab === 'profile' && <Profile />}
          {tab === 'orders' && <Orders />}
          {tab === 'addresses' && <Addresses />}
          {tab === 'requests' && <Requests />}
          {tab === 'notifications' && <Notifications />}
          {tab === 'security' && <Security />}
        </div>
      </div>
    </div>
  )
}
