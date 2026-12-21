import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Photo } from '../components/Asset'
import { api } from '../lib/api'
import { formatPrice } from '../lib/format'
import type { ApiProduct } from '../lib/types'
import { Badge, btn, errMessage, inputCls, Loading, Notice, Pager, panel, td, th, useL, useResource, type Page } from './shared'

type Ref = { id: number; name: string; make_id?: number; model_name?: string; engine?: string | null; year_from?: number; make?: { name: string } }
type Movement = { id: number; type: string; quantity: number; stock_after: number; reason: string | null; by: string | null; created_at: string }

function Label({ text, children, className = '' }: { text: string; children: React.ReactNode; className?: string }) {
  return <label className={`flex min-w-0 flex-col gap-1 text-[11px] font-medium ${className}`}>{text}{children}</label>
}

function StockPanel({ product, onChange }: { product: ApiProduct; onChange: () => void }) {
  const l = useL()
  const { data, reload } = useResource<Page<Movement>>(`/admin/products/${product.id}/stock-movements`)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const d = new FormData(form)
    try {
      await api(`/admin/products/${product.id}/stock`, { method: 'POST', body: { type: d.get('type'), quantity: Number(d.get('quantity')), reason: String(d.get('reason') ?? '') || undefined } })
      form.reset()
      setMsg({ ok: true, text: '✓' })
      reload()
      onChange()
    } catch (err) {
      setMsg({ ok: false, text: errMessage(err) })
    }
  }
  return (
    <section className={`${panel} p-5`}>
      <h3 className="text-[15px] font-semibold">{l('Stock', 'Stock')} : {product.stock_quantity} <span className="text-[12px] font-normal text-muted">({l('seuil', 'threshold')} {product.low_stock_threshold})</span></h3>
      <form onSubmit={submit} className="mt-3 grid gap-3 sm:grid-cols-[150px_100px_1fr_auto]">
        <select name="type" className={inputCls} aria-label="Type"><option value="in">{l('Entrée (+)', 'Stock in (+)')}</option><option value="out">{l('Sortie (−)', 'Stock out (−)')}</option><option value="adjustment">{l('Inventaire (=)', 'Count (=)')}</option></select>
        <input name="quantity" type="number" min={0} required className={inputCls} aria-label={l('Quantité', 'Quantity')} placeholder={l('Qté', 'Qty')} />
        <input name="reason" className={inputCls} aria-label={l('Motif', 'Reason')} placeholder={l('Motif (facultatif)', 'Reason (optional)')} />
        <button className={btn('primary')} type="submit">{l('Appliquer', 'Apply')}</button>
      </form>
      {msg && <Notice ok={msg.ok}>{msg.text}</Notice>}
      <ul className="mt-3 max-h-48 divide-y divide-line overflow-auto text-[12px]">
        {data?.data.map((m) => (<li key={m.id} className="flex justify-between gap-2 py-1"><span>{new Date(m.created_at).toLocaleString()} · {m.reason ?? m.type}</span><span className="font-semibold">{m.quantity > 0 ? '+' : ''}{m.quantity} → {m.stock_after}</span></li>))}
      </ul>
    </section>
  )
}

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_IMAGE_BYTES = 4 * 1024 * 1024
const MAX_IMAGES = 10

