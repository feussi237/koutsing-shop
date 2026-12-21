import { useEffect, useId, useMemo, useState } from 'react'
import { useT } from '../i18n'
import { inputClass } from './ui'
import { buildPhone, COUNTRIES, detectFromDevice, detectFromTimezone, parsePhone } from '../lib/phone'

type Props = {
  label: string
  name: string
  defaultValue?: string | null
  error?: string
  required?: boolean
  hint?: string
  wrapperClass?: string
  labelClass?: string
  className?: string // hauteur / taille de texte (comme Field)
  placeholder?: string
  autoComplete?: string
}

/**
 * Téléphone avec indicatif (Cameroun par défaut). Le formulaire reçoit un <input type="hidden" name={name}>
 * contenant "+<indicatif><numéro>", donc les formulaires basés sur FormData fonctionnent sans changement.
 */
export default function PhoneField({
  label, name, defaultValue, error, required, hint, wrapperClass = '', labelClass = 'mb-[9px] text-[12px]',
  className = 'h-[46px] text-[13px]', placeholder = '6XX XX XX XX', autoComplete = 'tel-national',
}: Props) {
  const { lang } = useT()
  const id = useId()
  const initial = useMemo(() => parsePhone(defaultValue), [defaultValue])
  const [code, setCode] = useState(initial.code)
  const [national, setNational] = useState(initial.national)
  const [detecting, setDetecting] = useState(false)

  // Nouveau champ vide : indicatif d'après le fuseau horaire de l'appareil (silencieux), sinon Cameroun.
  useEffect(() => {
    if (!initial.national) setCode(detectFromTimezone() ?? initial.code)
  }, [initial])

  // Valeur initiale chargée après coup (profil, adresse…).
  useEffect(() => {
    if (initial.national) {
      setCode(initial.code)
      setNational(initial.national)
    }
  }, [initial])

  const detect = async () => {
    setDetecting(true)
    const c = await detectFromDevice()
    if (c) setCode(c)
    setDetecting(false)
  }

  const box = inputClass
  return (
    <div className={`flex min-w-0 flex-col ${wrapperClass}`}>
      <label htmlFor={id} className={`font-medium ${labelClass}`}>{label}</label>
      <div className="flex gap-2">
        <select
          aria-label={lang === 'fr' ? 'Indicatif du pays' : 'Country code'}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className={`${box} w-[104px]! shrink-0 px-2! ${className}`}
        >
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.code} title={lang === 'fr' ? c.fr : c.en}>{c.flag} +{c.code}</option>
          ))}
        </select>
        <input
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete={autoComplete}
          value={national}
          placeholder={placeholder}
          required={required}
          aria-invalid={!!error}
          aria-describedby={error || hint ? `${id}-help` : undefined}
          onChange={(e) => setNational(e.target.value.replace(/[^\d\s.\-()]/g, ''))}
          className={`${box} flex-1 ${className}`}
        />
      </div>
      <input type="hidden" name={name} value={buildPhone(code, national)} />
      <button type="button" onClick={detect} disabled={detecting} className="mt-1 self-start text-[11px] text-muted underline underline-offset-2 hover:text-ink">
        {detecting ? (lang === 'fr' ? 'Localisation…' : 'Locating…') : lang === 'fr' ? '📍 Détecter mon pays' : '📍 Detect my country'}
      </button>
      {(error || hint) && <p id={`${id}-help`} className={`mt-1 text-[12px] leading-[18px] ${error ? 'text-danger' : 'text-muted'}`}>{error || hint}</p>}
    </div>
  )
}
