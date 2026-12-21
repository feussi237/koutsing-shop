import PhoneField from '../components/PhoneField'
import { useState, type FormEvent } from 'react'
import { api } from '../lib/api'
import { btn, errMessage, inputCls, Loading, Notice, panel, td, th, useL, useResource } from './shared'

type Item = { id: number; name?: string; slug?: string; phone?: string | null; email?: string | null; make_id?: number; model_name?: string; engine?: string | null; year_from?: number; year_to?: number | null; make?: { name: string } }
type Kind = 'categories' | 'brands' | 'suppliers' | 'vehicle-makes' | 'vehicle-models'

export default function Catalog() {
  const l = useL()
  const [kind, setKind] = useState<Kind>('categories')
  const tabs: [Kind, string][] = [['categories', l('Catégories', 'Categories')], ['brands', l('Marques', 'Brands')], ['vehicle-makes', l('Constructeurs', 'Vehicle makes')], ['vehicle-models', l('Modèles de véhicules', 'Vehicle models')], ['suppliers', l('Fournisseurs', 'Suppliers')]]
  const { data, error, reload } = useResource<{ data: Item[] }>(`/admin/ref/${kind}`)
  const makes = useResource<{ data: Item[] }>('/admin/ref/vehicle-makes')
  const [editing, setEditing] = useState<Item | 'new' | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const d = new FormData(e.currentTarget)
    const body: Record<string, unknown> = Object.fromEntries([...d.entries()].map(([k, v]) => [k, String(v).trim() || null]))
    for (const k of ['make_id', 'year_from', 'year_to']) if (body[k] !== undefined && body[k] !== null) body[k] = Number(body[k])
    try {
      await api(editing === 'new' ? `/admin/ref/${kind}` : `/admin/ref/${kind}/${(editing as Item).id}`, { method: editing === 'new' ? 'POST' : 'PUT', body })
      setEditing(null)
      setMsg({ ok: true, text: '✓' })
      reload()
    } catch (err) {
      setMsg({ ok: false, text: errMessage(err) })
    }
  }
  const remove = async (i: Item) => {
    if (!window.confirm(l('Supprimer cet élément ?', 'Delete this item?'))) return
    try {
      await api(`/admin/ref/${kind}/${i.id}`, { method: 'DELETE' })
      setMsg(null)
      reload()
    } catch (err) {
      setMsg({ ok: false, text: errMessage(err) })
    }
  }
  const cur = editing && editing !== 'new' ? editing : undefined
  const field = (name: string, label: string, type = 'text', req = false) => (
    <label className="flex flex-col gap-1 text-[11px] font-medium">{label}<input name={name} type={type} required={req} defaultValue={(cur as Record<string, unknown> | undefined)?.[name] as string ?? ''} className={inputCls} /></label>
  )

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-[26px] font-bold">{l('Catégories, marques et véhicules', 'Categories, brands and vehicles')}</h1>
      <div role="tablist" className="flex flex-wrap gap-2">
        {tabs.map(([k, label]) => (<button key={k} type="button" role="tab" aria-selected={kind === k} onClick={() => { setKind(k); setEditing(null); setMsg(null) }} className={btn(kind === k ? 'primary' : 'soft')}>{label}</button>))}
      </div>
      {msg && <Notice ok={msg.ok}>{msg.text}</Notice>}
      {editing ? (
        <form onSubmit={save} className={`${panel} grid gap-4 p-5 sm:grid-cols-2`}>
          {kind === 'vehicle-models' ? (
            <>
              <label className="flex flex-col gap-1 text-[11px] font-medium">{l('Constructeur', 'Make')}<select name="make_id" required defaultValue={cur?.make_id} className={inputCls}>{makes.data?.data.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
              {field('model_name', l('Modèle', 'Model'), 'text', true)}{field('engine', l('Motorisation', 'Engine'))}{field('year_from', l('Année de début', 'From year'), 'number', true)}{field('year_to', l('Année de fin', 'To year'), 'number')}
            </>
          ) : (
            <>
              {field('name', l('Nom', 'Name'), 'text', true)}
              {kind === 'categories' && field('description', 'Description')}
              {kind === 'suppliers' && <><PhoneField name="phone" label={l('Téléphone', 'Phone')} defaultValue={(cur as Item | undefined)?.phone} labelClass="mb-1 text-[11px]" className="h-[38px] text-[13px]" />{field('email', 'E-mail', 'email')}{field('address', l('Adresse', 'Address'))}</>}
            </>
          )}
          <div className="flex gap-3 sm:col-span-2"><button className={btn('primary')} type="submit">{l('Enregistrer', 'Save')}</button><button type="button" className={btn()} onClick={() => setEditing(null)}>{l('Annuler', 'Cancel')}</button></div>
        </form>
      ) : (
        <button type="button" className={`${btn('primary')} w-fit`} onClick={() => setEditing('new')}>+ {l('Ajouter', 'Add')}</button>
      )}
      <div className={`${panel} overflow-x-auto`}>
        {!data ? <Loading error={error} /> : (
          <table className="w-full min-w-[520px]">
            <thead><tr><th className={th}>{l('Nom', 'Name')}</th><th className={th}>{l('Détails', 'Details')}</th><th className={th} /></tr></thead>
            <tbody className="divide-y divide-line">
              {data.data.map((i) => (
                <tr key={i.id}>
                  <td className={td}>{kind === 'vehicle-models' ? `${i.make?.name ?? ''} ${i.model_name}` : i.name}</td>
                  <td className={`${td} text-muted`}>{kind === 'vehicle-models' ? `${i.engine ?? ''} ${i.year_from}–${i.year_to ?? ''}` : (i.slug ?? [i.phone, i.email].filter(Boolean).join(' · '))}</td>
                  <td className={`${td} text-right whitespace-nowrap`}><button type="button" className={btn()} onClick={() => setEditing(i)}>{l('Modifier', 'Edit')}</button> <button type="button" className={btn('danger')} onClick={() => void remove(i)}>{l('Supprimer', 'Delete')}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
