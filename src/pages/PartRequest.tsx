import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Breadcrumb, Field, button, card, container } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useT } from '../i18n'
import { api, ApiError } from '../lib/api'
import PhoneField from '../components/PhoneField'

/** « Pièce introuvable ? » — ouverte aux visiteurs comme aux clients connectés. */
export default function PartRequest() {
  const { t } = useT()
  const { user } = useAuth()
  const [params] = useSearchParams()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const d = new FormData(e.currentTarget)
    const v = (k: string) => String(d.get(k) ?? '').trim()
    const found: Record<string, string> = {}
    if (!user && !v('contact_name')) found.contact_name = t('auth.required')
    if (!user && !v('contact_email') && !v('contact_phone')) found.contact_email = t('req.contactNeeded')
    if (v('description').length < 10) found.description = t('req.descriptionShort')
    setErrors(found)
    setFormError(null)
    if (Object.keys(found).length) return
    setBusy(true)
    try {
      await api('/part-requests', { method: 'POST', body: { contact_name: v('contact_name') || undefined, contact_email: v('contact_email') || undefined, contact_phone: v('contact_phone') || undefined, reference_number: v('reference_number') || undefined, vehicle: v('vehicle') || undefined, description: v('description') } })
      setDone(true)
    } catch (err) {
      if (err instanceof ApiError) {
        const mapped: Record<string, string> = {}
        for (const [k, m] of Object.entries(err.errors)) mapped[k] = m[0]
        setErrors(mapped)
        setFormError(err.status === 429 ? t('auth.tooMany') : Object.keys(mapped).length ? null : err.message)
      } else throw err
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={`${container} pt-8 pb-16`}>
      <Breadcrumb items={[{ label: t('cat.home'), to: '/' }, { label: t('footer.requestPart') }]} />
      <h1 className="mt-6 text-[32px] font-bold">{t('req.title')}</h1>
      <p className="mt-2 max-w-[640px] text-[14px] text-muted">{t('req.text')}</p>
      <div className={`${card} mt-8 max-w-[760px] p-7`}>
        {done ? (
          <div role="status">
            <p className="text-[18px] font-semibold">{t('req.sent')}</p>
            <p className="mt-2 text-[13px] text-muted">{t('req.sentText')}</p>
            <Link to="/" className={button('primary', 'mt-5 h-12 px-6 text-[14px]')}>{t('checkout.backToCatalogue')}</Link>
          </div>
        ) : (
          <form noValidate onSubmit={submit} className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            {formError && <p role="alert" className="rounded-[4px] bg-warn-bg px-3 py-2 text-[13px] font-medium text-warn sm:col-span-2">{formError}</p>}
            {!user && (
              <>
                <Field label={`${t('req.name')} *`} name="contact_name" error={errors.contact_name} autoComplete="name" />
                <PhoneField label={t('auth.phone')} name="contact_phone" error={errors.contact_phone} />
                <Field label={t('auth.email')} name="contact_email" type="email" error={errors.contact_email} autoComplete="email" wrapperClass="sm:col-span-2" />
              </>
            )}
            <Field label={t('req.vehicle')} name="vehicle" error={errors.vehicle} placeholder="Peugeot 206 · 2004 · 1.4 HDi" />
            <Field label={t('req.reference')} name="reference_number" defaultValue={params.get('ref') ?? ''} error={errors.reference_number} />
            <label className="flex flex-col text-[12px] font-medium sm:col-span-2">
              <span className="mb-[9px]">{t('req.description')} *</span>
              <textarea name="description" rows={5} maxLength={2000} aria-invalid={!!errors.description} className="rounded-[4px] border border-line p-3 text-[13px] aria-[invalid=true]:border-danger" />
              {errors.description && <span className="mt-2 text-[12px] text-danger">{errors.description}</span>}
            </label>
            <button type="submit" disabled={busy} className={button('primary', 'h-12 text-[14px] sm:col-span-2')}>{busy ? t('common.loading') : t('req.submit')}</button>
          </form>
        )}
      </div>
    </div>
  )
}
