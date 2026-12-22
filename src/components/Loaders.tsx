import { useEffect, useState } from 'react'
import { useBusy } from '../lib/busy'
import { useT } from '../i18n'

/** Disque de frein (rotor percé, moyeu sombre) qui tourne : recherche de pièces. */
export function BrakeDisc({ size = 72, className = '' }: { size?: number; className?: string }) {
  const holes = Array.from({ length: 12 }, (_, i) => {
    const a = (i * 30 + 15) * (Math.PI / 180)
    return { x: 50 + Math.cos(a) * 33, y: 50 + Math.sin(a) * 33 }
  })
  const slots = Array.from({ length: 6 }, (_, i) => i * 60)
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" className={className}>
      <g className="brake-disc-spin" style={{ transformOrigin: '50px 50px' }}>
        <circle cx="50" cy="50" r="48" fill="var(--color-accent)" />
        <circle cx="50" cy="50" r="41" fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="1.4" />
        {slots.map((deg) => (
          <rect key={deg} x="48.8" y="10" width="2.4" height="17" rx="1.2" fill="var(--color-ink)" opacity=".75" transform={`rotate(${deg} 50 50)`} />
        ))}
        {holes.map((h, i) => (<circle key={i} cx={h.x} cy={h.y} r="3.1" fill="var(--color-ink)" />))}
        <circle cx="50" cy="50" r="22" fill="var(--color-ink)" />
        <circle cx="50" cy="50" r="15" fill="none" stroke="var(--color-accent)" strokeWidth="2" />
        {[0, 72, 144, 216, 288].map((deg) => (<circle key={deg} cx="50" cy="38" r="2.4" fill="#fff" transform={`rotate(${deg} 50 50)`} />))}
      </g>
    </svg>
  )
}

/** Chargement d'une recherche de pièces : disque de frein + libellé. */
export function SearchLoader({ label }: { label?: string }) {
  const { lang } = useT()
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-center gap-4 py-16 text-center">
      <BrakeDisc size={84} />
      <p className="text-[13px] font-semibold text-ink-soft">{label ?? (lang === 'fr' ? 'Recherche de pièces…' : 'Searching parts…')}</p>
    </div>
  )
}

/** Chargement d'une page (aux couleurs du site : fond sombre, logo, barre orange). */
export function PageLoader({ fullscreen = false }: { fullscreen?: boolean }) {
  const { lang } = useT()
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-6 ${fullscreen ? 'fixed inset-0 z-[100] bg-ink' : 'min-h-[55vh] w-full'}`}
    >
      <img src="/logo-mark.svg" alt="" width={72} height={72} className="page-loader-pulse size-[72px]" />
      <div className={`h-[4px] w-[180px] overflow-hidden rounded-full ${fullscreen ? 'bg-white/15' : 'bg-line'}`}>
        <div className="page-loader-bar h-full w-1/2 rounded-full bg-accent" />
      </div>
      <p className={`text-[12px] font-medium tracking-[1.2px] uppercase ${fullscreen ? 'text-white/70' : 'text-muted'}`}>{lang === 'fr' ? 'Chargement…' : 'Loading…'}</p>
    </div>
  )
}

/** Fine barre orange en haut de l'écran tant qu'une requête est en cours (apparaît après un court délai pour éviter le clignotement). */
export function TopProgress() {
  const active = useBusy()
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (!active) { setVisible(false); return }
    const id = window.setTimeout(() => setVisible(true), 150)
    return () => window.clearTimeout(id)
  }, [active])
  if (!visible) return null
  return (
    <div role="progressbar" aria-label="Chargement" className="pointer-events-none fixed inset-x-0 top-0 z-[110] h-[3px] overflow-hidden bg-accent-bg">
      <div className="page-loader-bar h-full w-2/5 bg-accent" />
    </div>
  )
}
