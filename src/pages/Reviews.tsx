import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { ZoomPhoto } from '../components/Asset'
import { Breadcrumb, Field, button, container } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useT } from '../i18n'
import { api, ApiError } from '../lib/api'
import { formatPrice } from '../lib/format'
import { toProduct, type ApiProduct } from '../lib/types'
import NotFound from './NotFound'

type ReviewDto = { id: number; rating: number; title: string | null; comment: string | null; vehicle: string | null; author: string; helpful_count: number; voted: boolean; mine: boolean; created_at: string }
type Reviews = {
  data: ReviewDto[]
  meta: { current_page: number; last_page: number; total: number }
  summary: { average: number | null; count: number; breakdown: Record<string, number> }
  viewer: { can_review: boolean; has_reviewed: boolean }
}

const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n)

function ReviewCard({ review, onVote }: { review: ReviewDto; onVote: (id: number) => void }) {
  const { t, lang } = useT()
  return (
    <article className="flex flex-col gap-3 rounded-[7px] border border-line bg-white p-6 sm:p-7">
      <div className="flex justify-between gap-3">
        <p className="text-[13px] leading-5 font-semibold text-success">{review.author}&nbsp;&nbsp; · &nbsp;&nbsp;{t('rev.verified')}</p>
        <p className="text-right text-[12px] leading-[18px] text-muted">{new Date(review.created_at).toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
      </div>
      <p role="img" aria-label={`${review.rating} / 5`} className="text-[19px] leading-[29px] text-accent">{stars(review.rating)}</p>
      {review.title && <h3 className="text-[18px] leading-[27px] font-semibold">{review.title}</h3>}
      {review.comment && <p className="text-[14px] leading-[21px] whitespace-pre-line text-muted">{review.comment}</p>}
      {review.vehicle && <p className="text-[12px] leading-[18px] text-muted">{review.vehicle}</p>}
      <p className="text-[12px] leading-[18px] font-medium">
        {t('rev.helpful')}&nbsp;&nbsp;
        <button type="button" aria-pressed={review.voted} disabled={review.mine} onClick={() => onVote(review.id)} className={review.voted ? 'text-accent' : ''}>
          {t('common.yes')} ({review.helpful_count})
        </button>
      </p>
    </article>
  )
}

function ReviewForm({ slug, onDone }: { slug: string; onDone: () => void }) {
  const { t } = useT()
  const [rating, setRating] = useState(5)
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const d = new FormData(e.currentTarget)
    try {
      await api(`/products/${encodeURIComponent(slug)}/reviews`, { method: 'POST', body: { rating, title: String(d.get('title') ?? '').trim() || null, comment: String(d.get('comment') ?? '').trim() || null, vehicle: String(d.get('vehicle') ?? '').trim() || null } })
      onDone()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'))
    }
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div role="radiogroup" aria-label={t('rev.yourRating')} className="flex gap-1 text-[26px] text-accent">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n}`} onClick={() => setRating(n)}>{n <= rating ? '★' : '☆'}</button>
        ))}
      </div>
      <Field label={t('rev.title')} name="title" maxLength={190} />
      <label className="text-[12px] font-medium">{t('rev.comment')}<textarea name="comment" rows={4} maxLength={2000} className="mt-2 w-full rounded-[4px] border border-line p-3 text-[13px]" /></label>
      <Field label={t('rev.vehicle')} name="vehicle" maxLength={150} />
      {error && <p role="alert" className="text-[12px] text-danger">{error}</p>}
      <button type="submit" className={button('primary', 'h-[49px] text-[14px]')}>{t('rev.publish')}</button>
    </form>
  )
}

export default function Reviews() {
  const { id } = useParams()
  const { t } = useT()
  const { user } = useAuth()
  const [product, setProduct] = useState<ApiProduct | null | undefined>(undefined)
  const [reviews, setReviews] = useState<Reviews | null>(null)
  const [stars_, setStars] = useState('')
  const [sort, setSort] = useState('recent')
  const [page, setPage] = useState(1)
  const [formOpen, setFormOpen] = useState(false)

  useEffect(() => {
    api<{ data: ApiProduct }>(`/products/${encodeURIComponent(id ?? '')}`).then((r) => setProduct(r.data)).catch(() => setProduct(null))
  }, [id])

  const load = useCallback(() => {
    api<Reviews>(`/products/${encodeURIComponent(id ?? '')}/reviews`, { query: { sort: sort === 'recent' ? undefined : sort, stars: stars_ || undefined, page, per_page: 10 } }).then(setReviews).catch(() => {})
  }, [id, sort, stars_, page, user])
  useEffect(load, [load])

  const vote = async (rid: number) => {
    if (!user) return alert(t('rev.loginToVote'))
    await api(`/reviews/${rid}/helpful`, { method: 'POST' })
    load()
  }

  if (product === null) return <NotFound />
  if (!product || !reviews) return <p className="p-10 text-center text-[13px] text-muted">{t('common.loading')}</p>
  const p = toProduct(product)
  const { summary, viewer } = reviews
  const filters = [{ key: '', label: t('rev.all') }, { key: '5', label: t('rev.stars5') }, { key: '4', label: t('rev.stars4') }, { key: 'low', label: t('rev.starsLow') }]

  return (
    <div className={`${container} flex flex-col gap-7 pt-8 pb-16`}>
      <Breadcrumb items={[{ label: t('cat.home'), to: '/' }, ...(product.category ? [{ label: product.category.name, to: `/?categorie=${product.category.slug}` }] : []), { label: `${p.brand} ${p.reference}`, to: `/produit/${p.id}` }, { label: t('prod.reviews') }]} />
      <div className="flex flex-col gap-2">
        <Link to={`/produit/${p.id}`} className="w-fit text-[13px] leading-5 font-medium text-accent">←&nbsp; {t('rev.backToProduct')}</Link>
        <h1 className="text-[28px] leading-tight font-bold sm:text-[36px] sm:leading-[54px]">{t('rev.title1')}</h1>
        <p className="text-[15px] leading-[23px] text-muted">{t('rev.subtitle', { name: p.name })}</p>
      </div>

      <div className="flex flex-col gap-6 rounded-[7px] border border-line bg-white p-5 sm:flex-row sm:items-center">
        <ZoomPhoto src={p.image} alt={p.name} boxClassName="shrink-0" className="h-[84px] w-[112px] object-contain" />
        <div className="flex flex-1 flex-col gap-1">
          <p className="text-[12px] leading-[18px] font-semibold text-muted"><span className="uppercase">{p.brand}</span>&nbsp; • &nbsp;{t('card.ref')} {p.reference}</p>
          <h2 className="text-[20px] leading-[30px] font-bold">{p.name}</h2>
          <p className="text-[14px] leading-[21px] font-medium">{formatPrice(p.price)}</p>
        </div>
        <Link to={`/produit/${p.id}`} className={button('secondary', 'h-[51px] w-full text-[14px] sm:w-[190px]')}>{t('rev.viewProduct')}&nbsp; →</Link>
      </div>

      <div className="grid items-start gap-7 lg:grid-cols-[350px_minmax(0,1fr)]">
        <section className="flex flex-col gap-5 rounded-[7px] border border-line bg-white p-7">
          <h2 className="text-[20px] leading-[30px] font-bold">{t('rev.rating')}</h2>
          <p className="flex items-center gap-2"><span className="text-[54px] leading-[81px] font-bold">{summary.average ?? '–'}</span><span className="text-[18px] text-muted">/ 5</span></p>
          <p aria-hidden className="text-[27px] text-accent">{stars(Math.round(summary.average ?? 0))}</p>
          <p className="text-[14px] font-medium text-muted">{t('prod.reviewsCount', { n: summary.count })}</p>
          <hr className="border-line" />
          {[5, 4, 3, 2, 1].map((n) => {
            const count = summary.breakdown[n] ?? 0
            return (
              <div key={n} className="flex items-center gap-3 text-[13px] leading-5">
                <span className="w-8 font-medium">{n} ★</span>
                <span className="h-[6px] flex-1 overflow-hidden rounded-[3px] bg-line">{count > 0 && <span className="block h-full min-w-[3px] rounded-[3px] bg-accent" style={{ width: `${(count / summary.count) * 100}%` }} />}</span>
                <span className="w-[54px] text-right text-muted">{count}</span>
              </div>
            )
          })}
          <hr className="border-line" />
          <p className="text-[15px] font-semibold">{t('rev.bought')}</p>
          {viewer.can_review ? (
            formOpen ? <ReviewForm slug={p.id} onDone={() => { setFormOpen(false); load() }} /> : <button type="button" onClick={() => setFormOpen(true)} className={button('primary', 'h-[49px] text-[14px]')}>{t('rev.giveReview')}&nbsp; →</button>
          ) : viewer.has_reviewed ? (
            <p className="text-[13px] text-success">✓ {t('rev.alreadyReviewed')}</p>
          ) : user ? (
            <p className="text-[13px] text-muted">{t('rev.onlyBuyers')}</p>
          ) : (
            <Link to={`/connexion?next=/produit/${p.id}/avis`} className={button('primary', 'h-[49px] text-[14px]')}>{t('rev.giveReview')}&nbsp; →</Link>
          )}
        </section>

        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <h2 className="flex-1 text-[21px] leading-8 font-bold">{t('rev.count', { n: reviews.meta.total })}</h2>
            <label className="relative">
              <span className="sr-only">{t('rev.sort')}</span>
              <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1) }} className="h-[51px] rounded-[5px] border border-line bg-white px-4 text-[14px] font-semibold">
                <option value="recent">{t('rev.recent')}</option>
                <option value="rating">{t('rev.best')}</option>
                <option value="helpful">{t('rev.useful')}</option>
              </select>
            </label>
          </div>
          <div className="flex flex-wrap gap-[10px]" role="group" aria-label={t('rev.filter')}>
            {filters.map((f) => (
              <button key={f.key} type="button" aria-pressed={f.key === stars_} onClick={() => { setStars(f.key); setPage(1) }} className={button(f.key === stars_ ? 'primary' : 'secondary', 'h-[51px] px-5 text-[14px]')}>{f.label}</button>
            ))}
          </div>
          {reviews.data.map((r) => <ReviewCard key={r.id} review={r} onVote={(rid) => void vote(rid)} />)}
          {!reviews.data.length && <p className="rounded-[7px] border border-line bg-white p-7 text-muted">{t('rev.none')}</p>}
          {reviews.meta.last_page > 1 && (
            <nav aria-label="Pagination" className="flex items-center justify-center gap-4 text-[13px]">
              <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className={button('secondary', 'h-11 px-4')}>{t('common.prev')}</button>
              <span className="text-muted">{t('common.page', { n: page, last: reviews.meta.last_page })}</span>
              <button type="button" disabled={page >= reviews.meta.last_page} onClick={() => setPage(page + 1)} className={button('secondary', 'h-11 px-4')}>{t('common.next')}</button>
            </nav>
          )}
        </div>
      </div>
    </div>
  )
}
