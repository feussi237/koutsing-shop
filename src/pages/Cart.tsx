import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Photo } from '../components/Asset'
import OrderSummary from '../components/OrderSummary'
import Reassurance from '../components/Reassurance'
import Steps from '../components/Steps'
import { Stepper, button, card, container, inputClass } from '../components/ui'
import { useCart, type CartLine } from '../context/CartContext'
import { formatPrice, plural } from '../lib/format'

function CartItem({ product, quantity }: CartLine) {
  const { setQuantity, remove } = useCart()
  const name = product.fullName ?? product.name

  return (
    <li className="mx-[19px] grid grid-cols-[80px_1fr] gap-x-4 border-b border-line py-[27px] last:border-0 sm:grid-cols-[137px_1fr_auto_121px] sm:gap-x-5 lg:grid-cols-[80px_1fr] xl:h-[170px] xl:grid-cols-[137px_1fr_auto_121px]">
      <Photo src={product.image} alt={name} className="h-[116px] w-full object-contain" />
      <div>
        <p className="text-[10px] font-bold text-muted uppercase">{product.brand}</p>
        <h2 className="mt-[10px] text-[17px] font-semibold">
          <Link to={`/produit/${product.id}`} className="hover:text-accent">
            {name}
          </Link>
        </h2>
        <p className="mt-2 text-[12px] text-muted">Réf. {product.reference}</p>
        <p className="mt-4 text-[12px] text-success">●&nbsp; En stock</p>
      </div>
      <Stepper
        value={quantity}
        max={product.stock}
        onChange={(q) => setQuantity(product.id, q)}
        label={`Quantité de ${name}`}
        className="col-start-2 mt-3 h-[39px] w-[109px] text-[13px] sm:col-start-auto sm:mt-[44px] sm:mr-[26px] lg:col-start-2 lg:mt-3 xl:col-start-auto xl:mt-[44px]"
      />
      <div className="col-start-2 mt-3 flex items-center justify-between sm:col-start-auto sm:mt-[17px] sm:flex-col sm:items-end sm:justify-start lg:col-start-2 lg:mt-3 lg:flex-row lg:items-center lg:justify-between xl:col-start-auto xl:mt-[17px] xl:flex-col xl:items-end xl:justify-start">
        <p className="text-[20px] font-bold whitespace-nowrap">{formatPrice(product.price * quantity)}</p>
        <button
          type="button"
          onClick={() => remove(product.id)}
          aria-label={`Supprimer ${name}`}
          className="text-[11px] text-muted hover:text-danger xl:mt-11 xl:mr-[47px]"
        >
          Supprimer
        </button>
      </div>
    </li>
  )
}

function PromoCode() {
  const [code, setCode] = useState('')
  const [message, setMessage] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    setMessage(code.trim() ? 'Ce code n’est pas reconnu.' : 'Saisissez un code.')
  }
  return (
    <form onSubmit={submit} className={`${card} flex min-h-[80px] flex-wrap items-center gap-[15px] px-[19px] py-[14px]`}>
      <label htmlFor="promo" className="text-[13px] font-semibold lg:w-[293px]">
        Un code promotionnel ?
      </label>
      <input
        id="promo"
        value={code}
        onChange={(e) => {
          setCode(e.target.value)
          setMessage('')
        }}
        placeholder="Saisissez votre code"
        className={`${inputClass} h-10 flex-1 text-[12px]`}
      />
      <button type="submit" className={button('soft', 'h-12 w-full text-[14px] sm:w-[198px]')}>
        Appliquer
      </button>
      <p role="status" className="w-full text-[12px] text-danger empty:hidden">
        {message}
      </p>
    </form>
  )
}

export default function Cart() {
  const { lines, count } = useCart()

  return (
    <>
      <div className={`${container} pt-7 pb-[17px]`}>
        <div className="flex items-baseline gap-[22px]">
          <h1 className="text-[32px] font-bold">Mon panier</h1>
          <p className="text-[13px] text-muted">{plural(count, 'article')}</p>
        </div>
        <div className="mt-4">
          <Steps current={1} />
        </div>

        {lines.length ? (
          <div className="mt-[35px] grid items-start gap-6 lg:grid-cols-[minmax(0,850fr)_minmax(320px,414px)] xl:gap-12">
            <div>
              <p className="flex min-h-[47px] items-center rounded-[5px] bg-success-bg px-[17px] py-2 text-[13px] font-medium text-success">
                ✓&nbsp; Toutes vos pièces sont compatibles avec votre Peugeot 308 II · 2017
              </p>
              <ul className={`${card} mt-[18px]`}>
                {lines.map((line) => (
                  <CartItem key={line.product.id} {...line} />
                ))}
              </ul>
              <div className="mt-[19px]">
                <PromoCode />
              </div>
              <Link to="/" className="mt-6 block w-fit text-[12px] font-medium">
                ←&nbsp; Continuer mes achats
              </Link>
            </div>
            <div>
              <OrderSummary>
                <Link to="/commande" className={button('primary', 'h-12 w-full text-[14px]')}>
                  Passer commande&nbsp; →
                </Link>
              </OrderSummary>
              <div className="mt-[37px] pl-[27px]">
                <p className="text-[13px] font-medium">
                  Besoin d’aide ?&nbsp; <a href="tel:0184802020">01 84 80 20 20</a>
                </p>
                <p className="mt-[10px] pl-[17px] text-[12px] text-muted">Nos experts vous accompagnent.</p>
              </div>
            </div>
          </div>
        ) : (
          <div className={`${card} mt-9 mb-10 p-12 text-center`}>
            <p className="text-[18px] font-semibold">Votre panier est vide.</p>
            <Link to="/" className={button('primary', 'mt-5 h-12 px-6 text-[14px]')}>
              Découvrir les pièces
            </Link>
          </div>
        )}
      </div>
      <Reassurance />
    </>
  )
}
