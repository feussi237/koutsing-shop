import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { Photo } from '../components/Asset'
import ProductCard from '../components/ProductCard'
import Reassurance from '../components/Reassurance'
import { Breadcrumb, Checkbox, button, container, inputClass } from '../components/ui'
import { useT } from '../i18n'
import { api, type Paginated } from '../lib/api'
import { BrakeDisc, SearchLoader } from '../components/Loaders'
import { formatNumber, formatPrice } from '../lib/format'
import { toProduct, type ApiProduct, type Product, type VehicleMake } from '../lib/types'

type Named = { id: number; name: string; slug: string; products_count: number }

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
          <option key={o || 'all'} value={o}>
            {format(o)}
          </option>
        ))}
      </select>
      <span aria-hidden className="pointer-events-none absolute top-[11px] right-[14px] text-[18px] text-muted">⌄</span>
    </label>
  )
}

function VehicleSearch({ makes, makeId, modelId, onApply }: { makes: VehicleMake[]; makeId: string; modelId: string; onApply: (makeId: string, modelId: string) => void }) {
  const { t } = useT()
  const [make, setMake] = useState(makeId)
  const [model, setModel] = useState(modelId)
  useEffect(() => {
    setMake(makeId)
    setModel(modelId)
  }, [makeId, modelId])
  const models = makes.find((m) => String(m.id) === make)?.models ?? []

  const submit = (e: FormEvent) => {
    e.preventDefault()
    onApply(make, model)
    document.getElementById('catalogue')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <form onSubmit={submit} aria-label={t('cat.vehicleForm')} className="rounded-[8px] bg-white p-4 shadow-[0_5px_20px_rgba(20,31,43,0.08)] lg:h-[118px] lg:px-6 lg:py-0 lg:pt-4">
      <div className="flex flex-col gap-1 md:flex-row md:items-baseline">
        <h2 className="text-[17px] font-semibold md:w-[298px]">{t('cat.findParts')}</h2>
        <p className="text-[12px] text-muted">{t('cat.findPartsHint')}</p>
      </div>
      <div className="mt-[14px] grid gap-4 sm:grid-cols-2 lg:grid-cols-[274fr_628fr_314px]">
        <SelectBox label={t('cat.make')} value={make} options={['', ...makes.map((m) => String(m.id))]} format={(v) => (v ? (makes.find((m) => String(m.id) === v)?.name ?? v) : t('cat.allMakes'))} onChange={(v) => { setMake(v); setModel('') }} />
        <SelectBox label={t('cat.model')} value={model} options={['', ...models.map((m) => String(m.id))]} format={(v) => (v ? (models.find((m) => String(m.id) === v)?.label ?? v) : t('cat.allModels'))} onChange={setModel} />
        <button type="submit" className={button('primary', 'mt-px h-11 text-[13px] sm:col-span-2 lg:col-span-1')}>
          {t('cat.findMyParts')}&nbsp; →
        </button>
      </div>
    </form>
  )
}

