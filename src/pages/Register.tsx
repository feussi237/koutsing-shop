import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import AuthLayout from '../components/AuthLayout'
import { Checkbox, Field, button } from '../components/ui'

type Errors = Record<string, string>
const input = 'h-[51px] rounded-[5px] text-[14px]'
const labelClass = 'mb-2 text-[13px] leading-5'

function validate(data: FormData): Errors {
  const value = (name: string) => String(data.get(name) ?? '').trim()
  const errors: Errors = {}
  if (!value('prenom')) errors.prenom = 'Champ obligatoire.'
  if (!value('nom')) errors.nom = 'Champ obligatoire.'
  if (!/^\S+@\S+\.\S+$/.test(value('email'))) errors.email = 'Adresse e-mail invalide.'
  if (value('telephone').replace(/\D/g, '').length < 8) errors.telephone = 'Numéro de téléphone invalide.'
  if (!/^(?=.*[A-Z])(?=.*\d).{8,}$/.test(String(data.get('motDePasse'))))
    errors.motDePasse = '8 caractères minimum, une majuscule et un chiffre.'
  if (data.get('confirmation') !== data.get('motDePasse')) errors.confirmation = 'Les mots de passe ne correspondent pas.'
  if (!data.get('conditions')) errors.conditions = 'Veuillez accepter les conditions.'
  return errors
}

function PasswordField({ label, name, placeholder, error, hint }: { label: string; name: string; placeholder: string; error?: string; hint?: string }) {
  const [show, setShow] = useState(false)
  return (
    <Field
      label={label}
      name={name}
      type={show ? 'text' : 'password'}
      autoComplete="new-password"
      placeholder={placeholder}
      error={error}
      hint={hint}
      className={input}
      labelClass={labelClass}
      suffix={
        <button type="button" aria-pressed={show} onClick={() => setShow(!show)} className="text-[12px] font-medium">
          {show ? 'Masquer' : 'Afficher'}
        </button>
      }
    />
  )
}

export default function Register() {
  const navigate = useNavigate()
  const [errors, setErrors] = useState<Errors>({})

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const found = validate(new FormData(e.currentTarget))
    setErrors(found)
    // Démonstration : brancher ici la création de compte réelle.
    if (!Object.keys(found).length) navigate('/compte')
  }
  const field = (name: string) => ({ name, error: errors[name], className: input, labelClass })

  return (
    <AuthLayout
      crumb="Inscription"
      title="Votre prochaine pièce commence ici."
      subtitle="Créez votre compte gratuitement et prenez la route en toute confiance."
      eyebrow="BIENVENUE CHEZ KOUTSING SHOP"
      headline={['La bonne pièce.', 'Un compte pour tout.']}
      intro="Un espace pensé pour vous accompagner à chaque étape de l’entretien de votre véhicule."
      benefits={[
        { title: 'Un garage à votre image', text: 'Enregistrez vos véhicules pour retrouver les pièces compatibles.' },
        { title: 'Des commandes faciles à suivre', text: 'Consultez vos achats et suivez leur livraison depuis votre espace.' },
        { title: 'Votre expérience compte', text: 'Partagez vos avis et aidez les autres clients à faire le bon choix.' },
      ]}
      note="Gratuit. Simple. Sans engagement."
      help={{ title: 'Besoin d’un conseil avant de commencer ?', text: 'Notre équipe vous aide à trouver la bonne pièce pour votre véhicule.' }}
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-[22px]">
        <div>
          <h2 className="text-[27px] leading-[41px] font-bold">Créer mon compte</h2>
          <p className="mt-[6px] text-[14px] leading-[21px] text-muted">Quelques informations et vous voilà prêt à démarrer.</p>
          <p className="mt-[6px] text-[12px] leading-[18px] text-muted">* Champs obligatoires</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Prénom *" {...field('prenom')} autoComplete="given-name" placeholder="Votre prénom" />
          <Field label="Nom *" {...field('nom')} autoComplete="family-name" placeholder="Votre nom" />
        </div>
        <Field label="Adresse e-mail *" {...field('email')} type="email" autoComplete="email" placeholder="vous@exemple.fr" />
        <Field label="Téléphone *" {...field('telephone')} type="tel" autoComplete="tel" placeholder="Votre numéro de téléphone" />
        <PasswordField label="Mot de passe *" name="motDePasse" placeholder="Créez un mot de passe" error={errors.motDePasse} hint="8 caractères minimum, une majuscule et un chiffre." />
        <PasswordField label="Confirmer le mot de passe *" name="confirmation" placeholder="Saisissez à nouveau votre mot de passe" error={errors.confirmation} />
        <div className="flex flex-col gap-4 text-[12px] leading-[18px] text-muted">
          <Checkbox name="conditions" aria-invalid={!!errors.conditions}>
            J’accepte les conditions générales et la politique de confidentialité. *
          </Checkbox>
          {errors.conditions && <p className="text-danger">{errors.conditions}</p>}
          <Checkbox name="offres">Je souhaite recevoir les offres et actualités de KOUTSING SHOP. (Facultatif)</Checkbox>
        </div>
        <button type="submit" className={button('primary', 'h-[49px] text-[14px]')}>
          Créer mon compte&nbsp; →
        </button>
        <p className="text-center text-[12px] leading-[18px] text-muted">Vos données sont protégées et restent confidentielles.</p>
        <hr className="border-line" />
        <div className="flex flex-col gap-3">
          <p className="text-[15px] leading-[23px] font-semibold">Vous avez déjà un compte ?</p>
          <Link to="/connexion" className={button('secondary', 'h-[51px] text-[14px]')}>
            Me connecter&nbsp; →
          </Link>
        </div>
      </form>
    </AuthLayout>
  )
}
