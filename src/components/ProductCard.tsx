import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useCart } from '../context/CartContext'
import { useT } from '../i18n'
import { discount, formatPrice } from '../lib/format'
import type { Product } from '../lib/types'
import { ZoomPhoto } from './Asset'
import { button } from './ui'

export default function ProductCard({ product, compatible }: { product: Product; compatible: boolean | null }) {
  const { add, error, clearError } = useCart()
  const { t } = useT()
  const [added, setAdded] = useState(false)
  const [failed, setFailed] = useState(false)
  const soldOut = product.stock < 1

  useEffect(() => {
    if (!added && !failed) return
    const timer = setTimeout(() => {
      setAdded(false)
      setFailed(false)
      clearError()
    }, 2000)
    return () => clearTimeout(timer)
  }, [added, failed, clearError])

  return (
    <article className="relative flex h-[329px] flex-col rounded-[6px] border border-line bg-white px-[17px] pt-[11px] transition-shadow hover:shadow-md">
      {product.bestSeller && <span className="absolute top-[11px] left-[11px] z-10 rounded-[3px] bg-[#eff2f5] px-[7px] py-[6px] text-[9px] font-bold">{t('card.bestSeller')}</span>}
      {!product.bestSeller && product.showDiscount && product.oldPrice && (
        <span className="absolute top-[11px] left-[11px] z-10 rounded-[3px] bg-accent-bg px-[7px] py-[6px] text-[9px] font-bold text-accent">−{discount(product.price, product.oldPrice)} %</span>
      )}

      <Link to={`/produit/${product.id}`} tabIndex={-1} aria-hidden className="block">
        <ZoomPhoto src={product.image} alt={product.name} className="mx-auto h-[158px] w-full max-w-[300px] object-contain" />
      </Link>
      <p className="mt-[3px] text-[10px] font-bold tracking-[1.1px] text-muted uppercase">{product.brand}</p>
      <h3 className="mt-2 truncate text-[16px] font-semibold">
        <Link to={`/produit/${product.id}`} className="hover:text-accent">
          {product.name}
        </Link>
      </h3>
      <p className="mt-[6px] text-[11px] text-muted">
        {product.detail ? `${product.detail} · ` : ''}
        {t('card.ref')} {product.reference}
      </p>
      <p className={`mt-[10px] text-[11px] font-medium ${soldOut ? 'text-danger' : compatible ? 'text-success' : 'text-warn'}`}>
        {soldOut ? t('card.soldOut') : compatible ? `✓  ${t('card.compatible')}` : t('card.checkFit')}
      </p>

      <div className="mt-[16px] flex items-start justify-between gap-2">
        <div className="pt-[3px]">
          <p className="text-[20px] font-bold whitespace-nowrap">{formatPrice(product.price)}</p>
          {product.oldPrice && <p className="mt-[5px] text-[11px] text-muted line-through">{formatPrice(product.oldPrice)}</p>}
        </div>
        <button
          type="button"
          disabled={soldOut}
          onClick={async () => {
            await add(product)
            // `error` est lu au prochain rendu ; on teste donc le panier après l'attente
            setAdded(true)
          }}
          aria-label={t('card.addAria', { name: product.name })}
          className={button('primary', 'h-11 w-[104px] shrink-0 text-[13px]')}
        >
          <span aria-live="polite">{error && !added ? '!' : added ? `✓ ${t('card.added')}` : `+  ${t('card.add')}`}</span>
        </button>
      </div>
    </article>
  )
}