/** Photos choisies avant l'enregistrement d'un nouveau produit (téléversées juste après sa création). */
function PendingImages({ files, setFiles, setMsg }: { files: File[]; setFiles: (f: File[]) => void; setMsg: (m: { ok: boolean; text: string } | null) => void }) {
  const l = useL()
  const urls = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files])
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls])
  const add = (list: FileList | null) => {
    if (!list) return
    const rejected: string[] = []
    for (const f of Array.from(list)) if (!IMAGE_TYPES.includes(f.type) || f.size > MAX_IMAGE_BYTES) rejected.push(f.name)
    const next = [...files, ...Array.from(list).filter((f) => !rejected.includes(f.name))].slice(0, MAX_IMAGES)
    setFiles(next)
    setMsg(rejected.length ? { ok: false, text: l(`Fichier refusé (JPG, PNG ou WebP, 4 Mo max) : ${rejected.join(', ')}`, `File rejected (JPG, PNG or WebP, 4 MB max): ${rejected.join(', ')}`) } : null)
  }
  return (
    <fieldset className="sm:col-span-3">
      <legend className="text-[11px] font-medium">{l('Photos du produit', 'Product photos')} ({files.length}/{MAX_IMAGES})</legend>
      <div className="mt-2 flex flex-wrap gap-3">
        {files.map((f, i) => (
          <div key={`${f.name}-${i}`} className="relative">
            <img src={urls[i]} alt={f.name} className="h-[72px] w-[86px] rounded border border-line bg-white object-contain" />
            {i === 0 && <span className="absolute bottom-0 left-0 rounded-tr bg-ink px-1 text-[9px] text-white">{l('Principale', 'Main')}</span>}
            <button type="button" aria-label={l('Retirer', 'Remove')} onClick={() => setFiles(files.filter((_, j) => j !== i))} className="absolute -right-2 -top-2 grid size-5 place-items-center rounded-full bg-danger text-[12px] leading-none text-white">×</button>
          </div>
        ))}
        {files.length < MAX_IMAGES && (
          <label className="flex h-[72px] w-[86px] cursor-pointer flex-col items-center justify-center rounded border border-dashed border-line bg-soft text-center text-[11px] font-semibold">
            + {l('Photo', 'Photo')}
            <input type="file" accept="image/png,image/jpeg,image/webp" multiple className="sr-only" onChange={(e) => { add(e.target.files); e.target.value = '' }} />
          </label>
        )}
      </div>
      <p className="mt-1 text-[11px] text-muted">{l('JPG, PNG ou WebP · 4 Mo max par photo · la première est la photo principale.', 'JPG, PNG or WebP · 4 MB max each · the first one is the main photo.')}</p>
    </fieldset>
  )
}

