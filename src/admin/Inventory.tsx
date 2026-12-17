import { useState } from 'react'
import { formatPrice } from '../lib/format'
import { Badge, Loading, Pager, panel, td, th, useL, useResource, type Page } from './shared'

type Row = { id: number; name: string; sku: string; category: string | null; stock_quantity: number; low_stock_threshold: number; state: 'out' | 'low' | 'ok' }

/** Suivi des stocks : les produits à réapprovisionner arrivent en premier. */
export default function Inventory() {
  const l = useL()
  const [low, setLow] = useState(true)
  const [page, setPage] = useState(1)
  const { data, error } = useResource<{ summary: { products: number; out_of_stock: number; low_stock: number; stock_value: number } } & Page<Row>>('/admin/inventory', { low_stock: low ? 1 : undefined, page })
  if (!data) return <Loading error={error} />
  const s = data.summary
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-[26px] font-bold">{l('Stock & alertes', 'Stock & alerts')}</h1>
      <div className="grid gap-4 sm:grid-cols-4">
        {[[l('Produits', 'Products'), s.products], [l('Stock faible', 'Low stock'), s.low_stock], [l('En rupture', 'Out of stock'), s.out_of_stock], [l('Valeur du stock', 'Stock value'), formatPrice(s.stock_value)]].map(([k, v]) => (<div key={String(k)} className={`${panel} p-4`}><p className="text-[12px] text-muted">{k}</p><p className="mt-1 text-[22px] font-bold">{v}</p></div>))}
      </div>
      <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={low} onChange={(e) => { setLow(e.target.checked); setPage(1) }} />{l('Afficher seulement les produits à réapprovisionner', 'Show only products to restock')}</label>
      <div className={`${panel} overflow-x-auto`}>
        <table className="w-full min-w-[560px]">
          <thead><tr><th className={th}>{l('Produit', 'Product')}</th><th className={th}>SKU</th><th className={th}>{l('Catégorie', 'Category')}</th><th className={th}>Stock</th><th className={th}>{l('Seuil', 'Threshold')}</th></tr></thead>
          <tbody className="divide-y divide-line">
            {data.data.map((r) => (<tr key={r.id}><td className={td}>{r.name}</td><td className={td}>{r.sku}</td><td className={td}>{r.category}</td><td className={td}><Badge tone={r.state === 'out' ? 'bad' : r.state === 'low' ? 'warn' : 'ok'}>{r.stock_quantity}</Badge></td><td className={td}>{r.low_stock_threshold}</td></tr>))}
          </tbody>
        </table>
        <Pager page={data.current_page} last={data.last_page} onPage={setPage} />
      </div>
      <p className="text-[12px] text-muted">{l('Pour modifier un stock : Produits → Modifier → Stock.', 'To change a stock level: Products → Edit → Stock.')}</p>
    </div>
  )
}
