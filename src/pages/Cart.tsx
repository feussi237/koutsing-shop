import { Link } from 'react-router'
import { ZoomPhoto } from '../components/Asset'
import OrderSummary from '../components/OrderSummary'
import Reassurance from '../components/Reassurance'
import Steps from '../components/Steps'
import { Stepper, button, card, container } from '../components/ui'
import { useCart, type CartLine } from '../context/CartContext'
import { useSettings } from '../context/SettingsContext'
import { useT } from '../i18n'
import { formatPrice } from '../lib/format'

function CartItem({ product, quantity, available }: CartLine) {
  const { setQuantity, remove } = useCart()
  const { t } = useT()
  const name = product.fullName ?? product.name

  return (
    <li className="mx-[19px] grid grid-cols-[80px_1fr] gap-x-4 border-b border-line py-[27px] last:border-0 sm:grid-cols-[137px_1fr_auto_121px] sm:gap-x-5 lg:grid-cols-[80px_1fr] xl:min-h-[170px] xl:grid-cols-[137px_1fr_auto_121px]">
      <ZoomPhoto src={product.image} alt={name} className="h-[116px] w-full object-contain" />
      <div>
        <p className="text-[10px] font-bold text-muted uppercase">{product.brand}</p>
        <h2 className="mt-[10px] text-[17px] font-semibold">
          <Link to={`/produit/${product.id}`} className="hover:text-accent">
            {name}
          </Link>
        </h2>
        {product.reference && <p className="mt-2 text-[12px] text-muted">{t('card.ref')} {product.reference}</p>}
        <p className={`mt-4 text-[12px] ${available ? 'text-success' : 'text-danger'}`}>●&nbsp; {available ? t('cart.inStock') : t('cart.unavailable', { n: product.stock })}</p>
      </div>
      <Stepper
        value={quantity}
        max={Math.max(product.stock, 1)}
        onChange={(q) => void setQuantity(product.id, q)}
        label={t('cart.quantityOf', { name })}
        className="col-start-2 mt-3 h-[39px] w-[109px] text-[13px] sm:col-start-auto sm:mt-[44px] sm:mr-[26px] lg:col-start-2 lg:mt-3 xl:col-start-auto xl:mt-[44px]"
      />
      <div className="col-start-2 mt-3 flex items-center justify-between sm:col-start-auto sm:mt-[17px] sm:flex-col sm:items-end sm:justify-start lg:col-start-2 lg:mt-3 lg:flex-row lg:items-center lg:justify-between xl:col-start-auto xl:mt-[17px] xl:flex-col xl:items-end xl:justify-start">
        <p className="text-[20px] font-bold whitespace-nowrap">{formatPrice(product.price * quantity)}</p>
        <button type="button" onClick={() => void remove(product.id)} aria-label={`${t('common.delete')} ${name}`} className="text-[11px] text-muted hover:text-danger xl:mt-11 xl:mr-[47px]">
          {t('common.delete')}
        </button>
      </div>
    </li>
  )
}

export default function Cart() {
  const { lines, count, error } = useCart()
  const { settings } = useSettings()
  const { t } = useT()
  const blocked = lines.some((l) => !l.available)

  return (
    <>
      <div className={`${container} pt-7 pb-[17px]`}>
        <div className="flex items-baseline gap-[22px]">
          <h1 className="text-[32px] font-bold">{t('cart.title')}</h1>
          <p className="text-[13px] text-muted">{t(count > 1 ? 'common.articles' : 'common.article', { n: count })}</p>
        </div>
        <div className="mt-4">
          <Steps current={1} />
        </div>

        {lines.length ? (
          <div className="mt-[35px] grid items-start gap-6 lg:grid-cols-[minmax(0,850fr)_minmax(320px,414px)] xl:gap-12">
            <div>
              {error && (
                <p role="alert" className="mb-4 rounded-[5px] bg-warn-bg px-[17px] py-3 text-[13px] font-medium text-warn">
                  {error}
                </p>
              )}
              {blocked && (
                <p role="alert" className="mb-4 rounded-[5px] bg-warn-bg px-[17px] py-3 text-[13px] font-medium text-warn">
                  {t('cart.blocked')}
                </p>
              )}
              <ul className={card}>
                {lines.map((line) => (
                  <CartItem key={line.product.id} {...line} />
                ))}
              </ul>
              <Link to="/" className="mt-6 block w-fit text-[12px] font-medium">
                ←&nbsp; {t('cart.continue')}
              </Link>
            </div>
            <div>
              <OrderSummary>
                {blocked ? (
                  <button type="button" disabled className={button('primary', 'h-12 w-full text-[14px]')}>
                    {t('cart.checkout')}&nbsp; →
                  </button>
                ) : (
                  <Link to="/commande" className={button('primary', 'h-12 w-full text-[14px]')}>
                    {t('cart.checkout')}&nbsp; →
                  </Link>
                )}
              </OrderSummary>
              <div className="mt-[37px] pl-[27px]">
                <p className="text-[13px] font-medium">
                  {t('cart.help')}&nbsp; {settings.contact_phone && <a href={`tel:${settings.contact_phone.replace(/\s/g, '')}`}>{settings.contact_phone}</a>}
                </p>
                <p className="mt-[10px] pl-[17px] text-[12px] text-muted">{t('cart.helpText')}</p>
              </div>
            </div>
          </div>
        ) : (
          <div className={`${card} mt-9 mb-10 p-12 text-center`}>
            <p className="text-[18px] font-semibold">{t('cart.empty')}</p>
            <Link to="/" className={button('primary', 'mt-5 h-12 px-6 text-[14px]')}>
              {t('cart.discover')}
            </Link>
          </div>
        )}
      </div>
      <Reassurance />
    </>
  )
}
