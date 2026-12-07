import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useCart } from '../context/CartContext'
import type { Product } from '../data/catalog'
import { discount, formatPrice } from '../lib/format'
import { Photo } from './Asset'
import { button } from './ui'

export default function ProductCard({ product, compatible }: { product: Product; compatible: boolean }) {
  const { add } = useCart()
  const [added, setAdded] = useState(false)

  useEffect(() => {
    if (!added) return
    const timer = setTimeout(() => setAdded(false), 1500)
    return () => clearTimeout(timer)
  }, [added])

  return (
    <article className="relative flex h-[329px] flex-col rounded-[6px] border border-line bg-white px-[17px] pt-[11px] transition-shadow hover:shadow-md">
      {product.bestSeller && (
        <span className="absolute top-[11px] left-[11px] z-10 w-[144px] rounded-[3px] bg-[#eff2f5] px-[7px] py-[6px] text-[9px] font-bold">
          MEILLEURE VENTE
        </span>
      )}
      {product.showDiscount && product.oldPrice && (
        <span className="absolute top-[11px] left-[11px] z-10 w-[54px] rounded-[3px] bg-accent-bg px-[7px] py-[6px] text-[9px] font-bold text-accent">
          −{discount(product.price, product.oldPrice)} %
        </span>
      )}

      <Link to={`/produit/${product.id}`} tabIndex={-1} aria-hidden>
        <Photo src={product.image} alt={product.name} className="mx-auto h-[158px] w-full max-w-[300px] object-contain" />
      </Link>
      <p className="mt-[3px] text-[10px] font-bold tracking-[1.1px] text-muted uppercase">{product.brand}</p>
      <h3 className="mt-2 truncate text-[16px] font-semibold">
        <Link to={`/produit/${product.id}`} className="hover:text-accent">
          {product.name}
        </Link>
      </h3>
      <p className="mt-[6px] text-[11px] text-muted">
        {product.detail ? `${product.detail} · ` : ''}Réf. {product.reference}
      </p>
      <p className={`mt-[10px] text-[11px] font-medium ${compatible ? 'text-success' : 'text-warn'}`}>
        {compatible ? '✓\u00a0 Compatible avec votre véhicule' : 'Compatibilité à vérifier'}
      </p>

      <div className="mt-[16px] flex items-start justify-between gap-2">
        <div className="pt-[3px]">
          <p className="text-[20px] font-bold whitespace-nowrap">{formatPrice(product.price)}</p>
          {product.oldPrice && (
            <p className="mt-[5px] text-[11px] text-muted line-through">{formatPrice(product.oldPrice)}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            add(product.id)
            setAdded(true)
          }}
          aria-label={`Ajouter ${product.name} au panier`}
          className={button('primary', 'h-11 w-[104px] shrink-0 text-[13px]')}
        >
          <span aria-live="polite">{added ? '✓ Ajouté' : '+  Ajouter'}</span>
        </button>
      </div>
    </article>
  )
}