function Hero({ vehicle }: { vehicle: ReactNode }) {
  const { t } = useT()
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
          <p className="text-[11px] font-bold tracking-[1.6px] text-accent-light">{t('cat.eyebrow')}</p>
          <h1 className="mt-[14px] text-[34px] leading-[40px] font-bold text-white sm:text-[44px] sm:leading-[48px]">
            {t('cat.heroLine1')}
            <br />
            {t('cat.heroLine2')}
          </h1>
          <p className="mt-5 ml-0.5 text-[14px] text-[#d2d9e1]">
            {t('cat.heroSub')}
          </p>
        </div>
        <p className="absolute top-[230px] right-16 hidden h-7 w-[230px] rounded-[4px] bg-[#2b3540] px-[14px] py-[7px] text-[11px] font-medium text-white xl:block">
          ✓&nbsp; {t('cat.badge')}
        </p>
        <div className="relative">
          {vehicle}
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

const toggle = (current: string | null, value: string) => (current === value ? null : value)
const PAGE_SIZE = 12

export default function Catalogue() {
  const { t } = useT()
  const [params, setParams] = useSearchParams()
  const category = params.get('categorie')
  const brand = params.get('marque')
  const makeId = params.get('constructeur') ?? ''
  const modelId = params.get('modele') ?? ''
  const q = (params.get('q') ?? '').trim()
  const oem = params.get('oem') ?? ''
  const onSale = params.has('offres')
  const inStock = params.has('stock')
  const sort = params.get('tri') ?? 'newest'
  const page = Math.max(1, Number(params.get('page') ?? 1))
  const minPrice = params.get('prix_min')
  const maxPrice = params.get('prix_max')

  const [categories, setCategories] = useState<Named[]>([])
  const [brands, setBrands] = useState<Named[]>([])
  const [makes, setMakes] = useState<VehicleMake[]>([])
  const [priceCeiling, setPriceCeiling] = useState(200000)
  const [price, setPrice] = useState<[number, number]>([0, 200000])
  const [oemDraft, setOemDraft] = useState(oem)
  const [filtersOpen, setFiltersOpen] = useState(false)

  const [products, setProducts] = useState<Product[]>([])
  const [meta, setMeta] = useState({ total: 0, last_page: 1 })
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')

  const patch = (changes: Record<string, string | null>, keepPage = false) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(changes)) (v === null || v === '' ? next.delete(k) : next.set(k, v))
    if (!keepPage) next.delete('page')
    setParams(next, { replace: true, preventScrollReset: true })
  }

  // Données de référence (une seule fois)
  useEffect(() => {
    api<{ data: Named[] }>('/categories').then((r) => setCategories(r.data)).catch(() => {})
    api<{ data: Named[] }>('/brands').then((r) => setBrands(r.data)).catch(() => {})
    api<{ data: VehicleMake[] }>('/vehicles').then((r) => setMakes(r.data)).catch(() => {})
    api<{ data: ApiProduct[] }>('/products', { query: { sort: 'price_desc', per_page: 1 } })
      .then((r) => {
        const top = Math.ceil((r.data[0]?.price ?? 200000) / 1000) * 1000
        setPriceCeiling(top)
        setPrice([0, top])
      })
      .catch(() => {})
  }, [])

  // Le curseur de prix n'interroge l'API qu'une fois relâché (temporisation)
  const priceTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const changePrice = (next: [number, number]) => {
    setPrice(next)
    clearTimeout(priceTimer.current)
    priceTimer.current = setTimeout(() => patch({ prix_min: next[0] > 0 ? String(next[0]) : null, prix_max: next[1] < priceCeiling ? String(next[1]) : null }), 400)
  }
  useEffect(() => {
    setPrice([minPrice ? Number(minPrice) : 0, maxPrice ? Number(maxPrice) : priceCeiling])
  }, [minPrice, maxPrice, priceCeiling])
  useEffect(() => setOemDraft(oem), [oem])

  // Chargement des produits : la requête précédente est annulée si les filtres changent
  const queryKey = params.toString()
  useEffect(() => {
    const controller = new AbortController()
    setState('loading')
    const sorts: Record<string, string> = { newest: 'newest', 'prix-asc': 'price_asc', 'prix-desc': 'price_desc', nom: 'name', ventes: 'best_sellers', note: 'rating' }
    api<Paginated<ApiProduct> & { meta: { total: number; last_page: number } }>('/products', {
      signal: controller.signal,
      query: {
        q, category, brand, oem, page, per_page: PAGE_SIZE, sort: sorts[sort] ?? 'newest',
        make_id: modelId ? undefined : makeId, model_id: modelId,
        min_price: minPrice, max_price: maxPrice, on_sale: onSale ? 1 : undefined, in_stock: inStock ? 1 : undefined,
      },
    })
      .then((r) => {
        setProducts(r.data.map(toProduct))
        setMeta(r.meta)
        setState('ready')
      })
      .catch((e) => e?.name !== 'AbortError' && setState('error'))
    return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryKey])

  const vehicleSelected = !!(makeId || modelId)
  const vehicleLabel = useMemo(() => {
    const make = makes.find((m) => String(m.id) === makeId)
    const model = make?.models.find((m) => String(m.id) === modelId)
    return model ? `${make!.name} ${model.label}` : (make?.name ?? '')
  }, [makes, makeId, modelId])
  const percent = (value: number) => (value / priceCeiling) * 100
  const reset = () => setParams({}, { replace: true })
  const goToPage = (n: number) => {
    patch({ page: n > 1 ? String(n) : null }, true)
    document.getElementById('catalogue')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <>
      <Hero vehicle={<VehicleSearch makes={makes} makeId={makeId} modelId={modelId} onApply={(m, mo) => patch({ constructeur: m, modele: mo })} />} />

      <section id="catalogue" className={`${container} pt-6 pb-[35px] lg:pt-1`}>
        <Breadcrumb items={[{ label: t('cat.home'), to: '/' }, { label: t('cat.autoParts'), to: '/' }, ...(vehicleLabel ? [{ label: vehicleLabel }] : [])]} />
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="mt-[14px]">
            <h2 className="text-[31px] leading-[38px] font-bold">{t('cat.title')}</h2>
            <p className="mt-[6px] text-[13px] text-muted">{vehicleLabel ? t('cat.countFor', { n: formatNumber(meta.total), vehicle: vehicleLabel }) : t('cat.count', { n: formatNumber(meta.total) })}</p>
          </div>
          {vehicleLabel && (
            <p className="flex h-[38px] items-center rounded-[5px] bg-success-bg px-[14px] text-[12px] font-medium text-success lg:mt-[14px]">✓&nbsp; {vehicleLabel}</p>
          )}
        </div>

        <div className="mt-5 flex gap-[10px] overflow-x-auto" role="group" aria-label={t('cat.categories')}>
          {[{ id: 0, name: t('header.allParts'), slug: '' }, ...categories].map((c) => {
            const active = c.slug === '' ? !category : category === c.slug
            return (
              <button key={c.id} type="button" aria-pressed={active} onClick={() => patch({ categorie: c.slug || null })} className={`h-[38px] shrink-0 rounded-[5px] border px-[15px] text-left text-[12px] ${active ? 'border-ink bg-ink font-semibold text-white' : 'border-line bg-white font-medium text-muted hover:border-ink'}`}>
                {c.name}
              </button>
            )
          })}
        </div>

        <div className="mt-[25px] grid items-start gap-6 md:grid-cols-[240px_minmax(0,1fr)] xl:gap-9">
          <button type="button" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(!filtersOpen)} className={button('secondary', 'h-11 text-[13px] md:hidden')}>
            {filtersOpen ? t('cat.hideFilters') : t('cat.showFilters')}
          </button>
          <aside aria-label={t('cat.filters')} className={`${filtersOpen ? '' : 'hidden'} rounded-[6px] border border-line bg-white px-[19px] pt-[21px] pb-6 md:block`}>
            <h3 className="text-[15px] font-semibold">{t('cat.refine')}</h3>
            <button type="button" onClick={reset} className="mt-3 block text-[11px] font-medium text-accent">
              {t('cat.reset')}
            </button>

            <div className="[&>fieldset:first-child]:mt-[18px]">
              <FilterGroup title={t('cat.category')} className="mt-5 flex flex-col gap-[17px]">
                {categories.map((c) => (
                  <Checkbox key={c.id} boxClass="size-[15px]" className="items-center text-[13px] leading-[15px] text-muted" checked={category === c.slug} onChange={() => patch({ categorie: toggle(category, c.slug) })}>
                    {c.name}
                  </Checkbox>
                ))}
              </FilterGroup>

              <FilterGroup title={t('cat.brand')} className="mt-5 flex flex-col gap-[17px]">
                {brands.map((b) => (
                  <Checkbox key={b.id} boxClass="size-[15px]" className="items-center text-[13px] leading-[15px] text-muted" checked={brand === b.slug} onChange={() => patch({ marque: toggle(brand, b.slug) })}>
                    {b.name}
                  </Checkbox>
                ))}
              </FilterGroup>

              <FilterGroup title={t('cat.oem')}>
                <form
                  className="mt-4"
                  onSubmit={(e) => {
                    e.preventDefault()
                    patch({ oem: oemDraft.trim() || null })
                  }}
                >
                  <input value={oemDraft} onChange={(e) => setOemDraft(e.target.value)} placeholder={t('cat.oemPlaceholder')} aria-label={t('cat.oem')} className={`${inputClass} h-10 text-[13px]`} />
                </form>
              </FilterGroup>

              <FilterGroup title={t('cat.price')}>
                <div className="relative mt-[21px] h-3">
                  <div className="absolute top-[5px] right-[3px] left-[3px] h-[3px] rounded-[2px] bg-line" />
                  <div className="absolute top-[5px] h-[3px] bg-accent" style={{ left: `${percent(price[0])}%`, right: `${100 - percent(price[1])}%` }} />
                  {([0, 1] as const).map((i) => (
                    <input
                      key={i}
                      type="range"
                      min={0}
                      max={priceCeiling}
                      step={500}
                      value={price[i]}
                      aria-label={i === 0 ? t('cat.priceMin') : t('cat.priceMax')}
                      aria-valuetext={formatPrice(price[i])}
                      onChange={(e) => {
                        const v = Number(e.target.value)
                        changePrice(i === 0 ? [Math.min(v, price[1]), price[1]] : [price[0], Math.max(v, price[0])])
                      }}
                      className="price-range"
                    />
                  ))}
                </div>
                <div className="mt-4 flex justify-between text-[12px] text-muted">
                  <span>{formatPrice(price[0])}</span>
                  <span>{formatPrice(price[1])}</span>
                </div>
              </FilterGroup>

              <FilterGroup title={t('cat.availability')} className="mt-[22px] flex flex-col gap-[17px]">
                <Checkbox boxClass="size-[15px]" className="items-center text-[13px] leading-[15px] text-muted" checked={inStock} onChange={() => patch({ stock: inStock ? null : '1' })}>
                  {t('cat.inStockOnly')}
                </Checkbox>
                <Checkbox boxClass="size-[15px]" className="items-center text-[13px] leading-[15px] text-muted" checked={onSale} onChange={() => patch({ offres: onSale ? null : '1' })}>
                  {t('cat.onSaleOnly')}
                </Checkbox>
              </FilterGroup>
            </div>
          </aside>

          <div className="min-w-0 md:-mt-1">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p aria-live="polite" className="text-[12px] text-muted">
                {t(meta.total > 1 ? 'common.products' : 'common.product', { n: formatNumber(meta.total) })}
              </p>
              <label className="relative flex h-[35px] w-[229px] items-center rounded-[4px] border border-line bg-white pl-[13px] text-[12px]">
                <span className="whitespace-pre">{t('cat.sortBy')} </span>
                <select value={sort} onChange={(e) => patch({ tri: e.target.value === 'newest' ? null : e.target.value })} className="h-full flex-1 appearance-none bg-transparent pr-6">
                  <option value="newest">{t('cat.sortNewest')}</option>
                  <option value="prix-asc">{t('cat.sortPriceAsc')}</option>
                  <option value="prix-desc">{t('cat.sortPriceDesc')}</option>
                  <option value="nom">{t('cat.sortName')}</option>
                  <option value="ventes">{t('cat.sortBest')}</option>
                  <option value="note">{t('cat.sortRating')}</option>
                </select>
                <span aria-hidden className="pointer-events-none absolute right-3 -mt-1">⌄</span>
              </label>
            </div>

            {state === 'error' ? (
              <div role="alert" className="mt-[18px] rounded-[6px] border border-line bg-white p-10 text-center">
                <p className="font-semibold">{t('common.error')}</p>
                <button type="button" onClick={() => setParams(new URLSearchParams(params))} className={button('primary', 'mt-4 h-11 px-5 text-[13px]')}>{t('common.retry')}</button>
              </div>
            ) : state === 'loading' && !products.length ? (
              <SearchLoader />
            ) : products.length ? (
              <div className="relative">
              {state === 'loading' && (
                <div className="pointer-events-none absolute inset-x-0 top-16 z-20 flex justify-center"><div className="rounded-full bg-white p-2 shadow-lg"><BrakeDisc size={56} /></div></div>
              )}
              <div aria-busy={state === 'loading'} className={`mt-[18px] grid grid-cols-1 gap-x-4 gap-y-[18px] sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 ${state === 'loading' ? 'opacity-50 transition-opacity' : ''}`}>

                {products.map((p) => (
                  <ProductCard key={p.id} product={p} compatible={vehicleSelected ? true : null} />
                ))}
              </div>
              </div>
            ) : (
              <div className="mt-[18px] rounded-[6px] border border-line bg-white p-10 text-center">
                <p className="font-semibold">{t('cat.noResults')}</p>
                <button type="button" onClick={reset} className={button('primary', 'mt-4 h-11 px-5 text-[13px]')}>{t('cat.resetFilters')}</button>
              </div>
            )}

            {meta.last_page > 1 && (
              <nav aria-label="Pagination" className="mt-[43px] flex items-center justify-center gap-3 text-[12px]">
                <button type="button" disabled={page <= 1} onClick={() => goToPage(page - 1)} className={button('secondary', 'h-[34px] px-3')}>{t('common.prev')}</button>
                <span aria-current="page" className="text-muted">{t('common.page', { n: page, last: meta.last_page })}</span>
                <button type="button" disabled={page >= meta.last_page} onClick={() => goToPage(page + 1)} className={button('secondary', 'h-[34px] px-3')}>{t('common.next')}</button>
              </nav>
            )}
          </div>
        </div>
      </section>

      <Reassurance />
    </>
  )
}
