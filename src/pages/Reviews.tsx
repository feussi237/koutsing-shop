import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Photo } from '../components/Asset'
import { Breadcrumb, button, container } from '../components/ui'
import { findProduct } from '../data/catalog'
import { RATING, REVIEWS, type Review } from '../data/reviews'
import { formatPrice } from '../lib/format'
import NotFound from './NotFound'

const FILTERS = [
  { label: 'Tous les avis', width: 'w-[144px]', match: () => true },
  { label: '5 étoiles', width: 'w-[112px]', match: (r: Review) => r.rating === 5 },
  { label: '4 étoiles', width: 'w-[112px]', match: (r: Review) => r.rating === 4 },
  { label: '3 étoiles et moins', width: 'w-[175px]', match: (r: Review) => r.rating <= 3 },
]

const stars = (rating: number) => '★'.repeat(rating) + '☆'.repeat(5 - rating)

function ReviewCard({ review }: { review: Review }) {
  const [voted, setVoted] = useState(false)
  return (
    <article className="flex flex-col gap-3 rounded-[7px] border border-line bg-white p-6 sm:p-7">
      <div className="flex justify-between gap-3">
        <p className="text-[13px] leading-5 font-semibold text-success">
          {review.author}&nbsp;&nbsp; · &nbsp;&nbsp;Achat vérifié
        </p>
        <p className="text-right text-[12px] leading-[18px] text-muted">{review.date}</p>
      </div>
      <p role="img" aria-label={`${review.rating} sur 5`} className="text-[19px] leading-[29px] text-accent">
        {stars(review.rating)}
      </p>
      <h3 className="text-[18px] leading-[27px] font-semibold">{review.title}</h3>
      <p className="text-[14px] leading-[21px] text-muted">{review.body}</p>
      <p className="text-[12px] leading-[18px] text-muted">{review.vehicle}</p>
      <p className="text-[12px] leading-[18px] font-medium">
        Cet avis vous a été utile ?&nbsp;&nbsp;
        <button type="button" aria-pressed={voted} onClick={() => setVoted(!voted)} className={voted ? 'text-accent' : ''}>
          Oui ({review.helpful + (voted ? 1 : 0)})
        </button>
      </p>
    </article>
  )
}