function Editor({ id, onClose, onSwitch }: { id: number | 'new'; onClose: (changed: boolean) => void; onSwitch: (id: number) => void }) {
  const l = useL()
  const cats = useResource<{ data: Ref[] }>('/admin/ref/categories')
  const brands = useResource<{ data: Ref[] }>('/admin/ref/brands')
  const suppliers = useResource<{ data: Ref[] }>('/admin/ref/suppliers')
  const models = useResource<{ data: Ref[] }>('/admin/ref/vehicle-models')
  const existing = useResource<{ data: ApiProduct & { supplier_id: number | null; ean: string | null } }>(id === 'new' ? '/admin/ref/brands' : `/admin/products/${id}`)
  const [product, setProduct] = useState<(ApiProduct & { supplier_id?: number | null; ean?: string | null }) | null>(null)
  const [errors, setErrors] = useState<Record<string, string[]>>({})
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [compat, setCompat] = useState<Set<number>>(new Set())
  const [modelFilter, setModelFilter] = useState('')
  const [specs, setSpecs] = useState<{ label: string; value: string }[]>([])
  const [changed, setChanged] = useState(false)
  const [pending, setPending] = useState<File[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (id !== 'new' && existing.data && 'data' in existing.data && !Array.isArray(existing.data.data)) {
      setProduct(existing.data.data)
      setCompat(new Set((existing.data.data.compatible_vehicles ?? []).map((v) => v.id)))
      setSpecs(existing.data.data.specifications ?? [])
    }
  }, [existing.data, id])

  if (!cats.data || !brands.data || !suppliers.data || !models.data || (id !== 'new' && !product)) return <Loading />
  const p = product

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const d = new FormData(e.currentTarget)
    const v = (k: string) => String(d.get(k) ?? '').trim()
    const body: Record<string, unknown> = {
      name: v('name'), sku: v('sku'), oem_number: v('oem_number') || null, ean: v('ean') || null, detail: v('detail') || null, headline: v('headline') || null, description: v('description') || null,
      category_id: Number(v('category_id')), brand_id: Number(v('brand_id')), supplier_id: v('supplier_id') ? Number(v('supplier_id')) : null,
      price: Number(v('price')), old_price: v('old_price') ? Number(v('old_price')) : null, low_stock_threshold: Number(v('low_stock_threshold') || 10),
      is_best_seller: d.get('is_best_seller') === 'on', status: d.get('status') === 'on',
      specifications: specs.filter((s) => s.label.trim() && s.value.trim()),
    }
    if (id === 'new') body.stock_quantity = Number(v('stock_quantity') || 0)
    setErrors({})
    if (saving) return // évite les doubles envois (deux produits identiques)
    setSaving(true)
    try {
      const res = await api<{ data: ApiProduct }>(id === 'new' ? '/admin/products' : `/admin/products/${id}`, { method: id === 'new' ? 'POST' : 'PUT', body })
      setChanged(true)
      if (id === 'new') {
        const failed: string[] = []
        for (const file of pending) {
          const fd = new FormData()
          fd.append('image', file)
          try {
            await api(`/admin/products/${res.data.id}/images`, { method: 'POST', body: fd })
          } catch {
            failed.push(file.name)
          }
        }
        if (failed.length === 0) {
          onClose(true)
          return
        }
        // Le produit existe déjà : on passe en modification pour pouvoir renvoyer les photos en échec.
        setPending([])
        setMsg({ ok: false, text: l(`Produit créé, mais ces photos n'ont pas pu être envoyées : ${failed.join(', ')}. Ajoutez-les ci-dessous.`, `Product created, but these photos failed to upload: ${failed.join(', ')}. Add them below.`) })
        onSwitch(res.data.id)
        return
      }
      await api(`/admin/products/${id}/compatibility`, { method: 'PUT', body: { vehicle_model_ids: [...compat] } })
      setProduct(res.data)
      setMsg({ ok: true, text: `✓ ${l('Enregistré', 'Saved')}` })
    } catch (err) {
      setErrors((err as { errors?: Record<string, string[]> }).errors ?? {})
      setMsg({ ok: false, text: errMessage(err) })
    } finally {
      setSaving(false)
    }
  }

  const upload = async (files: FileList | null) => {
    if (!files || id === 'new') return
    for (const file of Array.from(files)) {
      const fd = new FormData()
      fd.append('image', file)
      try {
        await api(`/admin/products/${id}/images`, { method: 'POST', body: fd })
      } catch (err) {
        setMsg({ ok: false, text: errMessage(err) })
      }
    }
    existing.reload()
    setChanged(true)
  }
  const err = (k: string) => errors[k]?.[0]
  const filteredModels = models.data.data.filter((m) => `${m.make?.name} ${m.model_name} ${m.engine ?? ''}`.toLowerCase().includes(modelFilter.toLowerCase()))

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h2 className="text-[20px] font-bold">{id === 'new' ? l('Nouveau produit', 'New product') : p?.name}</h2>
        <button type="button" className={btn()} onClick={() => onClose(changed)}>← {l('Retour à la liste', 'Back to list')}</button>
      </div>
      <form onSubmit={save} className={`${panel} grid gap-4 p-5 sm:grid-cols-3`} noValidate>
        <Label text={l('Nom *', 'Name *')} className="sm:col-span-2"><input name="name" defaultValue={p?.name} required className={inputCls} aria-invalid={!!err('name')} />{err('name') && <span className="text-danger">{err('name')}</span>}</Label>
        <Label text={l('Référence (SKU) *', 'SKU *')}><input name="sku" defaultValue={p?.sku} required className={inputCls} aria-invalid={!!err('sku')} />{err('sku') && <span className="text-danger">{err('sku')}</span>}</Label>
        <Label text="OEM"><input name="oem_number" defaultValue={p?.oem_number ?? ''} className={inputCls} /></Label>
        <Label text="EAN"><input name="ean" defaultValue={p?.ean ?? ''} className={inputCls} /></Label>
        <Label text={l('Conditionnement', 'Pack size')}><input name="detail" defaultValue={p?.detail ?? ''} className={inputCls} placeholder="5 litres" /></Label>
        <Label text={l('Catégorie *', 'Category *')}><select name="category_id" defaultValue={p?.category?.id} required className={inputCls}>{cats.data.data.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Label>
        <Label text={l('Marque *', 'Brand *')}><select name="brand_id" defaultValue={p?.brand?.id} required className={inputCls}>{brands.data.data.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Label>
        <Label text={l('Fournisseur', 'Supplier')}><select name="supplier_id" defaultValue={p?.supplier_id ?? ''} className={inputCls}><option value="">—</option>{suppliers.data.data.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Label>
        <Label text={l('Prix (FCFA) *', 'Price (FCFA) *')}><input name="price" type="number" min={0} step="1" defaultValue={p?.price} required className={inputCls} aria-invalid={!!err('price')} />{err('price') && <span className="text-danger">{err('price')}</span>}</Label>
        <Label text={l('Ancien prix (promo)', 'Old price (sale)')}><input name="old_price" type="number" min={0} step="1" defaultValue={p?.old_price ?? ''} className={inputCls} aria-invalid={!!err('old_price')} />{err('old_price') && <span className="text-danger">{err('old_price')}</span>}</Label>
        {id === 'new' && <Label text={l('Stock initial', 'Initial stock')}><input name="stock_quantity" type="number" min={0} defaultValue={0} className={inputCls} /></Label>}
        <Label text={l('Seuil de stock faible', 'Low-stock threshold')}><input name="low_stock_threshold" type="number" min={0} defaultValue={p?.low_stock_threshold ?? 10} className={inputCls} /></Label>
        <Label text={l('Accroche', 'Headline')} className="sm:col-span-3"><input name="headline" defaultValue={p?.headline ?? ''} className={inputCls} /></Label>
        <Label text="Description" className="sm:col-span-3"><textarea name="description" rows={4} defaultValue={p?.description ?? ''} className="rounded-[4px] border border-line p-3 text-[13px]" /></Label>
        <fieldset className="sm:col-span-3">
          <legend className="text-[11px] font-medium">{l('Caractéristiques', 'Specifications')}</legend>
          {specs.map((s, i) => (
            <div key={i} className="mt-2 grid grid-cols-[1fr_1fr_auto] gap-2">
              <input aria-label="label" value={s.label} onChange={(e) => setSpecs(specs.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} className={inputCls} />
              <input aria-label="value" value={s.value} onChange={(e) => setSpecs(specs.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} className={inputCls} />
              <button type="button" className={btn('danger')} onClick={() => setSpecs(specs.filter((_, j) => j !== i))}>×</button>
            </div>
          ))}
          <button type="button" className={`${btn()} mt-2`} onClick={() => setSpecs([...specs, { label: '', value: '' }])}>+ {l('Ajouter une ligne', 'Add a row')}</button>
        </fieldset>
        {id === 'new' && <PendingImages files={pending} setFiles={setPending} setMsg={setMsg} />}
        <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" name="status" defaultChecked={p?.status ?? true} /> {l('Visible dans la boutique', 'Visible in shop')}</label>
        <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" name="is_best_seller" defaultChecked={p?.is_best_seller} /> {l('Meilleure vente', 'Best seller')}</label>
        <div className="flex items-center gap-3 sm:col-span-3"><button type="submit" disabled={saving} className={btn('primary')}>{saving ? l('Enregistrement…', 'Saving…') : l('Enregistrer', 'Save')}</button>{msg && <Notice ok={msg.ok}>{msg.text}</Notice>}</div>
      </form>

      {p && id !== 'new' && (
        <>
          <section className={`${panel} p-5`}>
            <h3 className="text-[15px] font-semibold">{l('Images', 'Images')}</h3>
            <label className="mt-3 inline-flex cursor-pointer rounded-[5px] border border-dashed border-line bg-soft px-4 py-3 text-[12px] font-semibold">+ {l('Ajouter des photos (JPG, PNG, WebP · 4 Mo max)', 'Add photos (JPG, PNG, WebP · 4 MB max)')}<input type="file" accept="image/png,image/jpeg,image/webp" multiple className="sr-only" onChange={(e) => void upload(e.target.files)} /></label>
            <ImageList key={p.images.join('|')} productId={p.id} onChange={() => { existing.reload(); setChanged(true) }} />
          </section>
          <section className={`${panel} p-5`}>
            <h3 className="text-[15px] font-semibold">{l('Véhicules compatibles', 'Compatible vehicles')} ({compat.size})</h3>
            <input value={modelFilter} onChange={(e) => setModelFilter(e.target.value)} placeholder={l('Filtrer…', 'Filter…')} className={`${inputCls} mt-3 max-w-[300px]`} />
            <ul className="mt-3 grid max-h-64 gap-1 overflow-auto sm:grid-cols-2">
              {filteredModels.map((m) => (<li key={m.id}><label className="flex items-center gap-2 text-[12px]"><input type="checkbox" checked={compat.has(m.id)} onChange={() => setCompat((s) => { const n = new Set(s); n.has(m.id) ? n.delete(m.id) : n.add(m.id); return n })} />{m.make?.name} {m.model_name} {m.engine && `· ${m.engine}`} ({m.year_from})</label></li>))}
            </ul>
            <p className="mt-2 text-[11px] text-muted">{l('Cliquez sur « Enregistrer » ci-dessus pour valider la sélection.', 'Click “Save” above to apply the selection.')}</p>
          </section>
          <StockPanel product={p} onChange={() => { existing.reload(); setChanged(true) }} />
        </>
      )}
    </div>
  )
}

/** Images du produit avec miniature et bouton de suppression (route admin dédiée). */
function ImageList({ productId, onChange }: { productId: number; onChange: () => void }) {
  const l = useL()
  const { data, reload } = useResource<{ data: { id: number; url: string }[] }>(`/admin/products/${productId}/images`)
  if (!data?.data.length) return <p className="mt-3 text-[12px] text-muted">{l('Aucune photo pour le moment.', 'No photos yet.')}</p>
  return (
    <ul className="mt-3 flex flex-wrap gap-3">
      {data.data.map((i, idx) => (
        <li key={i.id} className="relative">
          <Photo src={i.url} alt="" className="h-[72px] w-[86px] rounded border border-line bg-white object-contain" />
          {idx === 0 && <span className="absolute bottom-0 left-0 rounded-tr bg-ink px-1 text-[9px] text-white">{l('Principale', 'Main')}</span>}
          <button type="button" aria-label={l('Supprimer la photo', 'Delete photo')} className="absolute -right-2 -top-2 grid size-5 place-items-center rounded-full bg-danger text-[12px] leading-none text-white" onClick={async () => { if (window.confirm(l('Supprimer cette photo ?', 'Delete this photo?'))) { await api(`/admin/product-images/${i.id}`, { method: 'DELETE' }); reload(); onChange() } }}>×</button>
        </li>
      ))}
    </ul>
  )
}

export default function Products() {
  const l = useL()
  const [editing, setEditing] = useState<number | 'new' | null>(null)
  const [q, setQ] = useState('')
  const [trashed, setTrashed] = useState('')
  const [lowStock, setLowStock] = useState(false)
  const [page, setPage] = useState(1)
  const { data, error, reload } = useResource<Page<ApiProduct>>('/admin/products', { q, trashed, low_stock: lowStock ? 1 : undefined, page, per_page: 15 })

  if (editing !== null) return <Editor id={editing} onSwitch={setEditing} onClose={(c) => { setEditing(null); if (c) reload() }} />

  const remove = async (p: ApiProduct) => { if (window.confirm(l(`Supprimer « ${p.name} » ? Il sera masqué mais conservé dans les commandes.`, `Delete “${p.name}”? It is hidden but kept in past orders.`))) { await api(`/admin/products/${p.id}`, { method: 'DELETE' }); reload() } }
  const restore = async (p: ApiProduct) => { await api(`/admin/products/${p.id}/restore`, { method: 'POST' }); reload() }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[26px] font-bold">{l('Produits', 'Products')}</h1>
        <button type="button" className={btn('primary')} onClick={() => setEditing('new')}>+ {l('Nouveau produit', 'New product')}</button>
      </div>
      <div className="flex flex-wrap gap-3">
        <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} placeholder={l('Nom, SKU, OEM…', 'Name, SKU, OEM…')} aria-label={l('Rechercher', 'Search')} className={`${inputCls} max-w-[280px]`} />
        <select value={trashed} onChange={(e) => { setTrashed(e.target.value); setPage(1) }} aria-label="Filtre" className={`${inputCls} max-w-[200px]`}><option value="">{l('Actifs', 'Active')}</option><option value="with">{l('Avec supprimés', 'Including deleted')}</option><option value="only">{l('Supprimés', 'Deleted')}</option></select>
        <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={lowStock} onChange={(e) => { setLowStock(e.target.checked); setPage(1) }} />{l('Stock faible', 'Low stock')}</label>
      </div>
      <div className={`${panel} overflow-x-auto`}>
        {!data ? <Loading error={error} /> : (
          <table className="w-full min-w-[760px]">
            <thead><tr><th className={th}>{l('Produit', 'Product')}</th><th className={th}>SKU</th><th className={th}>{l('Catégorie', 'Category')}</th><th className={th}>{l('Prix', 'Price')}</th><th className={th}>Stock</th><th className={th} /></tr></thead>
            <tbody className="divide-y divide-line">
              {data.data.map((p) => (
                <tr key={p.id}>
                  <td className={td}><div className="flex items-center gap-3"><Photo src={p.image ?? ''} alt="" className="h-10 w-12 object-contain" /><span><strong>{p.name}</strong><br /><span className="text-[11px] text-muted">{p.brand?.name}</span></span></div></td>
                  <td className={td}>{p.sku}</td><td className={td}>{p.category?.name}</td><td className={td}>{formatPrice(p.price)}</td>
                  <td className={td}><Badge tone={p.stock_quantity === 0 ? 'bad' : p.stock_quantity <= (p.low_stock_threshold ?? 10) ? 'warn' : 'ok'}>{p.stock_quantity}</Badge>{p.status === false && <> <Badge>{l('Masqué', 'Hidden')}</Badge></>}</td>
                  <td className={`${td} whitespace-nowrap`}>
                    {p.deleted_at ? <button type="button" className={btn()} onClick={() => void restore(p)}>{l('Restaurer', 'Restore')}</button> : <><button type="button" className={btn()} onClick={() => setEditing(p.id)}>{l('Modifier', 'Edit')}</button> <button type="button" className={btn('danger')} onClick={() => void remove(p)}>{l('Supprimer', 'Delete')}</button></>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && <Pager page={data.current_page} last={data.last_page} onPage={setPage} />}
      </div>
    </div>
  )
}
