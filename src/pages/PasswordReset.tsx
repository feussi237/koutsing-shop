import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Field, button, card, container } from '../components/ui'
import { useT } from '../i18n'
import { api, ApiError } from '../lib/api'
import { PasswordField, strongPassword } from './Register'

/** Demande du lien de réinitialisation. La réponse est identique que l'e-mail existe ou non. */
export function ForgotPassword() {
  const { t } = useT()
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const email = String(new FormData(e.currentTarget).get('email') ?? '').trim()
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError(t('auth.emailInvalid'))
    setBusy(true)
    setError(null)
    try {
      await api('/auth/forgot-password', { method: 'POST', body: { email } })
      setSent(true)
    } catch (err) {
      setError(err instanceof ApiError ? (err.status === 429 ? t('auth.tooMany') : err.message) : t('common.error'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={`${container} py-12`}>
      <div className={`${card} mx-auto max-w-[520px] p-8`}>
        <h1 className="text-[26px] font-bold">{t('auth.forgotTitle')}</h1>
        {sent ? (
          <p role="status" className="mt-4 text-[14px] text-muted">{t('auth.forgotSent')}</p>
        ) : (
          <form noValidate onSubmit={submit} className="mt-4 flex flex-col gap-5">
            <p className="text-[14px] text-muted">{t('auth.forgotText')}</p>
            <Field label={t('auth.email')} name="email" type="email" autoComplete="email" error={error ?? undefined} className="h-[51px] text-[14px]" labelClass="mb-2 text-[13px]" />
            <button type="submit" disabled={busy} className={button('primary', 'h-[49px] text-[14px]')}>{t('auth.sendLink')}</button>
          </form>
        )}
        <Link to="/connexion" className="mt-6 block text-[13px] font-medium text-accent">← {t('auth.backToLogin')}</Link>
      </div>
    </div>
  )
}

/** Page ouverte depuis le lien reçu par e-mail : /reinitialiser-mot-de-passe?token=…&email=… */
export function ResetPassword() {
  const { t } = useT()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const token = params.get('token') ?? ''
  const email = params.get('email') ?? ''
  const [error, setError] = useState<string | null>(null)
  const [fieldError, setFieldError] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const password = String(data.get('password'))
    const found: Record<string, string> = {}
    if (!strongPassword(password)) found.password = t('auth.passwordRule')
    if (password !== data.get('confirmation')) found.confirmation = t('auth.passwordMismatch')
    setFieldError(found)
    setError(null)
    if (Object.keys(found).length) return
    setBusy(true)
    try {
      await api('/auth/reset-password', { method: 'POST', body: { token, email, password, password_confirmation: password } })
      navigate('/connexion?reset=1', { replace: true })
    } catch (err) {
      if (err instanceof ApiError) setError(err.field('password') ?? err.message)
      else throw err
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={`${container} py-12`}>
      <div className={`${card} mx-auto max-w-[520px] p-8`}>
        <h1 className="text-[26px] font-bold">{t('auth.resetTitle')}</h1>
        {!token || !email ? (
          <p role="alert" className="mt-4 text-[14px] text-danger">{t('auth.resetInvalid')}</p>
        ) : (
          <form noValidate onSubmit={submit} className="mt-4 flex flex-col gap-5">
            {error && <p role="alert" className="rounded-[4px] bg-warn-bg px-3 py-2 text-[13px] font-medium text-warn">{error}</p>}
            <PasswordField label={t('auth.newPassword')} name="password" error={fieldError.password} hint={t('auth.passwordRule')} />
            <PasswordField label={t('auth.confirmPassword')} name="confirmation" error={fieldError.confirmation} />
            <button type="submit" disabled={busy} className={button('primary', 'h-[49px] text-[14px]')}>{t('auth.resetSubmit')}</button>
          </form>
        )}
        <Link to="/mot-de-passe-oublie" className="mt-6 block text-[13px] font-medium text-accent">{t('auth.requestNewLink')}</Link>
      </div>
    </div>
  )
}
