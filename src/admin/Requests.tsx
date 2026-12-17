import { useState, type FormEvent } from 'react'
import { api } from '../lib/api'
import type { PartRequest } from '../lib/types'
import { Badge, btn, errMessage, inputCls, Loading, Notice, Pager, panel, useL, useResource, type Page } from './shared'

const STATUSES = ['pending', 'in_review', 'found', 'unavailable', 'closed'] as const

function Row({ r, onDone }: { r: PartRequest; onDone: () => void }) {
  const l = useL()
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const d = new FormData(e.currentTarget)
    try {
      await api(`/admin/part-requests/${r.id}`, { method: 'PATCH', body: { status: d.get('status'), admin_response: String(d.get('admin_response') ?? '').trim() || null } })
      setMsg({ ok: true, text: '✓' })
      onDone()
    } catch (err) {
      setMsg({ ok: false, text: errMessage(err) })
    }
  }
  return (
    <li className={`${panel} p-4`}>
      <div className="flex flex-wrap justify-between gap-2 text-[13px]"><strong>{r.description}</strong><Badge tone={r.status === 'pending' ? 'warn' : r.status === 'found' ? 'ok' : 'neutral'}>{r.status}</Badge></div>
      <p className="mt-1 text-[12px] text-muted">{r.contact_name} · {r.contact_email} {r.contact_phone} · {r.vehicle} {r.reference_number && `· ${r.reference_number}`}</p>
      <form onSubmit={submit} className="mt-3 grid gap-2 sm:grid-cols-[160px_1fr_auto]">
        <select name="status" defaultValue={r.status} className={inputCls} aria-label="Statut">{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        <input name="admin_response" defaultValue={r.admin_response ?? ''} placeholder={l('Réponse au client', 'Reply to customer')} className={inputCls} maxLength={2000} />
        <button className={btn('primary')} type="submit">{l('Répondre', 'Reply')}</button>
      </form>
      {msg && <Notice ok={msg.ok}>{msg.text}</Notice>}
    </li>
  )
}

export default function Requests() {
  const l = useL()
  const [status, setStatus] = useState('pending')
  const [page, setPage] = useState(1)
  const { data, error, reload } = useResource<Page<PartRequest>>('/admin/part-requests', { status, page })
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-[26px] font-bold">{l('Demandes de pièces', 'Part requests')}</h1>
      <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }} aria-label="Statut" className={`${inputCls} max-w-[220px]`}><option value="">{l('Tous', 'All')}</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
      {!data ? <Loading error={error} /> : (
        <ul className="flex flex-col gap-3">{data.data.map((r) => <Row key={r.id} r={r} onDone={reload} />)}{!data.data.length && <li className="text-[13px] text-muted">—</li>}</ul>
      )}
      {data && <Pager page={data.current_page} last={data.last_page} onPage={setPage} />}
    </div>
  )
}
