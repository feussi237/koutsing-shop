import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Photo } from '../components/Asset'
import { Breadcrumb, Stepper, button, container } from '../components/ui'
import { useCart } from '../context/CartContext'
import { findProduct, type Product as ProductType } from '../data/catalog'
import { RATING } from '../data/reviews'
import { discount, formatPrice } from '../lib/format'
import NotFound from './NotFound'

/** Contenu détaillé fourni par la maquette (disques Bosch uniquement). */
const DETAILS = {
  id: 'disques-bosch',
  ean: '4047024139557',
  headline: 'Un freinage précis, à chaque trajet.',
  description:
    'Les disques de frein Bosch assurent un freinage régulier et une excellente résistance à la chaleur. Leur finition anticorrosion prolonge leur durée de vie. Vendus par paire, pour le remplacement des deux disques du train avant.',
  specs: [
    ['Position', 'Essieu avant'],
    ['Diamètre / épaisseur', '283 mm / 26 mm'],
    ['Type de disque', 'Ventilé'],
    ['Référence OEM', 'PSA 4249.19 · 4249.18'],
  ],
  vehicles: [
    ['Peugeot 308 II', '1.6 BlueHDi 120', '2014 – 2020'],
    ['Peugeot 308 II SW', '1.6 BlueHDi 120', '2014 – 2020'],
    ['Citroën C4 II', '1.6 BlueHDi 120', '2015 – 2018'],
  ],
  gallery: ['/assets/disques-vue-1.png', '/assets/disques-vue-2.png', '/assets/disques-vue-3.png'],
}

const TABS = ['Description', 'Caractéristiques', 'Véhicules compatibles'] as const
type Tab = (typeof TABS)[number]

