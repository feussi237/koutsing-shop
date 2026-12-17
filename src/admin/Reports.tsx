import { useState } from 'react'
import { download } from '../lib/api'
import { btn, inputCls, Loading, panel, td, th, useL, useResource } from './shared'

type Report = { headers: string[]; data: Record<string, string | number>[] }
const today = () => new Date().toISOString().slice(0, 10)
const daysAgo = (n: number) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10)

export default function Reports() {
  const l = useL()
  const [type, setType] = useState('sales')
  const [from, setFrom] = useState(daysAgo(29))
  const [to, setTo] = useState(today())
  const [group, setGroup] = useState('day')
  const { data, error } = useResource<Report>(`/admin/reports/${type}`, { from, to, group: type === 'sales' ? group : undefined })
  const types: [string, string][] = [['sales', l('Ventes', 'Sales')], ['products', l('Produits vendus', 'Products sold')], ['inventory', l('Inventaire', 'Inventory')], ['customers', l('Nouveaux clients', 'New customers')]]

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-[26px] font-bold">{l('Rapports', 'Reports')}</h1>
      <div className="flex flex-wrap items-end gap-3">
        <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Type" className={`${inputCls} max-w-[220px]`}>{types.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <label className="text-[11px] font-medium">{l('Du', 'From')}<input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className={inputCls} /></label>
        <label className="text-[11px] font-medium">{l('Au', 'To')}<input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className={inputCls} /></label>
        {type === 'sales' && <select value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Group" className={`${inputCls} max-w-[140px]`}><option value="day">{l('Par jour', 'By day')}</option><option value="month">{l('Par mois', 'By month')}</option></select>}
        <button type="button" className={btn('primary')} onClick={() => void download(`/admin/reports/${type}`, { from, to, group, format: 'csv' }, `rapport-${type}-${from}-${to}.csv`)}>{l('Télécharger (CSV)', 'Download (CSV)')}</button>
      </div>
      <div className={`${panel} overflow-x-auto`}>
        {!data ? <Loading error={error} /> : (
          <table className="w-full min-w-[480px]">
            <thead><tr>{data.headers.map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">{data.data.map((r, i) => (<tr key={i}>{Object.values(r).map((v, j) => <td key={j} className={td}>{v}</td>)}</tr>))}</tbody>
          </table>
        )}
        {data && !data.data.length && <p className="p-4 text-[13px] text-muted">—</p>}
      </div>
    </div>
  )
}
