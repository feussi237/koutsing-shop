import type { ReactNode } from 'react'
import { SHIPPING_FEE, useCart } from '../context/CartContext'
import { formatPrice, plural } from '../lib/format'

export default function OrderSummary({ detailed = false, children }: { detailed?: boolean; children: ReactNode }) {
  const { lines, count, subtotal, shipping, total, vat } = useCart()

  return (
    <section aria-label="Récapitulatif de commande" className="rounded-[7px] border border-line bg-white p-[23px] pb-8">
      <h2 className="text-[21px] font-bold">Votre commande</h2>

      {detailed && (
        <>
          <p className="mt-3 text-[12px] text-muted">{plural(count, 'article')}</p>
          <ul className="mt-[27px] space-y-[14px] border-b border-line pb-[21px] text-[12px]">
            {lines.map(({ product, quantity }) => (
              <li key={product.id} className="flex justify-between gap-3">
                <span>
                  {product.shortName}&nbsp;&nbsp; × {quantity}
                </span>
                <span className="font-medium whitespace-nowrap">{formatPrice(product.price * quantity)}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      <dl className={`grid grid-cols-[1fr_auto] gap-y-[18px] border-b border-line pb-8 text-[13px] ${detailed ? 'mt-[25px]' : 'mt-[29px]'}`}>
        <dt className="text-muted">Sous-total TTC</dt>
        <dd className="text-right font-medium">{formatPrice(subtotal)}</dd>
        <dt className="text-muted">Livraison</dt>
        <dd className={`text-right font-medium ${shipping ? '' : 'text-success'}`}>
          {shipping ? formatPrice(shipping) : 'Offerte'}
        </dd>
        <dt className="text-muted">dont TVA (20 %)</dt>
        <dd className="text-right font-medium">{formatPrice(vat)}</dd>
      </dl>

      <div className="mt-[14px] flex items-center justify-between gap-3">
        <span className="text-[16px] font-semibold">Total TTC</span>
        <span className="text-[29px] font-bold whitespace-nowrap">{formatPrice(total)}</span>
      </div>
      {shipping === 0 && total > 0 && (
        <p className="mt-[14px] text-[11px] text-success">
          Livraison offerte : vous avez économisé {formatPrice(SHIPPING_FEE)}.
        </p>
      )}
      <div className="mt-7">{children}</div>
      <p className="mt-[15px] text-center text-[11px] text-muted">Paiement sécurisé · Visa / Mastercard</p>
    </section>
  )
}
