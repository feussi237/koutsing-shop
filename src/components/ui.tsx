import { Fragment, useId, type ComponentProps, type ReactNode } from 'react'
import { Link } from 'react-router'

export const container = 'mx-auto w-full max-w-[1440px] px-4 sm:px-8 xl:px-16'
export const card = 'rounded-[6px] border border-line bg-white'

const variants = {
  primary: 'bg-accent text-white hover:bg-[#d23d1d]',
  secondary: 'border border-line bg-white text-ink hover:bg-soft',
  soft: 'bg-soft text-ink hover:bg-line',
  dark: 'bg-ink-soft text-white hover:bg-[#45525f]',
}
export type Variant = keyof typeof variants

export const button = (variant: Variant = 'primary', extra = '') =>
  `inline-flex items-center justify-center gap-2 rounded-[5px] text-center font-semibold transition-colors disabled:opacity-50 ${variants[variant]} ${extra}`

export const inputClass =
  'w-full min-w-0 rounded-[4px] border border-line bg-white px-3 text-ink placeholder:text-muted aria-[invalid=true]:border-danger'

type FieldProps = ComponentProps<'input'> & {
  label: string
  error?: string
  hint?: string
  wrapperClass?: string
  suffix?: ReactNode
  labelClass?: string
}

/** Champ de formulaire. La hauteur, les arrondis et la taille du texte se règlent via className. */
export function Field({
  label,
  error,
  hint,
  wrapperClass = '',
  suffix,
  labelClass = 'mb-[9px] text-[12px]',
  className = 'h-[46px] text-[13px]',
  ...props
}: FieldProps) {
  const id = useId()
  return (
    <div className={`flex min-w-0 flex-col ${wrapperClass}`}>
      <label htmlFor={id} className={`font-medium ${labelClass}`}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          aria-invalid={!!error}
          aria-describedby={error || hint ? `${id}-help` : undefined}
          className={`${inputClass} ${suffix ? 'pr-20' : ''} ${className}`}
          {...props}
        />
        {suffix && <div className="absolute inset-y-0 right-[14px] flex items-center">{suffix}</div>}
      </div>
      {(error || hint) && (
        <p id={`${id}-help`} className={`mt-2 text-[12px] leading-[18px] ${error ? 'text-danger' : 'text-muted'}`}>
          {error || hint}
        </p>
      )}
    </div>
  )
}

export function Checkbox({
  children,
  className = '',
  boxClass = 'size-[16px]',
  ...props
}: ComponentProps<'input'> & { boxClass?: string }) {
  return (
    <label className={`flex items-start gap-[10px] ${className}`}>
      <span className={`relative shrink-0 ${boxClass}`}>
        <input
          type="checkbox"
          className="peer size-full appearance-none rounded-[3px] border border-[#c6cdd5] bg-white checked:border-accent checked:bg-accent"
          {...props}
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 hidden items-center justify-center text-[11px] font-bold text-white peer-checked:flex"
        >
          ✓
        </span>
      </span>
      <span>{children}</span>
    </label>
  )
}

export function Breadcrumb({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="Fil d’Ariane" className="text-[12px] leading-[18px] text-muted">
      {items.map((item, i) => (
        <Fragment key={item.label}>
          {i > 0 && <span className="mx-[10px]">/</span>}
          {item.to ? (
            <Link to={item.to} className="hover:text-ink">
              {item.label}
            </Link>
          ) : (
            <span aria-current={i === items.length - 1 ? 'page' : undefined}>{item.label}</span>
          )}
        </Fragment>
      ))}
    </nav>
  )
}

export function Stepper({
  value,
  max,
  onChange,
  label,
  className = '',
}: {
  value: number
  max: number
  onChange: (value: number) => void
  label: string
  className?: string
}) {
  const side = 'h-full w-10 text-[16px] disabled:cursor-default'
  return (
    <div
      role="group"
      aria-label={label}
      className={`flex items-center justify-between rounded-[5px] border border-line bg-white ${className}`}
    >
      <button type="button" className={side} onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="Diminuer la quantité">
        −
      </button>
      <output className="font-medium">{value}</output>
      <button type="button" className={side} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Augmenter la quantité">
        +
      </button>
    </div>
  )
}
