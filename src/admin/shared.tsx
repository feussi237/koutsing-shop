import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useT } from '../i18n'
import { api, ApiError } from '../lib/api'

/** Textes de l'administration : l('français', 'English'). */
export function useL() {
  const { lang } = useT()
  return useCallback((fr: string, en: string) => (lang === 'en' ? en : fr), [lang])
}

export const th = 'px-3 py-2 text-left text-[11px] font-semibold text-muted uppercase'
export const td = 'px-3 py-3 text-[13px] align-top'
export const panel = 'rounded-[6px] border border-line bg-white'
export const inputCls = 'h-10 w-full min-w-0 rounded-[4px] border border-line bg-white px-3 text-[13px] aria-[invalid=true]:border-danger'
export const btn = (kind: 'primary' | 'soft' | 'danger' = 'soft') =>
  `inline-flex h-9 items-center justify-center rounded-[5px] px-3 text-[12px] font-semibold disabled:opacity-50 ${kind === 'primary' ? 'bg-accent text-white hover:bg-[#d23d1d]' : kind === 'danger' ? 'bg-accent-bg text-danger hover:bg-[#ffe2d6]' : 'border border-line bg-white hover:bg-soft'}`

export const errMessage = (e: unknown, fallback = 'Erreur') => (e instanceof ApiError ? (Object.values(e.errors)[0]?.[0] ?? e.message) : fallback)

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'ok' | 'warn' | 'bad' }) {
  const cls = { neutral: 'bg-soft text-ink', ok: 'bg-success-bg text-success', warn: 'bg-warn-bg text-warn', bad: 'bg-accent-bg text-danger' }[tone]
  return <span className={`inline-block rounded-[4px] px-2 py-1 text-[11px] font-medium whitespace-nowrap ${cls}`}>{children}</span>
}

export const orderTone = (s: string) => (s === 'delivered' || s === 'paid' ? 'ok' : s === 'cancelled' || s === 'failed' ? 'bad' : s === 'pending' || s === 'unpaid' ? 'warn' : 'neutral') as 'ok' | 'bad' | 'warn' | 'neutral'

/** Charge une ressource ; `reload()` la relit (après une modification). */
export function useResource<T>(path: string, query: Record<string, string | number | undefined | null> = {}) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)
  const key = JSON.stringify([path, query, tick])
  useEffect(() => {
    const c = new AbortController()
    setError(null)
    api<T>(path, { query, signal: c.signal })
      .then(setData)
      .catch((e) => e?.name !== 'AbortError' && setError(errMessage(e)))
    return () => c.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return { data, error, reload: () => setTick((n) => n + 1) }
}

export type Page<T> = { data: T[]; current_page: number; last_page: number; total: number }

export function Pager({ page, last, onPage }: { page: number; last: number; onPage: (n: number) => void }) {
  const { t } = useT()
  if (last <= 1) return null
  return (
    <div className="flex items-center justify-center gap-3 p-3 text-[12px]">
      <button type="button" className={btn()} disabled={page <= 1} onClick={() => onPage(page - 1)}>{t('common.prev')}</button>
      <span className="text-muted">{t('common.page', { n: page, last })}</span>
      <button type="button" className={btn()} disabled={page >= last} onClick={() => onPage(page + 1)}>{t('common.next')}</button>
    </div>
  )
}

export function Loading({ error }: { error?: string | null }) {
  const { t } = useT()
  return error ? <p role="alert" className="p-6 text-[13px] text-danger">{error}</p> : <p className="p-6 text-[13px] text-muted">{t('common.loading')}</p>
}

export function Notice({ ok, children }: { ok: boolean; children: ReactNode }) {
  return <p role="status" className={`text-[12px] ${ok ? 'text-success' : 'text-danger'}`}>{children}</p>
}
