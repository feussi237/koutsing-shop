import { useState, type FormEvent, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { Photo } from '../components/Asset'
import ProductCard from '../components/ProductCard'
import Reassurance from '../components/Reassurance'
import { Breadcrumb, Checkbox, button, container } from '../components/ui'
import { CATALOGUE_TOTAL, CATEGORIES, PRICE_MAX, PRODUCTS, VEHICLE } from '../data/catalog'
import { formatNumber, formatPrice, plural } from '../lib/format'

const MODELS: Record<string, string[]> = {
  Peugeot: ['308 II', '208', '3008'],
  Renault: ['Clio IV', 'Mégane III'],
  Citroën: ['C4 II', 'C3'],
  Toyota: ['Corolla', 'Yaris'],
}
const YEARS = ['2020', '2019', '2018', '2017', '2016', '2015', '2014']
const SIDEBAR_CATEGORIES = CATEGORIES.slice(0, 4)
const BRANDS = ['Bosch', 'Brembo', 'Mann-Filter', 'Monroe']
const chipWidths = ['xl:w-[161px]', 'xl:w-[110px]', 'xl:w-[91px]', 'xl:w-[98px]', 'xl:w-[129px]', 'xl:w-[117px]', 'xl:w-[166px]']
const DEFAULT_PRICE: [number, number] = [0, 124000]

type Vehicle = { make: string; model: string; year: string }
const DEFAULT_VEHICLE: Vehicle = { make: VEHICLE.make, model: VEHICLE.model, year: VEHICLE.year }

function SelectBox({ label, value, options, onChange, format = (v) => v }: {
  label: string
  value: string
  options: string[]
  onChange: (value: string) => void
  format?: (value: string) => string
}) {
  return (
    <label className="relative block h-[49px] rounded-[4px] border border-[#e2e6ea] bg-white">
      <span className="pointer-events-none absolute top-[4px] left-[12px] text-[10px] text-muted">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="size-full appearance-none bg-transparent pt-[15px] pr-8 pl-[12px] text-[14px] font-medium"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {format(o)}
          </option>
        ))}
      </select>
      <span aria-hidden className="pointer-events-none absolute top-[11px] right-[14px] text-[18px] text-muted">⌄</span>
    </label>
  )
}

function VehicleSearch({ onApply }: { onApply: (vehicle: Vehicle) => void }) {
  const [draft, setDraft] = useState(DEFAULT_VEHICLE)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    onApply(draft)
    document.getElementById('catalogue')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <form
      onSubmit={submit}
      aria-label="Sélectionner mon véhicule"
      className="rounded-[8px] bg-white p-4 shadow-[0_5px_20px_rgba(20,31,43,0.08)] lg:h-[118px] lg:px-6 lg:py-0 lg:pt-4"
    >
      <div className="flex flex-col gap-1 md:flex-row md:items-baseline">
        <h2 className="text-[17px] font-semibold md:w-[298px]">Trouvez les pièces compatibles</h2>
        <p className="text-[12px] text-muted">Sélectionnez votre véhicule pour rouler sans vous tromper.</p>
      </div>
      <div className="mt-[14px] grid gap-4 sm:grid-cols-3 lg:grid-cols-[274fr_358fr_270fr_314px]">
        <SelectBox
          label="Marque"
          value={draft.make}
          options={Object.keys(MODELS)}
          onChange={(make) => setDraft({ ...draft, make, model: MODELS[make][0] })}
        />
        <SelectBox
          label="Modèle"
          value={draft.model}
          options={MODELS[draft.make]}
          onChange={(model) => setDraft({ ...draft, model })}
          format={(m) => (m === VEHICLE.model ? `${m} · ${VEHICLE.engine}` : m)}
        />
        <SelectBox label="Année" value={draft.year} options={YEARS} onChange={(year) => setDraft({ ...draft, year })} />
        <button type="submit" className={button('primary', 'mt-px h-11 text-[13px] sm:col-span-3 lg:col-span-1')}>
          Trouver mes pièces&nbsp; →
        </button>
      </div>
    </form>
  )
}

