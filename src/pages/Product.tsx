import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Photo, zoomImg } from '../components/Asset'
import { Breadcrumb, Stepper, button, container } from '../components/ui'
import { useCart } from '../context/CartContext'
import { useT } from '../i18n'
import { api, ApiError } from '../lib/api'
import { discount, formatPrice } from '../lib/format'
import { toProduct, type ApiProduct, type Product as ProductType, type VehicleMake } from '../lib/types'
import NotFound from './NotFound'

type Tab = 'description' | 'specs' | 'vehicles'

function Gallery({ product, images }: { product: ProductType; images: string[] }) {
  const [index, setIndex] = useState(0)
  const [zoom, setZoom] = useState(false)
  const { t } = useT()

  return (
    <div className="min-w-0">
      <div
        className="group/zoom relative flex aspect-[636/497] items-center justify-center overflow-hidden rounded-[7px] border border-line bg-white"
        onMouseMove={(e) => {
          // l'agrandissement suit le curseur
          const r = e.currentTarget.getBoundingClientRect()
          e.currentTarget.style.setProperty('--zx', `${((e.clientX - r.left) / r.width) * 100}%`)
          e.currentTarget.style.setProperty('--zy', `${((e.clientY - r.top) / r.height) * 100}%`)
        }}
      >
        {product.bestSeller && (
          <span className="absolute top-[19px] left-[19px] z-10 rounded-[3px] bg-soft px-3 py-2 text-[10px] font-bold">{t('card.bestSeller')}</span>
        )}
        <Photo
          src={images[index]}
          alt={product.name}
          className={`h-[72%] w-[84.3%] origin-[var(--zx,50%)_var(--zy,50%)] object-contain transition-transform duration-300 ease-out motion-reduce:transition-none ${zoom ? 'scale-150' : 'group-hover/zoom:scale-[1.12] motion-reduce:group-hover/zoom:scale-100'}`}
        />
        <button
          type="button"
          onClick={() => setZoom(!zoom)}
          aria-pressed={zoom}
          aria-label={t('prod.zoom')}
          className="absolute right-[24px] bottom-[16px] text-[23px] text-muted"
        >
          ⌕
        </button>
      </div>
      <div className="mt-[18px] flex flex-wrap items-center gap-[14px]">
        {images.length > 1 &&
          images.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={t('prod.view', { n: i + 1 })}
              aria-pressed={i === index}
              className={`group/zoom flex h-[67px] w-[78px] shrink-0 items-center justify-center overflow-hidden rounded-[5px] bg-white ${i === index ? 'border-2 border-accent' : 'border border-line'}`}
            >
              <Photo src={src} alt="" className={`h-[55px] w-[66px] object-contain ${zoomImg}`} />
            </button>
          ))}
        <p className="ml-auto text-[11px] text-muted lg:mr-[75px]">{t('prod.notContractual')}</p>
      </div>
    </div>
  )
}

