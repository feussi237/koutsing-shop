import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import AuthLayout from '../components/AuthLayout'
import { Field, button } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useT } from '../i18n'
import { ApiError } from '../lib/api'
import { safeNext } from '../lib/nav'

export default function Login() {
  const { t } = useT()
  const { login } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next')
  const [show, setShow] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const found: Record<string, string> = {}
    const email = String(data.get('email') ?? '').trim()
    const password = String(data.get('password') ?? '')
    if (!/^\S+@\S+\.\S+$/.test(email)) found.email = t('auth.emailInvalid')
    if (!password) found.password = t('auth.passwordRequired')
    setErrors(found)
    setFormError(null)
    if (Object.keys(found).length) return

    setBusy(true)
    try {
      const user = await login(email, password)
      navigate(safeNext(next, user.role === 'admin' ? '/admin' : '/compte'), { replace: true })
    } catch (err) {
      if (err instanceof ApiError) setFormError(err.status === 429 ? t('auth.tooMany') : err.message)
      else throw err
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      crumb={t('header.login')}
      title={t('auth.loginTitle')}
      subtitle={t('auth.loginSubtitle')}
      eyebrow={t('auth.loginEyebrow')}
      headline={[t('auth.loginHeadline1'), t('auth.loginHeadline2')]}
      intro={t('auth.loginIntro')}
      benefits={[
        { title: t('auth.b1'), text: t('auth.b1t') },
        { title: t('auth.b2'), text: t('auth.b2t') },
        { title: t('auth.b3'), text: t('auth.b3t') },
      ]}
      help={{ title: t('auth.loginHelp'), text: t('auth.loginHelpText') }}
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-6">
        <div>
          <h2 className="text-[27px] leading-[41px] font-bold">{t('header.login')}</h2>
          <p className="mt-[6px] text-[14px] leading-[21px] text-muted">{t('auth.loginHint')}</p>
        </div>
        {formError && (
          <p role="alert" className="rounded-[4px] bg-warn-bg px-3 py-2 text-[13px] font-medium text-warn">
            {formError}
          </p>
        )}
        <Field label={t('auth.email')} name="email" type="email" autoComplete="email" placeholder="vous@exemple.com" error={errors.email} className="h-[51px] rounded-[5px] text-[14px]" labelClass="mb-2 text-[13px] leading-5" />
        <Field
          label={t('auth.password')}
          name="password"
          type={show ? 'text' : 'password'}
          autoComplete="current-password"
          error={errors.password}
          className="h-[51px] rounded-[5px] text-[14px]"
          labelClass="mb-2 text-[13px] leading-5"
          suffix={
            <button type="button" aria-pressed={show} onClick={() => setShow(!show)} className="text-[12px] font-medium">
              {show ? t('auth.hide') : t('auth.show')}
            </button>
          }
        />
        <div className="flex justify-end text-[13px] leading-5">
          <Link to="/mot-de-passe-oublie" className="font-medium text-accent">
            {t('auth.forgot')}
          </Link>
        </div>
        <button type="submit" disabled={busy} className={button('primary', 'h-[49px] text-[14px]')}>
          {busy ? t('common.loading') : t('auth.signIn')}&nbsp; →
        </button>
        <hr className="border-line" />
        <p className="text-[16px] leading-6 font-semibold">{t('auth.noAccount')}</p>
        <p className="text-[14px] leading-[21px] text-muted">{t('auth.noAccountText')}</p>
        <Link to={`/inscription${next ? `?next=${encodeURIComponent(next)}` : ''}`} className={button('secondary', 'h-[51px] text-[14px]')}>
          {t('auth.createAccount')}&nbsp; →
        </Link>
      </form>
    </AuthLayout>
  )
}
