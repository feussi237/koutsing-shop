import { useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Photo } from '../components/Asset'
import { Field, button, card, inputClass } from '../components/ui'
import { CATALOGUE_TOTAL, CATEGORIES, PRODUCTS } from '../data/catalog'
import { formatNumber, formatPrice } from '../lib/format'

type Row = {
  id: string
  name: string
  /** Libellé court affiché dans le tableau */
  listName?: string
  brand: string
  reference: string
  oem: string
  category: string
  price: number
  stock: number
  description: string
  image: string
}

const INITIAL: Row[] = PRODUCTS.map((p) => ({
  id: p.id,
  name: p.fullName ?? p.name,
  listName: p.name,
  brand: p.brand,
  reference: p.reference,
  oem: p.id === 'disques-bosch' ? 'PSA 4249.19' : '',
  category: p.category,
  price: p.price,
  stock: p.stock,
  description:
    p.id === 'disques-bosch'
      ? 'Disques ventilés avec finition anticorrosion.\nDiamètre : 283 mm. Vendus par paire pour le train avant.'
      : '',
  image: p.image,
}))
const NEW_ROW: Row = { id: '', name: '', brand: '', reference: '', oem: '', category: 'Freinage', price: 0, stock: 0, description: '', image: '' }

const MENU = ['Vue d’ensemble', 'Produits', 'Catégories', 'Commandes', 'Clients', 'Compatibilité']

const STATS = [
  { label: 'Produits actifs', value: formatNumber(CATALOGUE_TOTAL), note: 'Toutes catégories confondues', color: '' },
  { label: 'Stock faible', value: '37', note: 'Moins de 10 unités disponibles', color: 'text-[#9a6b21]' },
  { label: 'En rupture', value: '8', note: 'Un réapprovisionnement s’impose', color: 'text-danger' },
  { label: 'Catégories', value: '12', note: 'Une offre facile à parcourir', color: '' },
]

const shortCategory = (c: string) => (c === 'Huiles & entretien' ? 'Entretien' : c)
const toInteger = (text: string) => Number(text.replace(/\D/g, '').slice(0, 9))
const columns = 'grid grid-cols-[370px_160px_148px_103px_143px_1fr] items-center px-5'

function Filter({ label, value, options, onChange, className }: { label: string; value: string; options: string[]; onChange: (v: string) => void; className: string }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`h-[37px] rounded-[4px] border border-line bg-white px-[10px] text-[11px] text-muted ${className}`}
    >
      <option value="">{label}</option>
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  )
}

const Labelled = ({ label, className = '', children }: { label: string; className?: string; children: ReactNode }) => (
  <label className={`flex min-w-0 flex-col gap-2 text-[11px] leading-[13px] font-medium ${className}`}>
    {label}
    {children}
  </label>
)

