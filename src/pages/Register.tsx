import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import AuthLayout from '../components/AuthLayout'
import PhoneField from '../components/PhoneField'
import { Checkbox, Field, button } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useT } from '../i18n'
import { ApiError } from '../lib/api'
import { safeNext } from '../lib/nav'

const input = 'h-[51px] rounded-[5px] text-[14px]'
const labelClass = 'mb-2 text-[13px] leading-5'

export function PasswordField({ label, name, error, hint, autoComplete = 'new-password' }: { label: string; name: string; error?: string; hint?: string; autoComplete?: string }) {
  const { t } = useT()
  const [show, setShow] = useState(false)
  return (
    <Field
      label={label}
      name={name}
      type={show ? 'text' : 'password'}
      autoComplete={autoComplete}
      error={error}
      hint={hint}
      className={input}
      labelClass={labelClass}
      suffix={
        <button type="button" aria-pressed={show} onClick={() => setShow(!show)} className="text-[12px] font-medium">
          {show ? t('auth.hide') : t('auth.show')}
        </button>
      }
    />
  )
}

/** Mêmes règles que le serveur : 8 caractères, majuscule, minuscule, chiffre. */
export const strongPassword = (p: string) => p.length >= 8 && /[A-Z]/.test(p) && /[a-z]/.test(p) && /\d/.test(p)

export default function Register() {
  const { t } = useT()
  const { register } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const v = (name: string) => String(data.get(name) ?? '').trim()
    const found: Record<string, string> = {}
    if (!v('first')) found.first = t('auth.required')
    if (!v('last')) found.last = t('auth.required')
    if (!/^\S+@\S+\.\S+$/.test(v('email'))) found.email = t('auth.emailInvalid')
    if (v('phone').replace(/\D/g, '').length < 9) found.phone = t('auth.phoneInvalid')
    if (!strongPassword(String(data.get('password')))) found.password = t('auth.passwordRule')
    if (data.get('confirmation') !== data.get('password')) found.confirmation = t('auth.passwordMismatch')
    if (!data.get('conditions')) found.conditions = t('checkout.acceptTerms')
    setErrors(found)
    setFormError(null)
    if (Object.keys(found).length) return

    setBusy(true)
    try {
      await register({ name: `${v('first')} ${v('last')}`, email: v('email'), phone: v('phone'), password: String(data.get('password')), password_confirmation: String(data.get('confirmation')) })
      navigate(safeNext(next), { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
        // Erreurs de validation du serveur (e-mail déjà utilisé, mot de passe faible…) affichées sous les champs
        const mapped: Record<string, string> = {}
        const map: Record<string, string> = { name: 'first', email: 'email', phone: 'phone', password: 'password' }
        for (const [k, msgs] of Object.entries(err.errors)) mapped[map[k] ?? k] = msgs[0]
        setErrors(mapped)
        if (!Object.keys(mapped).length) setFormError(err.message)
      } else throw err
    } finally {
      setBusy(false)
    }
  }
  const field = (name: string) => ({ name, error: errors[name], className: input, labelClass })

  return (
    <AuthLayout
      crumb={t('auth.register')}
      title={t('auth.registerTitle')}
      subtitle={t('auth.registerSubtitle')}
      eyebrow={t('auth.registerEyebrow')}
      headline={[t('auth.registerHeadline1'), t('auth.registerHeadline2')]}
      intro={t('auth.registerIntro')}
      benefits={[
        { title: t('auth.r1'), text: t('auth.r1t') },
        { title: t('auth.r2'), text: t('auth.r2t') },
        { title: t('auth.r3'), text: t('auth.r3t') },
      ]}
      note={t('auth.registerNote')}
      help={{ title: t('auth.registerHelp'), text: t('auth.registerHelpText') }}
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-[22px]">
        <div>
          <h2 className="text-[27px] leading-[41px] font-bold">{t('auth.createAccount')}</h2>
          <p className="mt-[6px] text-[14px] leading-[21px] text-muted">{t('auth.registerHint')}</p>
          <p className="mt-[6px] text-[12px] leading-[18px] text-muted">* {t('auth.requiredFields')}</p>
        </div>
        {formError && (
          <p role="alert" className="rounded-[4px] bg-warn-bg px-3 py-2 text-[13px] font-medium text-warn">
            {formError}
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={`${t('auth.firstName')} *`} {...field('first')} autoComplete="given-name" />
          <Field label={`${t('auth.lastName')} *`} {...field('last')} autoComplete="family-name" />
        </div>
        <Field label={`${t('auth.email')} *`} {...field('email')} type="email" autoComplete="email" placeholder="vous@exemple.com" />
        <PhoneField label={`${t('auth.phone')} *`} name="phone" error={errors.phone?.[0]} className={input} labelClass={labelClass} />
        <PasswordField label={`${t('auth.password')} *`} name="password" error={errors.password} hint={t('auth.passwordRule')} />
        <PasswordField label={`${t('auth.confirmPassword')} *`} name="confirmation" error={errors.confirmation} />
        <div className="flex flex-col gap-4 text-[12px] leading-[18px] text-muted">
          <Checkbox name="conditions" aria-invalid={!!errors.conditions}>
            {t('auth.terms')} *
          </Checkbox>
          {errors.conditions && <p className="text-danger">{errors.conditions}</p>}
        </div>
        <button type="submit" disabled={busy} className={button('primary', 'h-[49px] text-[14px]')}>
          {busy ? t('common.loading') : t('auth.createAccount')}&nbsp; →
        </button>
        <hr className="border-line" />
        <div className="flex flex-col gap-3">
          <p className="text-[15px] leading-[23px] font-semibold">{t('auth.haveAccount')}</p>
          <Link to={`/connexion${next ? `?next=${encodeURIComponent(next)}` : ''}`} className={button('secondary', 'h-[51px] text-[14px]')}>
            {t('auth.signInLink')}&nbsp; →
          </Link>
        </div>
      </form>
    </AuthLayout>
  )
}
