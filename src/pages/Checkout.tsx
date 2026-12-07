import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import OrderSummary from '../components/OrderSummary'
import Steps from '../components/Steps'
import { Checkbox, Field, button, card, container } from '../components/ui'
import { useCart } from '../context/CartContext'
import { formatPrice } from '../lib/format'

type Errors = Record<string, string>

function validate(data: FormData): Errors {
  const value = (name: string) => String(data.get(name) ?? '').trim()
  const errors: Errors = {}
  for (const name of ['prenom', 'nom', 'adresse', 'codePostal', 'ville']) {
    if (!value(name)) errors[name] = 'Champ obligatoire.'
  }
  if (!/^\S+@\S+\.\S+$/.test(value('email'))) errors.email = 'Adresse e-mail invalide.'
  if (value('telephone').replace(/\D/g, '').length < 8) errors.telephone = 'Numéro de téléphone invalide.'
  if (!/^\d{13,19}$/.test(value('carte').replace(/\s/g, ''))) errors.carte = 'Numéro de carte invalide.'
  if (!/^(0[1-9]|1[0-2])\s*\/\s*\d{2}$/.test(value('expiration'))) errors.expiration = 'Format MM / AA.'
  if (!/^\d{3,4}$/.test(value('cvc'))) errors.cvc = '3 ou 4 chiffres.'
  if (!data.get('conditions')) errors.conditions = 'Veuillez accepter les conditions.'
  return errors
}