function ProductForm({ row, brands, categories, onSave, onCancel, onDelete }: {
  row: Row
  brands: string[]
  categories: string[]
  onSave: (row: Row) => void
  onCancel: () => void
  onDelete: () => void
}) {
  const [draft, setDraft] = useState(row)
  const [dirty, setDirty] = useState(false)
  const [preview, setPreview] = useState<string[]>([])
  const set = <K extends keyof Row>(key: K, value: Row[K]) => {
    setDraft({ ...draft, [key]: value })
    setDirty(true)
  }
  const small = 'h-[42px] text-[12px] font-normal'
  const select = `${inputClass} ${small}`
  const field = { className: small, labelClass: 'mb-2 text-[11px]' }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSave(draft.name === row.name ? draft : { ...draft, listName: undefined })
    setDirty(false)
  }

  return (
    <form id="editeur" onSubmit={submit} className={`${card} p-[23px] pb-0`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-bold">{row.id ? 'Modifier le produit' : 'Nouveau produit'}</h2>
          <p role="status" className="mt-[10px] text-[11px] text-muted">
            {dirty ? 'Modifications non enregistrées' : row.id ? 'Brouillon enregistré il y a quelques secondes' : 'Complétez les informations'}
          </p>
        </div>
        <p className="w-[59px] rounded-[4px] bg-success-bg py-[6px] text-center text-[11px] font-medium text-success">
          {row.id ? 'Actif' : 'Neuf'}
        </p>
      </div>

      <div className="mt-[24px] grid gap-x-6 gap-y-4 sm:grid-cols-3">
        <Field {...field} label="Nom du produit" required value={draft.name} onChange={(e) => set('name', e.target.value)} wrapperClass="sm:col-span-3" />
        <Field {...field} label="Référence" required value={draft.reference} onChange={(e) => set('reference', e.target.value)} />
        <Field {...field} label="Code OEM" value={draft.oem} onChange={(e) => set('oem', e.target.value)} />
        <Field {...field} label="Marque" required list="marques" value={draft.brand} onChange={(e) => set('brand', e.target.value)} />
        <datalist id="marques">
          {brands.map((b) => (
            <option key={b} value={b} />
          ))}
        </datalist>
        <Labelled label="Catégorie">
          <select value={draft.category} onChange={(e) => set('category', e.target.value)} className={select}>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Labelled>
        <Field {...field} label="Prix TTC (FCFA)" inputMode="numeric" required value={formatNumber(draft.price)} onChange={(e) => set('price', toInteger(e.target.value))} />
        <Field {...field} label="Quantité en stock" inputMode="numeric" required value={draft.stock} onChange={(e) => set('stock', toInteger(e.target.value))} />
        <Labelled label="Description" className="sm:col-span-3">
          <textarea value={draft.description} onChange={(e) => set('description', e.target.value)} className={`${inputClass} h-[61px] resize-none py-[10px] text-[12px] leading-[19px] font-normal text-muted`} />
        </Labelled>
      </div>

      <p className="mt-5 text-[11px] font-medium">Images du produit</p>
      <div className="mt-[10px] flex flex-wrap gap-[18px]">
        {(preview.length ? preview : [draft.image]).filter(Boolean).map((src) => (
          <Photo key={src} src={src} alt={draft.name} className="h-[72px] w-[86px] object-contain" />
        ))}
        <label className="flex min-h-[72px] min-w-[220px] flex-1 cursor-pointer flex-col justify-center rounded-[4px] border border-dashed border-line bg-soft px-[17px] py-2 focus-within:border-accent">
          <span className="text-[12px] font-semibold">+&nbsp; Ajouter des photos</span>
          <span className="mt-[10px] text-[11px] text-muted">Glissez vos images ici · JPG, PNG · Jusqu’à 8 images</span>
          <input
            type="file"
            accept="image/png,image/jpeg"
            multiple
            className="sr-only"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []).slice(0, 8)
              preview.forEach((url) => URL.revokeObjectURL(url))
              setPreview(files.map((f) => URL.createObjectURL(f)))
              setDirty(true)
            }}
          />
        </label>
      </div>

      <div className="mt-[15px] flex flex-wrap items-center gap-4 border-t border-line pt-[13px] pb-1">
        <button type="submit" className={button('primary', 'h-[42px] w-[267px] text-[12px]')}>
          Enregistrer les modifications
        </button>
        <button type="button" onClick={onCancel} className={button('soft', 'h-[42px] w-[112px] text-[12px]')}>
          Annuler
        </button>
        {row.id && (
          <button type="button" onClick={onDelete} className="ml-auto pr-4 text-[11px] font-medium text-danger">
            Supprimer le produit
          </button>
        )}
      </div>
    </form>
  )
}