function Specs({ rows }: { rows: { label: string; value: string }[] }) {
  return (
    <dl className="max-w-[600px] text-[13px]">
      {rows.map(({ label, value }) => (
        <div key={label} className="grid min-h-[37px] grid-cols-[216px_1fr] items-center border-b border-line py-1">
          <dt className="text-muted">{label}</dt>
          <dd className="font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function Vehicles({ rows }: { rows: NonNullable<ApiProduct['compatible_vehicles']> }) {
  const { t } = useT()
  const [expanded, setExpanded] = useState(false)
  const shown = expanded ? rows : rows.slice(0, 5)
  return (
    <section className="rounded-[6px] bg-soft px-[22px] pt-[21px] pb-4 lg:min-h-[303px]">
      <h2 className="text-[18px] font-semibold">{t('prod.vehicles')}</h2>
      <p className="mt-[10px] text-[12px] text-muted">{t('prod.vehiclesHint')}</p>
      {rows.length ? (
        <ul className="mt-[17px]">
          {shown.map((v) => (
            <li key={v.id} className="flex min-h-[55px] items-center border-b border-line text-[13px] font-medium">
              {v.label}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-[13px] text-muted">{t('prod.noVehicles')}</p>
      )}
      {rows.length > 5 && !expanded && (
        <button type="button" onClick={() => setExpanded(true)} className="mt-[23px] text-[12px] font-semibold text-accent">
          {t('prod.seeAllVehicles')}&nbsp; →
        </button>
      )}
    </section>
  )
}

/** « Cette pièce est-elle compatible avec mon véhicule ? » — réponse fournie par l'API. */
function CompatibilityCheck({ slug, vehicles }: { slug: string; vehicles: NonNullable<ApiProduct['compatible_vehicles']> }) {
  const { t } = useT()
  const [makes, setMakes] = useState<VehicleMake[]>([])
  const [make, setMake] = useState('')
  const [model, setModel] = useState('')
  const [result, setResult] = useState<{ compatible: boolean; vehicle: string } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api<{ data: VehicleMake[] }>('/vehicles').then((r) => setMakes(r.data)).catch(() => {})
  }, [])
  const models = makes.find((m) => String(m.id) === make)?.models ?? []
  const select = 'h-10 min-w-0 flex-1 rounded-[4px] border border-line bg-white px-2 text-[13px]'

  const check = async (modelId: string) => {
    setModel(modelId)
    setResult(null)
    if (!modelId) return
    setBusy(true)
    try {
      setResult(await api(`/products/${encodeURIComponent(slug)}/compatibility`, { query: { model_id: modelId } }))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mt-[21px] rounded-[5px] border border-line bg-white px-4 py-[14px]" aria-live="polite">
      <p className="text-[14px] font-semibold">{t('prod.checkFit')}</p>
      <div className="mt-3 flex gap-3">
        <select aria-label={t('cat.make')} value={make} onChange={(e) => { setMake(e.target.value); void check('') }} className={select}>
          <option value="">{t('cat.make')}</option>
          {makes.map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </select>
        <select aria-label={t('cat.model')} value={model} disabled={!make} onChange={(e) => void check(e.target.value)} className={select}>
          <option value="">{t('cat.model')}</option>
          {models.map((m) => (
            <option key={m.id} value={m.id}>{m.label}</option>
          ))}
        </select>
      </div>
      {busy && <p className="mt-3 text-[12px] text-muted">{t('common.loading')}</p>}
      {result && (
        <p className={`mt-3 rounded-[4px] px-3 py-2 text-[13px] font-medium ${result.compatible ? 'bg-success-bg text-success' : 'bg-warn-bg text-warn'}`}>
          {result.compatible ? `✓ ${t('prod.fits', { vehicle: result.vehicle })}` : t('prod.doesNotFit', { vehicle: result.vehicle })}
        </p>
      )}
      {!result && !busy && vehicles.length > 0 && <p className="mt-3 text-[12px] text-muted">{t('prod.fitsCount', { n: vehicles.length })}</p>}
    </div>
  )
}

function ProductView({ api: data }: { api: ApiProduct }) {
  const { t } = useT()
  const { add, error, clearError } = useCart()
  const product = toProduct(data)
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)
  const [tab, setTab] = useState<Tab>('description')

  const title = product.fullName ?? product.name
  const specs = data.specifications.length ? data.specifications : [
    { label: t('prod.brand'), value: product.brand },
    { label: t('prod.reference'), value: product.reference },
    { label: t('prod.category'), value: product.category },
  ]
  const vehicles = data.compatible_vehicles ?? []
  const tabs: { key: Tab; label: string }[] = [
    { key: 'description', label: t('prod.description') },
    { key: 'specs', label: t('prod.specs') },
    { key: 'vehicles', label: t('prod.vehicles') },
  ]
  const soldOut = product.stock < 1

  return (
    <>
      <div className={`${container} pt-[24px] pb-[21px]`}>
        <Breadcrumb
          items={[
            { label: t('cat.home'), to: '/' },
            ...(data.category ? [{ label: data.category.name, to: `/?categorie=${encodeURIComponent(data.category.slug)}` }] : []),
            { label: `${product.brand} ${product.reference}` },
          ]}
        />
        <Link to="/" className="mt-[18px] block w-fit text-[12px] font-medium">
          ←&nbsp; {t('prod.backToCatalogue')}
        </Link>

        <div className="mt-[26px] grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,636fr)_minmax(0,628fr)] xl:gap-12">
          <Gallery product={product} images={data.images.length ? data.images : [product.image]} />

          <div>
            <p className="text-[13px] font-bold tracking-[1.8px] text-muted uppercase">{product.brand}</p>
            <h1 className="mt-[13px] max-w-[420px] text-[30px] leading-[36px] font-bold sm:text-[36px] sm:leading-[43px]">{product.name}</h1>
            {data.headline && <p className="mt-2 text-[14px] text-muted">{data.headline}</p>}
            <p className="mt-[17px] text-[12px] text-muted">
              {t('prod.reference')} : {product.reference}
              {data.oem_number && <>&nbsp;&nbsp; · &nbsp;&nbsp;OEM : {data.oem_number}</>}
              {data.ean && <>&nbsp;&nbsp; · &nbsp;&nbsp;EAN : {data.ean}</>}
            </p>
            <div className="mt-[17px] flex h-[18px] items-center text-[12px] text-muted">
              <Link to={`/produit/${product.id}/avis`} className="flex items-center hover:text-ink">
                {data.reviews_count > 0 ? (
                  <>
                    <span aria-hidden className="mr-3 text-[15px] text-accent">{'★'.repeat(Math.round(data.rating ?? 0))}{'☆'.repeat(5 - Math.round(data.rating ?? 0))}</span>
                    {data.rating} / 5 &nbsp;·&nbsp; {t('prod.reviewsCount', { n: data.reviews_count })}
                  </>
                ) : (
                  t('prod.noReviews')
                )}
              </Link>
            </div>
            <hr className="mt-[19px] border-line" />

            <CompatibilityCheck slug={product.id} vehicles={vehicles} />

            <div className="mt-[28px] flex flex-wrap items-center gap-x-6 gap-y-2">
              <p className="text-[38px] font-bold whitespace-nowrap">{formatPrice(product.price)}</p>
              {product.oldPrice && (
                <>
                  <p className="text-[16px] text-muted line-through">{formatPrice(product.oldPrice)}</p>
                  <p className="rounded-[4px] bg-accent-bg px-2 py-[7px] text-[11px] font-bold text-accent">−{discount(product.price, product.oldPrice)} %</p>
                </>
              )}
            </div>
            <p className="mt-[7px] text-[12px] text-muted">{t('prod.vatIncluded')}</p>
            <p className={`mt-[19px] text-[13px] font-medium ${soldOut ? 'text-danger' : data.is_low_stock ? 'text-warn' : 'text-success'}`}>
              ●&nbsp; {soldOut ? t('card.soldOut') : t('prod.inStock', { n: product.stock })}
            </p>

            <div className="mt-[21px] flex gap-4">
              <Stepper value={quantity} max={Math.max(product.stock, 1)} onChange={setQuantity} label={t('prod.quantity')} className="h-12 w-[125px] shrink-0 text-[14px]" />
              <button
                type="button"
                disabled={soldOut}
                onClick={async () => {
                  clearError()
                  await add(product, quantity)
                  setAdded(true)
                }}
                className={button('primary', 'h-12 flex-1 text-[14px]')}
              >
                {t('prod.addToCart')}&nbsp; →
              </button>
            </div>
            <p role="status" className="mt-3 min-h-[18px] text-[12px]">
              {error ? (
                <span className="text-danger">{error}</span>
              ) : (
                added && (
                  <span className="text-success">
                    {t('card.added')}.{' '}
                    <Link to="/panier" className="font-semibold underline">
                      {t('prod.viewCart')}
                    </Link>
                  </span>
                )
              )}
            </p>
            {soldOut && (
              <Link to={`/demande-piece?ref=${encodeURIComponent(product.reference)}`} className="mt-3 block text-[13px] font-semibold text-accent">
                {t('prod.requestUnavailable')} →
              </Link>
            )}
            <p className="mt-[21px] text-[13px] font-medium">{t('prod.shippingLine')}</p>
            <p className="mt-[13px] text-[12px] text-muted">
              {t('footer.securePay')} <span className="mx-3">•</span> {t('reassure.returns')}
            </p>
          </div>
        </div>
      </div>

      <section className="bg-white">
        <div className={`${container} pb-[45px]`}>
          <div className="flex h-16 gap-8 overflow-x-auto border-b border-line text-[15px] whitespace-nowrap xl:gap-20">
            {tabs.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                aria-pressed={key === tab}
                onClick={() => setTab(key)}
                className={`border-b-[3px] pt-[3px] ${key === tab ? 'border-accent font-semibold text-accent' : 'border-transparent font-medium text-muted'}`}
              >
                {label}
              </button>
            ))}
            <Link to={`/produit/${product.id}/avis`} className="flex items-center pt-[3px] font-medium text-muted hover:text-accent">
              {t('prod.reviews')} ({data.reviews_count})
            </Link>
          </div>

          <div className="grid items-start gap-8 pt-[30px] lg:min-h-[333px] lg:grid-cols-[637fr_627fr] xl:gap-12">
            {tab !== 'vehicles' && (
              <div>
                {tab === 'description' && (
                  <>
                    <h2 className="text-[23px] font-bold">{title}</h2>
                    <p className="mt-[15px] mb-[26px] max-w-[520px] text-[14px] leading-[25px] whitespace-pre-line text-muted">{data.description ?? t('prod.noDescription')}</p>
                  </>
                )}
                <Specs rows={specs} />
              </div>
            )}
            {tab !== 'specs' && <Vehicles rows={vehicles} />}
          </div>
        </div>
      </section>
    </>
  )
}

export default function Product() {
  const { id } = useParams()
  const { t } = useT()
  const [data, setData] = useState<ApiProduct | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading')

  useEffect(() => {
    setState('loading')
    api<{ data: ApiProduct }>(`/products/${encodeURIComponent(id ?? '')}`)
      .then((r) => {
        setData(r.data)
        setState('ready')
      })
      .catch((e) => setState(e instanceof ApiError && e.status === 404 ? 'missing' : 'error'))
  }, [id])

  if (state === 'missing') return <NotFound />
  if (state === 'error') return <p role="alert" className="p-10 text-center">{t('common.error')}</p>
  if (!data || state === 'loading') return <p className="p-10 text-center text-[13px] text-muted">{t('common.loading')}</p>
  return <ProductView key={data.slug} api={data} />
}