export default function Checkout() {
  const { lines, total, clear } = useCart()
  const [errors, setErrors] = useState<Errors>({})
  const [paid, setPaid] = useState(false)

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const found = validate(new FormData(e.currentTarget))
    setErrors(found)
    if (Object.keys(found).length) return
    // Démonstration : aucune donnée n'est envoyée ni conservée. Brancher ici le prestataire de paiement.
    clear()
    setPaid(true)
    window.scrollTo(0, 0)
  }

  if (paid || !lines.length) {
    return (
      <div className={`${container} py-10`}>
        {paid && <Steps current={3} />}
        <div className={`${card} mt-8 p-12 text-center`}>
          <h1 className="text-[24px] font-bold">{paid ? 'Commande enregistrée (démonstration)' : 'Votre panier est vide.'}</h1>
          {paid && <p className="mt-3 text-muted">Aucun paiement réel n’a été effectué.</p>}
          <Link to="/" className={button('primary', 'mt-6 h-12 px-6 text-[14px]')}>
            Retour au catalogue
          </Link>
        </div>
      </div>
    )
  }

  const field = (name: string) => ({ name, error: errors[name] })

  return (
    <div className={`${container} pt-7 pb-[21px]`}>
      <h1 className="text-[28px] font-bold sm:text-[32px]">Finaliser ma commande</h1>
      <div className="mt-4">
        <Steps current={2} />
      </div>
      <p className="mt-[21px] text-[13px] text-muted">Une dernière étape avant de reprendre la route.</p>

      <div className="mt-[29px] grid items-start gap-6 lg:grid-cols-[minmax(0,850fr)_minmax(320px,414px)] xl:gap-12">
        <form id="checkout" noValidate onSubmit={submit} className="flex flex-col gap-5">
          <section className={`${card} p-[23px] lg:min-h-[409px]`}>
            <h2 className="text-[20px] font-bold">1. Vos coordonnées</h2>
            <p className="mt-[11px] text-[12px] text-muted">
              Déjà client ?{' '}
              <Link to="/connexion" className="hover:underline">
                Connectez-vous
              </Link>{' '}
              pour retrouver vos informations.
            </p>
            <div className="mt-[25px] grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <Field label="Prénom" {...field('prenom')} defaultValue="Thomas" autoComplete="given-name" />
              <Field label="Nom" {...field('nom')} defaultValue="Martin" autoComplete="family-name" />
              <Field label="Adresse e-mail" {...field('email')} type="email" defaultValue="thomas.martin@email.fr" autoComplete="email" />
              <Field label="Téléphone" {...field('telephone')} type="tel" defaultValue="06 12 34 56 78" autoComplete="tel" />
              <Field label="Adresse" {...field('adresse')} defaultValue="18 rue des Tilleuls" autoComplete="street-address" />
              <div className="grid grid-cols-[126fr_245fr] gap-[18px]">
                <Field label="Code postal" {...field('codePostal')} defaultValue="75011" autoComplete="postal-code" />
                <Field label="Ville" {...field('ville')} defaultValue="Paris" autoComplete="address-level2" />
              </div>
            </div>
            <p className="mt-[33px] text-[12px] text-muted">Pays : France</p>
          </section>

          <section className={`${card} p-[23px] pb-[19px]`}>
            <h2 className="text-[20px] font-bold">2. Votre livraison</h2>
            <label className="mt-[18px] flex h-[62px] items-center gap-[15px] rounded-[4px] border border-accent bg-[#fff9f6] px-[15px]">
              <input type="radio" name="livraison" defaultChecked className="size-[14px] accent-accent" />
              <span className="flex-1">
                <span className="block text-[14px] font-semibold">À domicile · Livraison standard</span>
                <span className="mt-[6px] block text-[12px] text-muted">Sous 2 à 3 jours ouvrés</span>
              </span>
              <SummaryShipping />
            </label>
          </section>

          <section className={`${card} p-[23px] pb-[14px]`}>
            <h2 className="text-[20px] font-bold">3. Votre paiement</h2>
            <div className="mt-[18px] flex justify-between gap-3">
              <label className="flex items-center gap-[7px] text-[14px] font-semibold">
                <input type="radio" name="paiement" defaultChecked className="accent-ink" />
                Carte bancaire
              </label>
              <p className="pr-[28px] text-[13px] font-bold whitespace-pre">VISA   /   mastercard</p>
            </div>
            <div className="mt-[24px] grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-[389fr_173fr_192fr]">
              <Field label="Numéro de carte" {...field('carte')} wrapperClass="col-span-2 md:col-span-1" inputMode="numeric" autoComplete="cc-number" placeholder="1234  5678  9012  3456" />
              <Field label="Expiration" {...field('expiration')} autoComplete="cc-exp" placeholder="MM / AA" />
              <Field label="Code de sécurité" {...field('cvc')} inputMode="numeric" autoComplete="cc-csc" placeholder="CVC" />
            </div>
            <p className="mt-[23px] text-[11px] text-muted">Vos données bancaires sont chiffrées et ne sont jamais enregistrées.</p>
          </section>

          <Link to="/panier" className="mt-[2px] block w-fit text-[12px] font-medium">
            ←&nbsp; Revenir au panier
          </Link>
        </form>

        <div>
          <OrderSummary detailed>
            <button type="submit" form="checkout" className={button('primary', 'h-12 w-full text-[14px]')}>
              Payer {formatPrice(total)} en toute sécurité&nbsp; →
            </button>
          </OrderSummary>
          <div className="mt-[23px] text-[12px] leading-5 text-muted">
            <Checkbox name="conditions" form="checkout" aria-invalid={!!errors.conditions} className="!gap-3">
              J’ai lu et j’accepte les conditions générales
              <br className="hidden sm:block" /> de vente et la politique de confidentialité.
            </Checkbox>
            {errors.conditions && <p className="mt-2 text-danger">{errors.conditions}</p>}
            {Object.keys(errors).length > 0 && (
              <p role="alert" className="mt-2 text-danger">
                Vérifiez les champs signalés avant de payer.
              </p>
            )}
            <p className="mt-6 max-w-[240px]">Votre commande sera confirmée après validation du paiement.</p>
          </div>
        </div>
      </div>
    </div>
  )
}

function SummaryShipping() {
  const { shipping } = useCart()
  return (
    <span className={`pr-[24px] text-[13px] font-semibold ${shipping ? '' : 'text-success'}`}>
      {shipping ? formatPrice(shipping) : 'Offerte'}
    </span>
  )
}