function Gallery({ product, images }: { product: ProductType; images: string[] }) {
  const [index, setIndex] = useState(0)
  const [zoom, setZoom] = useState(false)

  return (
    <div className="min-w-0">
      <div className="relative flex aspect-[636/497] items-center justify-center overflow-hidden rounded-[7px] border border-line bg-white">
        {product.bestSeller && (
          <span className="absolute top-[19px] left-[19px] z-10 w-[147px] rounded-[3px] bg-soft px-3 py-2 text-[10px] font-bold">
            MEILLEURE VENTE
          </span>
        )}
        <Photo
          src={images[index]}
          alt={product.name}
          className={`h-[72%] w-[84.3%] object-contain transition-transform ${zoom ? 'scale-150' : ''}`}
        />
        <button
          type="button"
          onClick={() => setZoom(!zoom)}
          aria-pressed={zoom}
          aria-label="Agrandir la photo"
          className="absolute right-[24px] bottom-[16px] text-[23px] text-muted"
        >
          ⌕
        </button>
      </div>
      <div className="mt-[18px] flex flex-wrap items-center gap-[14px]">
        {images.length > 1 &&
          images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Vue ${i + 1}`}
              aria-pressed={i === index}
              className={`flex h-[67px] w-[78px] shrink-0 items-center justify-center rounded-[5px] bg-white ${i === index ? 'border-2 border-accent' : 'border border-line'}`}
            >
              <Photo src={src} alt="" className="h-[55px] w-[66px] object-contain" />
            </button>
          ))}
        <p className="ml-auto text-[11px] text-muted lg:mr-[75px]">Photos non contractuelles</p>
      </div>
    </div>
  )
}

function Specs({ rows }: { rows: string[][] }) {
  return (
    <dl className="max-w-[600px] text-[13px]">
      {rows.map(([label, value]) => (
        <div key={label} className="grid h-[37px] grid-cols-[216px_1fr] items-center border-b border-line">
          <dt className="text-muted">{label}</dt>
          <dd className="font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function Vehicles({ rows }: { rows: string[][] }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <section className="rounded-[6px] bg-soft px-[22px] pt-[21px] pb-4 lg:min-h-[303px]">
      <h2 className="text-[18px] font-semibold">Véhicules compatibles</h2>
      <p className="mt-[10px] text-[12px] text-muted">Vérifiez toujours la motorisation de votre véhicule.</p>
      <ul className="mt-[17px]">
        {rows.map(([model, engine, years]) => (
          <li key={model} className="grid h-[55px] grid-cols-[1fr_1fr_auto] items-center gap-2 border-b border-line text-[12px] text-muted sm:grid-cols-[200px_1fr_130px]">
            <span className="text-[13px] font-medium text-ink">{model}</span>
            <span>{engine}</span>
            <span>{years}</span>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => setExpanded(true)} className="mt-[23px] text-[12px] font-semibold text-accent">
        Voir tous les véhicules compatibles&nbsp; →
      </button>
      {expanded && (
        <p role="status" className="mt-2 text-[12px] text-muted">
          Aucun autre véhicule dans les données de démonstration.
        </p>
      )}
    </section>
  )
}

function ProductView({ product }: { product: ProductType }) {
  const { add } = useCart()
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)
  const [tab, setTab] = useState<Tab>('Description')

  const detailed = product.id === DETAILS.id
  const title = product.fullName ?? product.name
  const specs = detailed
    ? DETAILS.specs
    : [
        ['Marque', product.brand],
        ['Référence', product.reference],
        ['Catégorie', product.category],
      ]

  return (
    <>
      <div className={`${container} pt-[24px] pb-[21px]`}>
        <Breadcrumb
          items={[
            { label: 'Accueil', to: '/' },
            { label: product.category, to: `/?categorie=${encodeURIComponent(product.category)}` },
            ...(detailed ? [{ label: 'Disques de frein' }] : []),
            { label: `${product.brand} ${product.reference}` },
          ]}
        />
        <Link to="/" className="mt-[18px] block w-fit text-[12px] font-medium">
          ←&nbsp; Retour au catalogue
        </Link>

        <div className="mt-[26px] grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,636fr)_minmax(0,628fr)] xl:gap-12">
          <Gallery product={product} images={detailed ? DETAILS.gallery : [product.image]} />

          <div>
            <p className="text-[13px] font-bold tracking-[1.8px] text-muted uppercase">{product.brand}</p>
            <h1 className="mt-[13px] max-w-[330px] text-[30px] leading-[36px] font-bold sm:text-[36px] sm:leading-[43px]">{title}</h1>
            <p className="mt-[17px] text-[12px] text-muted">
              Référence : {product.reference}
              {detailed && <>&nbsp;&nbsp; · &nbsp;&nbsp;EAN : {DETAILS.ean}</>}
            </p>
            <div className="mt-[17px] flex h-[18px] items-center border-line text-[12px] text-muted">
              {detailed ? (
                <Link to={`/produit/${product.id}/avis`} className="flex items-center hover:text-ink">
                  <span aria-hidden className="w-[101px] text-[15px] text-accent">★★★★★</span>
                  {RATING.average} / 5 &nbsp;·&nbsp; {RATING.total} avis clients
                </Link>
              ) : (
                'Aucun avis pour le moment'
              )}
            </div>
            <hr className="mt-[19px] border-line" />

            <div className="mt-[21px] rounded-[5px] bg-success-bg px-4 py-[11px] text-success">
              <p className="text-[14px] font-semibold">✓&nbsp; Cette pièce est compatible avec votre véhicule</p>
              <p className="mt-2 pl-[21px] text-[12px]">Peugeot 308 II · 1.6 BlueHDi 120 · 2017</p>
            </div>

            <div className="mt-[28px] flex flex-wrap items-center gap-x-6 gap-y-2">
              <p className="text-[38px] font-bold whitespace-nowrap">{formatPrice(product.price)}</p>
              {product.oldPrice && (
                <>
                  <p className="text-[16px] text-muted line-through">{formatPrice(product.oldPrice)}</p>
                  <p className="w-[59px] rounded-[4px] bg-accent-bg px-2 py-[7px] text-[11px] font-bold text-accent">
                    −{discount(product.price, product.oldPrice)} %
                  </p>
                </>
              )}
            </div>
            <p className="mt-[7px] text-[12px] text-muted">TTC{detailed && ' · Le jeu de 2 disques'}</p>
            <p className="mt-[19px] text-[13px] font-medium text-success">
              ●&nbsp; En stock : {product.stock} {detailed ? 'jeux' : 'unités'} disponibles
            </p>

            <div className="mt-[21px] flex gap-4">
              <Stepper value={quantity} max={product.stock} onChange={setQuantity} label="Quantité" className="h-12 w-[125px] shrink-0 text-[14px]" />
              <button
                type="button"
                onClick={() => {
                  add(product.id, quantity)
                  setAdded(true)
                }}
                className={button('primary', 'h-12 flex-1 text-[14px]')}
              >
                Ajouter au panier&nbsp; →
              </button>
            </div>
            <p role="status" className="relative h-0 text-[12px] text-success">
              {added && (
                <span className="absolute top-1 right-0">
                  Ajouté.{' '}
                  <Link to="/panier" className="font-semibold underline">
                    Voir le panier
                  </Link>
                </span>
              )}
            </p>
            <p className="mt-[21px] text-[13px] font-medium">Livraison offerte · Expédition sous 24 h</p>
            <p className="mt-[13px] text-[12px] text-muted">
              Paiement sécurisé <span className="mx-3">•</span> Retours sous 30 jours
            </p>
          </div>
        </div>
      </div>

      <section className="bg-white">
        <div className={`${container} pb-[45px]`}>
          <div className="flex h-16 gap-8 overflow-x-auto border-b border-line text-[15px] whitespace-nowrap xl:gap-20">
            {TABS.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={t === tab}
                onClick={() => setTab(t)}
                className={`border-b-[3px] pt-[3px] ${t === tab ? 'border-accent font-semibold text-accent' : 'border-transparent font-medium text-muted'} ${t === 'Description' ? 'min-w-[114px] text-left' : ''}`}
              >
                {t}
              </button>
            ))}
            {detailed && (
              <Link to={`/produit/${product.id}/avis`} className="flex items-center pt-[3px] font-medium text-muted hover:text-accent">
                Avis clients ({RATING.total})
              </Link>
            )}
          </div>

          <div className="grid items-start gap-8 pt-[30px] lg:min-h-[333px] lg:grid-cols-[637fr_627fr] xl:gap-12">
            {tab !== 'Véhicules compatibles' && (
              <div>
                {tab === 'Description' && (
                  <>
                    <h2 className="text-[23px] font-bold">{detailed ? DETAILS.headline : title}</h2>
                    <p className="mt-[15px] mb-[26px] max-w-[520px] text-[14px] leading-[25px] text-muted">
                      {detailed ? DETAILS.description : 'La description détaillée de cette pièce sera bientôt disponible.'}
                    </p>
                  </>
                )}
                <Specs rows={specs} />
              </div>
            )}
            {tab !== 'Caractéristiques' &&
              (detailed ? (
                <Vehicles rows={DETAILS.vehicles} />
              ) : (
                tab === 'Véhicules compatibles' && <p className="text-[14px] text-muted">Liste non disponible pour cette pièce.</p>
              ))}
          </div>
        </div>
      </section>
    </>
  )
}

export default function Product() {
  const product = findProduct(useParams().id)
  return product ? <ProductView key={product.id} product={product} /> : <NotFound />
}