function Categories({ items, onSave }: { items: { name: string; count: number }[]; onSave: (previous: string | null, name: string) => boolean }) {
  const [editing, setEditing] = useState<string | null>('Freinage')
  const [name, setName] = useState('Freinage')
  const [all, setAll] = useState(false)
  const [message, setMessage] = useState('')

  const edit = (value: string | null) => {
    setEditing(value)
    setName(value ?? '')
    setMessage('')
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const clean = name.trim()
    if (!clean) return setMessage('Saisissez un nom.')
    if (!onSave(editing, clean)) return setMessage('Cette catégorie existe déjà.')
    edit(clean)
    setMessage('✓ Catégorie enregistrée.')
  }

  return (
    <section id="categories" className={`${card} p-[23px]`}>
      <h2 className="text-[20px] font-bold">Catégories</h2>
      <p className="mt-[11px] text-[12px] text-muted">Organisez votre catalogue.</p>
      <ul className="mt-[19px]">
        {(all ? items : items.slice(0, 4)).map((c) => (
          <li key={c.name} className="flex h-[57px] items-center justify-between border-b border-line">
            <span>
              <span className="block text-[13px] font-medium">{c.name}</span>
              <span className="mt-[5px] block text-[10px] text-muted">{c.count} pièces</span>
            </span>
            <button type="button" onClick={() => edit(c.name)} aria-label={`Modifier ${c.name}`} className="pr-[6px] text-[11px] font-medium text-accent">
              Modifier
            </button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => setAll(!all)} className="mt-[23px] mb-[25px] text-[12px] font-medium text-accent">
        {all ? 'Réduire la liste' : 'Voir les 12 catégories'}&nbsp; →
      </button>
      <form onSubmit={submit} className="border-t border-line pt-[22px]">
        <h3 className="mb-[19px] text-[14px] font-semibold">Créer ou modifier une catégorie</h3>
        <Field label="Nom de la catégorie" value={name} onChange={(e) => setName(e.target.value)} className="h-[42px] text-[12px]" />
        <div className="mt-[26px] flex gap-[13px]">
          <button type="submit" className={button('primary', 'h-[42px] flex-1 text-[12px]')}>
            {editing ? 'Mettre à jour' : 'Créer'}
          </button>
          <button type="button" onClick={() => edit(null)} className={button('soft', 'h-[42px] flex-1 text-[12px]')}>
            +&nbsp; Nouvelle
          </button>
        </div>
        <p role="status" className="mt-2 text-[12px] text-muted empty:hidden">{message}</p>
      </form>
    </section>
  )
}

export default function Admin() {
  // Données en mémoire : les changements sont perdus au rechargement.
  const [rows, setRows] = useState(INITIAL)
  const [selected, setSelected] = useState<string>(INITIAL[0].id)
  const [revision, setRevision] = useState(0)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [brand, setBrand] = useState('')
  const [stock, setStock] = useState('')
  const [categories, setCategories] = useState(() => {
    const counts: Record<string, number> = { Freinage: 328, Filtres: 214, Moteur: 186, Suspension: 142 }
    return CATEGORIES.map((name) => ({ name: name as string, count: counts[name] ?? 0 }))
  })

  const categoryNames = categories.map((c) => c.name)
  const brands = [...new Set(rows.map((r) => r.brand))]
  const current = rows.find((r) => r.id === selected) ?? NEW_ROW

  const visible = rows.filter(
    (r) =>
      `${r.name} ${r.reference} ${r.oem}`.toLowerCase().includes(query.trim().toLowerCase()) &&
      (!category || r.category === category) &&
      (!brand || r.brand === brand) &&
      (!stock || (stock === 'Stock faible' ? r.stock > 0 && r.stock < 10 : stock === 'En rupture' ? r.stock === 0 : r.stock >= 10)),
  )

  const open = (id: string) => {
    setSelected(id)
    setRevision((n) => n + 1)
    setTimeout(() => document.getElementById('editeur')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }))
  }

  const save = (row: Row) => {
    const id = row.id || crypto.randomUUID()
    setRows((list) => (row.id ? list.map((r) => (r.id === row.id ? row : r)) : [...list, { ...row, id }]))
    setSelected(id)
  }

  const remove = (id: string) => {
    const row = rows.find((r) => r.id === id)
    if (!row || !window.confirm(`Supprimer « ${row.name} » ?`)) return
    setRows((list) => list.filter((r) => r.id !== id))
    if (selected === id) setSelected('')
  }

  const saveCategory = (previous: string | null, name: string) => {
    if (name !== previous && categoryNames.includes(name)) return false
    setCategories((list) => (previous ? list.map((c) => (c.name === previous ? { ...c, name } : c)) : [{ name, count: 0 }, ...list]))
    if (previous) setRows((list) => list.map((r) => (r.category === previous ? { ...r, category: name } : r)))
    setRevision((n) => n + 1)
    return true
  }

  const exportCsv = () => {
    const quote = (v: string | number) => {
      const text = String(v)
      // Évite qu'un tableur interprète une cellule comme une formule
      return `"${(/^[=+\-@]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`
    }
    const csv = [
      ['Produit', 'Marque', 'Référence', 'Catégorie', 'Prix TTC', 'Stock'],
      ...visible.map((r) => [r.name, r.brand, r.reference, r.category, r.price, r.stock]),
    ]
      .map((line) => line.map(quote).join(';'))
      .join('\r\n')
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }))
    const link = Object.assign(document.createElement('a'), { href: url, download: 'produits.csv' })
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex min-h-screen flex-col bg-soft lg:flex-row">
      <aside aria-label="Navigation administration" className="flex flex-col bg-ink px-4 py-5 text-[#c1cbd5] lg:w-[224px] lg:shrink-0 lg:pt-8 lg:pb-[42px]">
        <p className="text-[24px] font-bold whitespace-nowrap text-white lg:-mx-1">KOUTSING SHOP</p>
        <p className="mt-[14px] px-3 text-[9px] font-semibold tracking-[1.7px] text-[#aebbc8]">ADMINISTRATION</p>
        <ul className="mt-5 flex gap-[10px] overflow-x-auto text-[13px] font-medium lg:mt-[54px] lg:flex-col">
          {MENU.map((item) => {
            const target = item === 'Produits' ? 'produits' : item === 'Catégories' ? 'categories' : null
            const active = item === 'Produits'
            return (
              <li key={item} className="shrink-0">
                <button
                  type="button"
                  disabled={!target}
                  title={target ? undefined : 'Écran non fourni dans la maquette'}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => document.getElementById(target!)?.scrollIntoView({ behavior: 'smooth' })}
                  className={`h-[43px] w-full rounded-[5px] px-[18px] text-left disabled:cursor-default ${active ? 'bg-accent font-semibold text-white' : ''}`}
                >
                  {item}
                </button>
              </li>
            )
          })}
        </ul>
        <hr className="mx-2 mt-[44px] hidden border-line lg:block" />
        <Link to="/" className="mt-[27px] px-3 text-[12px] hover:text-white">
          ←&nbsp; Retour à la boutique
        </Link>
        <div className="mt-auto hidden px-3 pt-10 lg:block">
          <p className="text-[11px] text-[#aebbc8]">Espace sécurisé</p>
          <Link to="/connexion" className="mt-[21px] block text-[12px] font-medium text-white">
            Se déconnecter&nbsp; ↪
          </Link>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex h-[72px] items-center justify-between gap-4 bg-white px-4 text-[12px] text-muted sm:px-10">
          <p>Catalogue&nbsp; /&nbsp; Produits</p>
          <div className="flex items-center">
            <Link to="/" className="hidden w-[190px] sm:block">
              Boutique en ligne&nbsp; ↗
            </Link>
            <div className="sm:w-[136px]">
              <p className="font-semibold text-ink">Tassimo</p>
              <p className="mt-[5px] text-[10px]">Administratrice</p>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1216px] px-4 pt-[31px] pb-6 sm:px-10">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-[30px] font-bold">Produits &amp; stocks</h1>
              <p className="mt-[10px] text-[13px] text-muted">Un catalogue à jour, des clients qui roulent sereinement.</p>
            </div>
            <button type="button" onClick={() => open('')} className={button('primary', 'mt-[6px] h-[42px] w-[200px] text-[12px]')}>
              +&nbsp; Ajouter un produit
            </button>
          </div>

          <dl className="mt-[26px] grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {STATS.map((s) => (
              <div key={s.label} className={`${card} h-[116px] px-[19px] pt-4`}>
                <dt className="text-[12px] font-medium text-muted">{s.label}</dt>
                <dd className={`mt-[9px] text-[29px] font-bold ${s.color}`}>{s.value}</dd>
                <dd className="mt-[11px] text-[10px] text-muted">{s.note}</dd>
              </div>
            ))}
          </dl>

          <section id="produits" className={`${card} mt-6 lg:min-h-[534px]`}>
            <div className="px-[19px] pt-5">
              <div className="flex items-baseline gap-[15px]">
                <h2 className="text-[18px] font-semibold">Tous les produits</h2>
                <p className="text-[12px] text-muted">{formatNumber(CATALOGUE_TOTAL)}</p>
              </div>
              <div className="mt-[21px] flex min-h-[55px] flex-wrap items-start gap-4 pb-[11px]">
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Rechercher un nom, une référence, un OEM…"
                  aria-label="Rechercher dans le catalogue"
                  className={`${inputClass} h-[37px] text-[12px] xl:!w-[370px]`}
                />
                <Filter label="Toutes catégories" value={category} options={categoryNames} onChange={setCategory} className="w-[174px]" />
                <Filter label="Toutes marques" value={brand} options={brands} onChange={setBrand} className="w-[165px]" />
                <Filter label="Tous les stocks" value={stock} options={['En stock', 'Stock faible', 'En rupture']} onChange={setStock} className="w-[165px]" />
                <button type="button" onClick={exportCsv} className={button('soft', 'h-[42px] w-full text-[12px] sm:w-[158px] xl:ml-auto')}>
                  Exporter&nbsp; ↓
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <div role="table" aria-label="Produits" className="min-w-[1080px]">
                <div role="row" className={`${columns} h-[37px] bg-soft text-[10px] font-semibold text-muted`}>
                  {['Produit', 'Référence', 'Catégorie', 'Prix TTC', 'Stock', 'Actions'].map((h) => (
                    <span key={h} role="columnheader">{h}</span>
                  ))}
                </div>
                {visible.map((r) => (
                  <div key={r.id} role="row" className={`${r.id === selected ? 'bg-[#fffaf7]' : ''}`}>
                    <div className={`${columns} mx-0 h-[53px] border-b border-line`}>
                      <span role="cell" className="flex min-w-0 items-center gap-[13px]">
                        <Photo src={r.image} alt="" className="size-11 shrink-0 object-contain" />
                        <span className="min-w-0">
                          <span className="block truncate text-[12px] font-medium">{r.listName ?? r.name}</span>
                          <span className="mt-[5px] block text-[10px] text-muted">{r.brand}</span>
                        </span>
                      </span>
                      <span role="cell" className="text-[10px] text-muted">{r.reference}</span>
                      <span role="cell" className="text-[11px] text-muted">{shortCategory(r.category)}</span>
                      <span role="cell" className="text-[12px] font-medium">{formatPrice(r.price)}</span>
                      <span role="cell">
                        <span
                          className={`inline-block w-[100px] rounded-[4px] px-[11px] py-[6px] text-[10px] font-medium ${r.stock === 0 ? 'bg-accent-bg text-danger' : r.stock < 10 ? 'bg-warn-bg text-warn' : 'bg-success-bg text-success'}`}
                        >
                          {r.stock} en stock
                        </span>
                      </span>
                      <span role="cell" className="flex gap-[26px] text-[11px]">
                        <button type="button" onClick={() => open(r.id)} aria-label={`Modifier ${r.listName ?? r.name}`} className="font-medium text-accent">
                          Modifier
                        </button>
                        <button type="button" onClick={() => remove(r.id)} aria-label={`Supprimer ${r.listName ?? r.name}`} className="text-muted hover:text-danger">
                          Supprimer
                        </button>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            {!visible.length && <p className="p-8 text-center text-[13px] text-muted">Aucun produit trouvé.</p>}
            <div className="flex flex-wrap justify-between gap-2 px-[19px] py-6 text-[11px]">
              <p className="text-muted">
                Affichage de {visible.length ? 1 : 0} à {visible.length} sur {formatNumber(CATALOGUE_TOTAL)} produits
              </p>
              <p className="pr-6 whitespace-pre">←    1    2    3    …    208    →</p>
            </div>
          </section>

          <div className="mt-6 grid items-start gap-6 xl:grid-cols-[745fr_367fr]">
            <ProductForm
              key={`${selected}-${revision}`}
              row={current}
              brands={brands}
              categories={categoryNames}
              onSave={save}
              onCancel={() => open(selected || INITIAL[0].id)}
              onDelete={() => remove(current.id)}
            />
            <Categories items={categories} onSave={saveCategory} />
          </div>

          <footer className="mt-[22px] flex flex-wrap justify-between gap-2 text-[10px] text-muted">
            <p>© 2026 Autora · Administration</p>
            <p>Dernière synchronisation des stocks : aujourd’hui à 10:42</p>
          </footer>
        </main>
      </div>
    </div>
  )
}
