import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import OrderSummary from '../components/OrderSummary'
import Steps from '../components/Steps'
import { Checkbox, Field, button, card, container } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useT } from '../i18n'
import { api, ApiError } from '../lib/api'
import { formatPrice } from '../lib/format'
import type { Address, Order } from '../lib/types'
import PhoneField from '../components/PhoneField'

const METHODS = ['mobile_money', 'cash_on_delivery', 'bank_transfer'] as const
type Method = (typeof METHODS)[number]
const newKey = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`)

/** Formulaire d'ajout d'adresse (même validation que l'API) */
export function AddressForm({ onSaved, onCancel, initial }: { onSaved: (a: Address) => void; onCancel?: () => void; initial?: Address }) {
  const { t } = useT()
  const { user } = useAuth()
  const [errors, setErrors] = useState<Record<string, string[]>>({})
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const body = Object.fromEntries(['label', 'recipient_name', 'phone', 'address_line', 'city', 'region'].map((k) => [k, String(form.get(k) ?? '').trim()]))
    setBusy(true)
    setErrors({})
    try {
      const res = await api<{ data: Address }>(initial ? `/me/addresses/${initial.id}` : '/me/addresses', { method: initial ? 'PUT' : 'POST', body: { ...body, region: body.region || null, label: body.label || undefined } })
      onSaved(res.data)
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.errors)
      else throw err
    } finally {
      setBusy(false)
    }
  }
  const f = (name: string, label: string, extra: Record<string, unknown> = {}) => (
    <Field label={label} name={name} error={errors[name]?.[0]} defaultValue={(initial as Record<string, unknown> | undefined)?.[name] as string | undefined ?? (extra.fallback as string | undefined)} />
  )

  return (
    <form onSubmit={submit} noValidate className="mt-4 grid gap-x-6 gap-y-4 rounded-[5px] border border-line p-4 sm:grid-cols-2">
      {f('label', t('addr.label'), { fallback: initial ? undefined : t('addr.home') })}
      {f('recipient_name', t('addr.recipient'), { fallback: user?.name })}
      <PhoneField label={t('addr.phone')} name="phone" error={errors.phone?.[0]} defaultValue={(initial as { phone?: string } | undefined)?.phone ?? user?.phone} required />
      {f('city', t('addr.city'))}
      {f('address_line', t('addr.line'))}
      {f('region', t('addr.region'))}
      <div className="flex gap-3 sm:col-span-2">
        <button type="submit" disabled={busy} className={button('primary', 'h-11 px-5 text-[13px]')}>
          {t('common.save')}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className={button('secondary', 'h-11 px-5 text-[13px]')}>
            {t('common.cancel')}
          </button>
        )}
      </div>
    </form>
  )
}

export default function Checkout() {
  const { t } = useT()
  const { user } = useAuth()
  const { lines, total, shipping, reload } = useCart()
  const [addresses, setAddresses] = useState<Address[]>([])
  const [addressId, setAddressId] = useState<number | null>(null)
  const [adding, setAdding] = useState(false)
  const [method, setMethod] = useState<Method>('mobile_money')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [placed, setPlaced] = useState<Order | null>(null)
  // Une même clé est réutilisée si l'on clique deux fois : le serveur ne crée alors qu'une seule commande.
  const key = useRef(newKey())

  useEffect(() => {
    if (!user) return
    api<{ data: Address[] }>('/me/addresses').then((r) => {
      setAddresses(r.data)
      setAddressId((cur) => cur ?? r.data.find((a) => a.is_default)?.id ?? r.data[0]?.id ?? null)
      setAdding(r.data.length === 0)
    })
  }, [user])

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const found: Record<string, string> = {}
    if (!addressId) found.address = t('checkout.pickAddress')
    const phone = String(form.get('payer_phone') ?? '').trim()
    if (method === 'mobile_money' && phone.replace(/\D/g, '').length < 8) found.payer_phone = t('checkout.phoneInvalid')
    if (!form.get('conditions')) found.conditions = t('checkout.acceptTerms')
    setErrors(found)
    setServerError(null)
    if (Object.keys(found).length) return

    setBusy(true)
    try {
      const res = await api<{ data: Order }>('/orders', {
        method: 'POST',
        headers: { 'Idempotency-Key': key.current },
        body: { address_id: addressId, payment_method: method, payer_phone: method === 'mobile_money' ? phone : undefined, customer_note: String(form.get('note') ?? '').trim() || undefined },
      })
      setPlaced(res.data)
      key.current = newKey()
      await reload()
      window.scrollTo(0, 0)
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(err.message)
        if (err.code === 'insufficient_stock' || err.code === 'product_unavailable' || err.code === 'cart_empty') await reload()
      } else throw err
    } finally {
      setBusy(false)
    }
  }

  if (placed) {
    return (
      <div className={`${container} py-10`}>
        <Steps current={3} />
        <div className={`${card} mt-8 p-12 text-center`}>
          <h1 className="text-[24px] font-bold">{t('checkout.thanks')}</h1>
          <p className="mt-3 text-muted">{t('checkout.orderNumber', { number: placed.order_number })}</p>
          <p className="mx-auto mt-3 max-w-[520px] text-[13px] text-muted">{t(`checkout.next.${placed.payment?.method ?? 'mobile_money'}`)}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/compte?tab=orders" className={button('primary', 'h-12 px-6 text-[14px]')}>
              {t('checkout.trackOrder')}
            </Link>
            <Link to="/" className={button('secondary', 'h-12 px-6 text-[14px]')}>
              {t('checkout.backToCatalogue')}
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className={`${container} py-10`}>
        <div className={`${card} p-12 text-center`}>
          <h1 className="text-[24px] font-bold">{t('checkout.loginRequired')}</h1>
          <p className="mt-3 text-muted">{t('checkout.loginRequiredText')}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/connexion?next=/commande" className={button('primary', 'h-12 px-6 text-[14px]')}>{t('header.login')}</Link>
            <Link to="/inscription?next=/commande" className={button('secondary', 'h-12 px-6 text-[14px]')}>{t('auth.createAccount')}</Link>
          </div>
        </div>
      </div>
    )
  }

  if (!lines.length) {
    return (
      <div className={`${container} py-10`}>
        <div className={`${card} p-12 text-center`}>
          <h1 className="text-[24px] font-bold">{t('cart.empty')}</h1>
          <Link to="/" className={button('primary', 'mt-6 h-12 px-6 text-[14px]')}>{t('checkout.backToCatalogue')}</Link>
        </div>
      </div>
    )
  }

  return (
    <div className={`${container} pt-7 pb-[21px]`}>
      <h1 className="text-[28px] font-bold sm:text-[32px]">{t('checkout.title')}</h1>
      <div className="mt-4">
        <Steps current={2} />
      </div>
      <p className="mt-[21px] text-[13px] text-muted">{t('checkout.lastStep')}</p>

      <div className="mt-[29px] grid items-start gap-6 lg:grid-cols-[minmax(0,850fr)_minmax(320px,414px)] xl:gap-12">
        <div className="flex flex-col gap-5">
          {/* La section adresse contient son propre <form> : elle ne doit pas être imbriquée dans #checkout. */}
          <section className={`${card} p-[23px]`}>
            <h2 className="text-[20px] font-bold">1. {t('checkout.address')}</h2>
            <div className="mt-4 flex flex-col gap-3">
              {addresses.map((a) => (
                <label key={a.id} className={`flex cursor-pointer items-start gap-3 rounded-[4px] border p-[15px] ${addressId === a.id ? 'border-accent bg-[#fff9f6]' : 'border-line'}`}>
                  <input type="radio" name="address" checked={addressId === a.id} onChange={() => setAddressId(a.id)} className="mt-1 accent-accent" />
                  <span className="text-[13px]">
                    <span className="block font-semibold">{a.label} · {a.recipient_name}</span>
                    <span className="mt-1 block text-muted">{a.address_line}, {a.city} · {a.phone}</span>
                  </span>
                </label>
              ))}
            </div>
            {errors.address && <p className="mt-2 text-[12px] text-danger">{errors.address}</p>}
            {adding ? (
              <AddressForm
                onSaved={(a) => {
                  setAddresses((list) => [...list.map((x) => (a.is_default ? { ...x, is_default: false } : x)), a])
                  setAddressId(a.id)
                  setAdding(false)
                }}
                onCancel={addresses.length ? () => setAdding(false) : undefined}
              />
            ) : (
              <button type="button" onClick={() => setAdding(true)} className="mt-4 text-[13px] font-semibold text-accent">
                + {t('checkout.newAddress')}
              </button>
            )}
          </section>

          <form id="checkout" noValidate onSubmit={submit} className="flex flex-col gap-5">
          <section className={`${card} p-[23px] pb-[19px]`}>
            <h2 className="text-[20px] font-bold">2. {t('checkout.delivery')}</h2>
            <div className="mt-[18px] flex min-h-[62px] items-center gap-[15px] rounded-[4px] border border-accent bg-[#fff9f6] px-[15px]">
              <span className="flex-1">
                <span className="block text-[14px] font-semibold">{t('checkout.standard')}</span>
                <span className="mt-[6px] block text-[12px] text-muted">{t('checkout.standardText')}</span>
              </span>
              <span className={`text-[13px] font-semibold ${shipping ? '' : 'text-success'}`}>{shipping ? formatPrice(shipping) : t('sum.free')}</span>
            </div>
          </section>

          <section className={`${card} p-[23px] pb-[19px]`}>
            <h2 className="text-[20px] font-bold">3. {t('checkout.payment')}</h2>
            <div className="mt-[18px] flex flex-col gap-3">
              {METHODS.map((m) => (
                <label key={m} className={`flex cursor-pointer items-start gap-3 rounded-[4px] border p-[15px] ${method === m ? 'border-accent bg-[#fff9f6]' : 'border-line'}`}>
                  <input type="radio" name="method" checked={method === m} onChange={() => setMethod(m)} className="mt-1 accent-accent" />
                  <span className="text-[13px]">
                    <span className="block font-semibold">{t(`pay.${m}`)}</span>
                    <span className="mt-1 block text-muted">{t(`pay.${m}.hint`)}</span>
                  </span>
                </label>
              ))}
            </div>
            {method === 'mobile_money' && (
              <div className="mt-4 max-w-[360px]">
                <PhoneField label={t('checkout.payerPhone')} name="payer_phone" defaultValue={user.phone} error={errors.payer_phone} />
              </div>
            )}
            <div className="mt-4 max-w-[560px]">
              <Field label={t('checkout.note')} name="note" maxLength={500} />
            </div>
            <p className="mt-[23px] text-[11px] text-muted">{t('checkout.noCardData')}</p>
          </section>

          <Link to="/panier" className="mt-[2px] block w-fit text-[12px] font-medium">
            ←&nbsp; {t('checkout.backToCart')}
          </Link>
          </form>
        </div>

        <div>
          <OrderSummary detailed>
            <button type="submit" form="checkout" disabled={busy} className={button('primary', 'h-12 w-full text-[14px]')}>
              {busy ? t('common.loading') : t('checkout.place', { total: formatPrice(total) })}&nbsp; →
            </button>
          </OrderSummary>
          <div className="mt-[23px] text-[12px] leading-5 text-muted">
            <Checkbox name="conditions" form="checkout" aria-invalid={!!errors.conditions} className="!gap-3">
              {t('checkout.terms')}
            </Checkbox>
            {errors.conditions && <p className="mt-2 text-danger">{errors.conditions}</p>}
            {serverError && (
              <p role="alert" className="mt-3 rounded-[4px] bg-warn-bg px-3 py-2 font-medium text-warn">
                {serverError}{' '}
                <Link to="/panier" className="underline">
                  {t('checkout.backToCart')}
                </Link>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