function Hero({ onApply }: { onApply: (vehicle: Vehicle) => void }) {
  return (
    <section className="relative lg:h-[383px]">
      <div className="absolute inset-x-0 top-0 h-[290px] overflow-hidden bg-ink">
        <div className="relative mx-auto h-full max-w-[1920px]">
          <Photo src="/assets/hero-automobile.png" alt="" className="size-full !border-0 !bg-ink object-cover" />
          <div className="absolute inset-y-0 left-0 w-full bg-gradient-to-r from-ink to-ink/0 md:w-[62.5%]" />
        </div>
      </div>
      <div className={`${container} relative pt-9`}>
        <div className="h-[201px]">
          <p className="text-[11px] font-bold tracking-[1.6px] text-accent-light">LA ROUTE COMMENCE PAR LA BONNE PIÈCE</p>
          <h1 className="mt-[14px] text-[34px] leading-[40px] font-bold text-white sm:text-[44px] sm:leading-[48px]">
            La bonne pièce.
            <br />
            Du premier coup.
          </h1>
          <p className="mt-5 ml-0.5 text-[14px] text-[#d2d9e1]">
            Des marques de confiance, pour votre véhicule et votre budget.
          </p>
        </div>
        <p className="absolute top-[230px] right-16 hidden h-7 w-[230px] rounded-[4px] bg-[#2b3540] px-[14px] py-[7px] text-[11px] font-medium text-white xl:block">
          ✓&nbsp; Plus de 50 000 références
        </p>
        <div className="relative">
          <VehicleSearch onApply={onApply} />
        </div>
      </div>
    </section>
  )
}

function FilterGroup({ title, className = '', children }: { title: string; className?: string; children: ReactNode }) {
  return (
    <fieldset className="mt-[21px] border-t border-line pt-[21px]">
      <legend className="sr-only">{title}</legend>
      <p aria-hidden className="text-[13px] font-semibold">{title}</p>
      <div className={className}>{children}</div>
    </fieldset>
  )
}

const toggle = (list: string[], value: string) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value]

