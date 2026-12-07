import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import AuthLayout from '../components/AuthLayout'
import { Checkbox, Field, button } from '../components/ui'

export default function Login() {
  const navigate = useNavigate()
  const [show, setShow] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [forgot, setForgot] = useState(false)

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const next: Record<string, string> = {}
    if (!/^\S+@\S+\.\S+$/.test(String(data.get('email')))) next.email = 'Adresse e-mail invalide.'
    if (!data.get('motDePasse')) next.motDePasse = 'Saisissez votre mot de passe.'
    setErrors(next)
    // Démonstration : brancher ici l'authentification réelle.
    if (!Object.keys(next).length) navigate('/compte')
  }

  return (
    <AuthLayout
      crumb="Connexion"
      title="Heureux de vous retrouver."
      subtitle="Connectez-vous pour retrouver vos véhicules, vos commandes et vos pièces favorites."
      eyebrow="VOTRE ESPACE KOUTSING SHOP"
      headline={['Moins de recherches.', 'Plus de sérénité.']}
      intro="Tout ce qu’il vous faut pour entretenir votre véhicule, au même endroit."
      benefits={[
        { title: 'Vos véhicules enregistrés', text: 'Retrouvez directement les pièces compatibles avec votre véhicule.' },
        { title: 'Vos commandes à portée de main', text: 'Suivez vos livraisons et consultez votre historique d’achats.' },
        { title: 'Vos prochains achats simplifiés', text: 'Gardez vos adresses et gagnez du temps à chaque commande.' },
      ]}
      help={{ title: 'Une question ou un souci de connexion ?', text: 'Notre équipe vous accompagne du lundi au vendredi, de 9 h à 18 h.' }}
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-6">
        <div>
          <h2 className="text-[27px] leading-[41px] font-bold">Connexion</h2>
          <p className="mt-[6px] text-[14px] leading-[21px] text-muted">Déjà client ? Accédez à votre compte.</p>
        </div>
        <Field label="Adresse e-mail" name="email" type="email" autoComplete="email" placeholder="vous@exemple.fr" error={errors.email} className="h-[51px] rounded-[5px] text-[14px]" labelClass="mb-2 text-[13px] leading-5" />
        <Field
          label="Mot de passe"
          name="motDePasse"
          type={show ? 'text' : 'password'}
          autoComplete="current-password"
          placeholder="Saisissez votre mot de passe"
          error={errors.motDePasse}
          className="h-[51px] rounded-[5px] text-[14px]"
          labelClass="mb-2 text-[13px] leading-5"
          suffix={
            <button type="button" aria-pressed={show} onClick={() => setShow(!show)} className="text-[12px] font-medium">
              {show ? 'Masquer' : 'Afficher'}
            </button>
          }
        />
        <div className="flex justify-between gap-4 text-[13px] leading-5">
          <Checkbox name="resterConnecte" className="items-center text-muted">
            Rester connecté
          </Checkbox>
          <button type="button" onClick={() => setForgot(true)} className="font-medium text-accent">
            Mot de passe oublié ?
          </button>
        </div>
        {forgot && (
          <p role="status" className="text-[12px] text-muted">
            La réinitialisation n’est pas encore disponible dans cette démonstration.
          </p>
        )}
        <button type="submit" className={button('primary', 'h-[49px] text-[14px]')}>
          Me connecter&nbsp; →
        </button>
        <p className="text-center text-[12px] leading-[18px] text-muted">Vos informations restent confidentielles.</p>
        <hr className="border-line" />
        <p className="text-[16px] leading-6 font-semibold">Pas encore de compte ?</p>
        <p className="text-[14px] leading-[21px] text-muted">Rejoignez-nous, c’est simple et gratuit.</p>
        <Link to="/inscription" className={button('secondary', 'h-[51px] text-[14px]')}>
          Créer mon compte&nbsp; →
        </Link>
      </form>
    </AuthLayout>
  )
}