export default function Reviews() {
  const product = findProduct(useParams().id)
  const [filter, setFilter] = useState(0)
  const [sort, setSort] = useState('recent')
  const [help, setHelp] = useState(false)

  if (!product) return <NotFound />

  const hasReviews = product.id === 'disques-bosch'
  const list = (hasReviews ? REVIEWS : []).filter(FILTERS[filter].match)
  if (sort === 'note') list.sort((a, b) => b.rating - a.rating)
  if (sort === 'utile') list.sort((a, b) => b.helpful - a.helpful)

  const title = product.fullName ?? product.name
  const total = hasReviews ? RATING.total : 0

  return (
    <div className={`${container} flex flex-col gap-7 pt-8 pb-16`}>
      <Breadcrumb
        items={[
          { label: 'Accueil', to: '/' },
          { label: product.category, to: `/?categorie=${encodeURIComponent(product.category)}` },
          { label: `${product.brand} ${product.reference}`, to: `/produit/${product.id}` },
          { label: 'Avis clients' },
        ]}
      />
      <div className="flex flex-col gap-2">
        <Link to={`/produit/${product.id}`} className="w-fit text-[13px] leading-5 font-medium text-accent">
          ←&nbsp; Retour au produit
        </Link>
        <h1 className="text-[28px] leading-tight font-bold sm:text-[36px] sm:leading-[54px]">Vos avis font la différence.</h1>
        <p className="text-[15px] leading-[23px] text-muted">
          Découvrez les retours de nos clients sur le {title.charAt(0).toLowerCase() + title.slice(1)} {product.brand}.
        </p>
      </div>

      <div className="flex flex-col gap-6 rounded-[7px] border border-line bg-white p-5 sm:flex-row sm:items-center">
        <Photo src={product.image} alt={title} className="h-[84px] w-[112px] shrink-0 object-contain" />
        <div className="flex flex-1 flex-col gap-1">
          <p className="text-[12px] leading-[18px] font-semibold text-muted">
            <span className="uppercase">{product.brand}</span>&nbsp; • &nbsp;Réf. {product.reference}
          </p>
          <h2 className="text-[20px] leading-[30px] font-bold">{title}</h2>
          <p className="text-[14px] leading-[21px] font-medium">
            {formatPrice(product.price)}
            {hasReviews && <>&nbsp; · &nbsp;Le jeu de 2 disques</>}
          </p>
        </div>
        <Link to={`/produit/${product.id}`} className={button('secondary', 'h-[51px] w-full text-[14px] sm:w-[190px]')}>
          Voir le produit&nbsp; →
        </Link>
      </div>

      <div className="grid items-start gap-7 lg:grid-cols-[350px_minmax(0,1fr)]">
        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-5 rounded-[7px] border border-line bg-white p-7">
            <h2 className="text-[20px] leading-[30px] font-bold">Note des clients</h2>
            <p className="flex items-center gap-2">
              <span className="w-[106px] text-[54px] leading-[81px] font-bold">{hasReviews ? RATING.average : '–'}</span>
              <span className="text-[18px] leading-[27px] text-muted">/ 5</span>
            </p>
            <p aria-hidden className="text-[27px] leading-[41px] text-accent">{hasReviews ? '★★★★★' : '☆☆☆☆☆'}</p>
            <p className="text-[14px] leading-[21px] font-medium text-muted">{total} avis clients</p>
            <hr className="border-line" />
            {RATING.breakdown.map((value, i) => {
              const count = hasReviews ? value : 0
              return (
                <div key={i} className="flex items-center gap-3 text-[13px] leading-5">
                  <span className="w-8 font-medium">{5 - i} ★</span>
                  <span className="h-[6px] flex-1 overflow-hidden rounded-[3px] bg-line">
                    {count > 0 && (
                      <span className="block h-full min-w-[3px] rounded-[3px] bg-accent" style={{ width: `${(count / RATING.total) * 100}%` }} />
                    )}
                  </span>
                  <span className="w-[54px] text-right text-muted">{count}</span>
                </div>
              )
            })}
            <hr className="border-line" />
            <p className="text-[15px] leading-[23px] font-semibold">Vous avez acheté ce produit ?</p>
            <p className="text-[13px] leading-5 text-muted">Partagez votre expérience pour aider les autres automobilistes.</p>
            <Link to="/connexion" className={button('primary', 'h-[49px] text-[14px]')}>
              Donner mon avis&nbsp; →
            </Link>
          </section>

          <section className="flex flex-col items-start gap-5 rounded-[7px] border border-line bg-white p-7">
            <h2 className="text-[15px] leading-[23px] font-semibold text-success">✓&nbsp; Des avis d’acheteurs vérifiés</h2>
            <p className="text-[13px] leading-5 text-muted">
              Le badge « Achat vérifié » confirme que le produit a été commandé sur KOUTSING SHOP.
            </p>
            <button type="button" aria-expanded={help} onClick={() => setHelp(!help)} className="text-[12px] leading-[18px] font-medium text-accent">
              Comment sont publiés les avis ?&nbsp; →
            </button>
            {help && <p className="text-[12px] text-muted">La politique de publication des avis reste à rédiger.</p>}
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <h2 className="flex-1 text-[21px] leading-8 font-bold">{total} avis sur ce produit</h2>
            <label className={button('secondary', 'relative h-[51px] w-[215px] text-[14px]')}>
              <span className="sr-only">Trier les avis</span>
              <select value={sort} onChange={(e) => setSort(e.target.value)} className="size-full appearance-none bg-transparent pr-7 text-center [text-align-last:center]">
                <option value="recent">Les plus récents</option>
                <option value="note">Les mieux notés</option>
                <option value="utile">Les plus utiles</option>
              </select>
              <span aria-hidden className="pointer-events-none absolute right-7 -mt-1">⌄</span>
            </label>
          </div>
          <div className="flex flex-wrap gap-[10px]" role="group" aria-label="Filtrer par note">
            {FILTERS.map((f, i) => (
              <button
                key={f.label}
                type="button"
                aria-pressed={i === filter}
                onClick={() => setFilter(i)}
                className={button(i === filter ? 'primary' : 'secondary', `h-[51px] text-[14px] ${f.width}`)}
              >
                {f.label}
              </button>
            ))}
          </div>
          {list.map((r) => (
            <ReviewCard key={r.id} review={r} />
          ))}
          {!list.length && (
            <p className="rounded-[7px] border border-line bg-white p-7 text-muted">Aucun avis à afficher.</p>
          )}
          <nav aria-label="Pagination" className="flex flex-wrap items-center gap-5 p-2 text-[14px] font-semibold">
            <p className="flex-1 text-[13px] leading-5 font-normal text-muted">
              Affichage de {list.length ? 1 : 0} à {list.length} sur {total} avis
            </p>
            {[1, 2, 3].map((n) => (
              <span
                key={n}
                aria-current={n === 1 ? 'page' : undefined}
                className={`flex h-[51px] w-[46px] items-center justify-center rounded-[5px] ${n === 1 ? 'bg-accent text-white' : 'border border-line bg-white'}`}
              >
                {n}
              </span>
            ))}
            <span className="flex h-[51px] w-[130px] items-center justify-center rounded-[5px] border border-line bg-white">
              Suivant&nbsp; →
            </span>
          </nav>
        </div>
      </div>
    </div>
  )
}