export default function Catalogue() {
  const [params, setParams] = useSearchParams()
  const categories = params.getAll('categorie')
  const query = (params.get('q') ?? '').trim().toLowerCase()
  const offersOnly = params.has('offres')

  const [vehicle, setVehicle] = useState(DEFAULT_VEHICLE)
  const [brands, setBrands] = useState<string[]>([])
  const [price, setPrice] = useState(DEFAULT_PRICE)
  const [priceTouched, setPriceTouched] = useState(false)
  const [types, setTypes] = useState(['Véhicule de tourisme'])
  const [sort, setSort] = useState('pertinence')
  const [filtersOpen, setFiltersOpen] = useState(false)

  const isDefaultVehicle = vehicle.make === VEHICLE.make && vehicle.model === VEHICLE.model && vehicle.year === VEHICLE.year
  const vehicleName = `${vehicle.make} ${vehicle.model}`

  const setCategories = (next: string[]) => {
    const updated = new URLSearchParams(params)
    updated.delete('categorie')
    next.forEach((c) => updated.append('categorie', c))
    setParams(updated, { replace: true, preventScrollReset: true })
  }

  const reset = () => {
    setBrands([])
    setPrice(DEFAULT_PRICE)
    setPriceTouched(false)
    setTypes(['Véhicule de tourisme'])
    setParams({}, { replace: true })
  }

  const results = PRODUCTS.filter(
    (p) =>
      (!categories.length || categories.includes(p.category)) &&
      (!brands.length || brands.includes(p.brand)) &&
      p.price >= price[0] &&
      p.price <= price[1] &&
      (!offersOnly || p.oldPrice) &&
      (!query || `${p.name} ${p.brand} ${p.reference} ${p.category}`.toLowerCase().includes(query)),
  )
  if (sort === 'prix-asc') results.sort((a, b) => a.price - b.price)
  if (sort === 'prix-desc') results.sort((a, b) => b.price - a.price)
  if (sort === 'marque') results.sort((a, b) => a.brand.localeCompare(b.brand))

  const percent = (value: number) => (value / PRICE_MAX) * 100

  return (
    <>
      <Hero onApply={setVehicle} />

      <section id="catalogue" className={`${container} pt-6 pb-[35px] lg:pt-1`}>
        <Breadcrumb items={[{ label: 'Accueil', to: '/' }, { label: 'Pièces auto', to: '/' }, { label: vehicleName }]} />
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="mt-[14px]">
            <h2 className="text-[31px] leading-[38px] font-bold">Les pièces qu’il vous faut.</h2>
            <p className="mt-[6px] text-[13px] text-muted">
              {formatNumber(CATALOGUE_TOTAL)} pièces pour votre {vehicleName}
            </p>
          </div>
          <p className="flex h-[38px] items-center rounded-[5px] bg-success-bg px-[14px] text-[12px] font-medium text-success lg:mt-[14px] lg:w-[364px]">
            ✓&nbsp; {vehicleName} · {isDefaultVehicle ? `${VEHICLE.engine} · ` : ''}
            {vehicle.year}
          </p>
        </div>

        <div className="mt-5 flex gap-[10px] overflow-x-auto" role="group" aria-label="Catégories">
          {['Toutes les pièces', ...CATEGORIES].map((label, i) => {
            const active = i === 0 ? !categories.length : categories.length === 1 && categories[0] === label
            return (
              <button
                key={label}
                type="button"
                aria-pressed={active}
                onClick={() => setCategories(i === 0 ? [] : [label])}
                className={`h-[38px] shrink-0 rounded-[5px] border px-[15px] text-left text-[12px] ${chipWidths[i]} ${active ? 'border-ink bg-ink font-semibold text-white' : 'border-line bg-white font-medium text-muted hover:border-ink'}`}
              >
                {label}
              </button>
            )
          })}
        </div>

        <div className="mt-[25px] grid items-start gap-6 md:grid-cols-[240px_minmax(0,1fr)] xl:gap-9">
          <button
            type="button"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen(!filtersOpen)}
            className={button('secondary', 'h-11 text-[13px] md:hidden')}
          >
            {filtersOpen ? 'Masquer les filtres' : 'Afficher les filtres'}
          </button>
          <aside
            aria-label="Filtres du catalogue"
            className={`${filtersOpen ? '' : 'hidden'} rounded-[6px] border border-line bg-white px-[19px] pt-[21px] pb-6 md:block md:h-[732px] md:pb-0`}
          >
            <h3 className="text-[15px] font-semibold">Affiner ma recherche</h3>
            <button type="button" onClick={reset} className="mt-3 block text-[11px] font-medium text-accent">
              Réinitialiser
            </button>

            <div className="[&>fieldset:first-child]:mt-[18px]">
              <FilterGroup title="Catégorie" className="mt-5 flex flex-col gap-[17px]">
                {SIDEBAR_CATEGORIES.map((c) => (
                  <Checkbox key={c} boxClass="size-[15px]" className="items-center text-[13px] leading-[15px] text-muted" checked={categories.includes(c)} onChange={() => setCategories(toggle(categories, c))}>
                    {c}
                  </Checkbox>
                ))}
              </FilterGroup>

              <FilterGroup title="Marque de la pièce" className="mt-5 flex flex-col gap-[17px]">
                {BRANDS.map((b) => (
                  <Checkbox key={b} boxClass="size-[15px]" className="items-center text-[13px] leading-[15px] text-muted" checked={brands.includes(b)} onChange={() => setBrands(toggle(brands, b))}>
                    {b}
                  </Checkbox>
                ))}
              </FilterGroup>

              <FilterGroup title="Prix">
                <div className="relative mt-[21px] h-3">
                  <div className="absolute top-[5px] right-[3px] left-[3px] h-[3px] rounded-[2px] bg-line" />
                  <div className="absolute top-[5px] h-[3px] bg-accent" style={{ left: `${percent(price[0])}%`, right: `${100 - percent(price[1])}%` }} />
                  {([0, 1] as const).map((i) => (
                    <input
                      key={i}
                      type="range"
                      min={0}
                      max={PRICE_MAX}
                      step={1}
                      value={price[i]}
                      aria-label={i === 0 ? 'Prix minimum' : 'Prix maximum'}
                      aria-valuetext={formatPrice(price[i])}
                      onChange={(e) => {
                        const v = Number(e.target.value)
                        setPriceTouched(true)
                        setPrice(([min, max]) => (i === 0 ? [Math.min(v, max), max] : [min, Math.max(v, min)]))
                      }}
                      className="price-range"
                    />
                  ))}
                </div>
                <div className="mt-4 flex justify-between text-[12px] text-muted">
                  <span>{formatPrice(priceTouched ? price[0] : 0)}</span>
                  <span>{formatPrice(priceTouched ? price[1] : PRICE_MAX)}</span>
                </div>
              </FilterGroup>

              <FilterGroup title="Type de véhicule" className="mt-[22px] flex flex-col gap-[17px]">
                {['Véhicule de tourisme', 'Utilitaire'].map((t) => (
                  <Checkbox key={t} boxClass="size-[15px]" className="items-center text-[13px] leading-[15px] text-muted" checked={types.includes(t)} onChange={() => setTypes(toggle(types, t))}>
                    {t}
                  </Checkbox>
                ))}
              </FilterGroup>
            </div>
          </aside>

          <div className="min-w-0 md:-mt-1">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p aria-live="polite" className="text-[12px] text-muted">
                {plural(results.length, 'produit')} sur {formatNumber(CATALOGUE_TOTAL)}
              </p>
              <label className="relative flex h-[35px] w-[229px] items-center rounded-[4px] border border-line bg-white pl-[13px] text-[12px]">
                <span className="whitespace-pre">Trier par : </span>
                <select value={sort} onChange={(e) => setSort(e.target.value)} className="h-full flex-1 appearance-none bg-transparent pr-6">
                  <option value="pertinence">Pertinence</option>
                  <option value="prix-asc">Prix croissant</option>
                  <option value="prix-desc">Prix décroissant</option>
                  <option value="marque">Marque</option>
                </select>
                <span aria-hidden className="pointer-events-none absolute right-3 -mt-1">⌄</span>
              </label>
            </div>

            {results.length ? (
              <div className="mt-[18px] grid grid-cols-1 gap-x-4 gap-y-[18px] sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
                {results.map((p) => (
                  <ProductCard key={p.id} product={p} compatible={isDefaultVehicle} />
                ))}
              </div>
            ) : (
              <div className="mt-[18px] rounded-[6px] border border-line bg-white p-10 text-center">
                <p className="font-semibold">Aucune pièce ne correspond à ces critères.</p>
                <button type="button" onClick={reset} className={button('primary', 'mt-4 h-11 px-5 text-[13px]')}>
                  Réinitialiser les filtres
                </button>
              </div>
            )}

            {/* Seule la première page contient des données de démonstration */}
            <nav aria-label="Pagination" className="mt-[43px] flex items-center justify-center gap-[9px] text-[12px] lg:justify-start lg:pl-[350px]">
              {[1, 2, 3, 4, 5].map((n) => (
                <span
                  key={n}
                  aria-current={n === 1 ? 'page' : undefined}
                  className={`flex size-[34px] items-center justify-center rounded-[4px] font-medium ${n === 1 ? 'bg-ink text-white' : 'bg-white'}`}
                >
                  {n}
                </span>
              ))}
              <span className="whitespace-pre text-muted">…     52    →</span>
            </nav>
          </div>
        </div>
      </section>

      <Reassurance />
    </>
  )
}
