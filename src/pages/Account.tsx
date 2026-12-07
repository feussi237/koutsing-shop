import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Field, button, card, container } from '../components/ui'
import { formatPrice } from '../lib/format'

const SECTIONS = [
  { label: 'Mes informations', target: 'informations' },
  { label: 'Mes commandes', target: 'commandes' },
  { label: 'Mes véhicules', target: 'vehicules' },
  { label: 'Mes adresses', target: 'adresses' },
  { label: 'Sécurité', target: 'securite' },
]

type Status = { ok: boolean; text: string } | null

const Message = ({ status }: { status: Status }) => (
  <p role="status" className={`text-[12px] empty:hidden ${status?.ok ? 'text-success' : 'text-danger'}`}>
    {status?.text}
  </p>
)

export default function Account() {
  const navigate = useNavigate()
  const [active, setActive] = useState('informations')
  const [name, setName] = useState('Thomas Martin')
  const [profile, setProfile] = useState<Status>(null)
  const [password, setPassword] = useState<Status>(null)
  const [orderOpen, setOrderOpen] = useState(false)

  const saveProfile = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    setName(String(data.get('nom')).trim())
    setProfile({ ok: true, text: '✓ Modifications enregistrées (démonstration).' })
  }

  const savePassword = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    const next = String(data.get('nouveau'))
    if (!data.get('actuel')) return setPassword({ ok: false, text: 'Saisissez votre mot de passe actuel.' })
    if (next.length < 8) return setPassword({ ok: false, text: 'Le nouveau mot de passe doit contenir 8 caractères minimum.' })
    if (next !== data.get('confirmation')) return setPassword({ ok: false, text: 'Les mots de passe ne correspondent pas.' })
    form.reset()
    setPassword({ ok: true, text: '✓ Mot de passe mis à jour (démonstration).' })
  }

  const go = (target: string) => {
    setActive(target)
    document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className={`${container} pt-[33px] pb-[61px]`}>
      <h1 className="text-[32px] font-bold">Bonjour {name.split(' ')[0] || 'à vous'},</h1>
      <p className="mt-[9px] text-[14px] text-muted">Un espace pour vous. Et pour votre voiture.</p>

      <div className="mt-9 grid items-start gap-6 md:grid-cols-[240px_minmax(0,1fr)] xl:gap-x-7">
        <nav aria-label="Navigation du compte" className={`${card} p-[13px] pt-4 md:h-[365px]`}>
          <ul className="flex flex-col gap-[9px]">
            {SECTIONS.map((s) => (
              <li key={s.target}>
                <button
                  type="button"
                  aria-current={active === s.target}
                  onClick={() => go(s.target)}
                  className={`h-10 w-full rounded-[4px] px-[14px] text-left text-[13px] ${active === s.target ? 'bg-accent-bg font-semibold text-accent' : 'hover:bg-soft'}`}
                >
                  {s.label}
                </button>
              </li>
            ))}
          </ul>
          <hr className="mx-[7px] mt-[25px] border-line" />
          <button type="button" onClick={() => navigate('/connexion')} className="mt-[22px] px-[14px] text-[13px] font-medium text-muted">
            ↪&nbsp; Me déconnecter
          </button>
        </nav>

        <div className="flex min-w-0 flex-col gap-6">
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,648fr)_372px]">
            <form id="informations" onSubmit={saveProfile} className={`${card} p-[23px] pb-[12px] xl:min-h-[391px]`}>
              <h2 className="text-[21px] font-bold">Mes informations personnelles</h2>
              <p className="mt-[11px] text-[12px] text-muted">Gardez vos coordonnées à jour pour faciliter vos achats.</p>
              <div className="mt-[29px] grid gap-x-[26px] gap-y-[21px] sm:grid-cols-2" onChange={() => setProfile(null)}>
                <Field label="Nom complet" name="nom" defaultValue="Thomas Martin" required wrapperClass="sm:col-span-2" />
                <Field label="Adresse e-mail" name="email" type="email" defaultValue="thomas.martin@email.fr" required />
                <Field label="Téléphone" name="telephone" type="tel" defaultValue="06 12 34 56 78" required />
              </div>
              <button type="submit" className={button('primary', 'mt-[38px] h-[46px] w-full max-w-[295px] text-[13px]')}>
                Enregistrer les modifications
              </button>
              <p className="mt-[17px] text-[11px] text-muted">Membre depuis novembre 2026</p>
              <Message status={profile} />
            </form>

            <div className="flex flex-col gap-[21px]">
              <section id="vehicules" className="rounded-[6px] bg-ink p-6 text-white xl:h-[244px]">
                <p className="text-[10px] font-bold tracking-[1.5px] text-[#b6c2ce]">MON GARAGE</p>
                <h2 className="mt-5 text-[25px] font-bold">Peugeot 308 II</h2>
                <p className="mt-[10px] text-[13px] text-[#cbd4de]">1.6 BlueHDi 120 · 2017</p>
                <p className="mt-[21px] text-[12px] font-medium text-[#b0d6bd]">✓&nbsp; Véhicule par défaut</p>
                <Link to="/" className={button('dark', 'mt-[30px] h-[46px] w-full text-[13px]')}>
                  Modifier mon véhicule&nbsp; →
                </Link>
              </section>
              <section className={`${card} px-[23px] pt-5 pb-[22px]`}>
                <h2 className="text-[17px] font-semibold">Un expert à vos côtés</h2>
                <p className="mt-[13px] text-[11px] text-muted">Un doute sur une pièce ou une commande ?</p>
                <a href="tel:0184802020" className="mt-4 inline-block text-[12px] font-semibold text-accent">
                  Contactez-nous&nbsp; →
                </a>
              </section>
            </div>
          </div>

          <p id="adresses" className={`${active === 'adresses' ? '' : 'hidden'} ${card} p-[23px] text-[13px] text-muted`}>
            La gestion des adresses ne figure pas encore dans la maquette.
          </p>

          <form id="securite" noValidate onSubmit={savePassword} onChange={() => setPassword(null)} className={`${card} p-[23px] pb-4`}>
            <h2 className="text-[20px] font-bold">Changer mon mot de passe</h2>
            <div className="mt-5 grid gap-x-[25px] gap-y-4 lg:grid-cols-[314fr_314fr_318fr]">
              <Field label="Mot de passe actuel" name="actuel" type="password" autoComplete="current-password" placeholder="••••••••••••" />
              <Field label="Nouveau mot de passe" name="nouveau" type="password" autoComplete="new-password" placeholder="8 caractères minimum" />
              <Field label="Confirmer le mot de passe" name="confirmation" type="password" autoComplete="new-password" placeholder="Répétez le mot de passe" />
            </div>
            <div className="mt-[13px] flex flex-wrap items-center gap-4">
              <button type="submit" className={button('primary', 'h-[46px] w-[184px] text-[13px]')}>
                Mettre à jour
              </button>
              <Message status={password} />
            </div>
          </form>

          <section id="commandes" className={`${card} px-[23px] pt-[21px] pb-[26px] lg:min-h-[153px]`}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[19px] font-semibold">Ma dernière commande</h2>
              <button type="button" onClick={() => setOrderOpen(true)} className="pr-[5px] text-[12px] font-medium text-accent">
                Tout voir&nbsp; →
              </button>
            </div>
            <div className="mt-[18px] flex flex-wrap items-center gap-4 border-t border-line pt-[18px] xl:grid xl:grid-cols-[240px_251px_223px_165px_1fr] xl:gap-0">
              <p className="text-[13px] font-semibold">N° AU-261118-042</p>
              <p className="text-[12px] text-muted">18 novembre 2026</p>
              <p className="w-[122px] rounded-[4px] bg-warn-bg px-[10px] py-[6px] text-[11px] font-medium text-warn">En préparation</p>
              <p className="text-[15px] font-semibold">{formatPrice(84422)}</p>
              <button type="button" aria-expanded={orderOpen} onClick={() => setOrderOpen(!orderOpen)} className="text-left text-[12px]">
                Voir le détail&nbsp; →
              </button>
            </div>
            {orderOpen && (
              <ul className="mt-4 space-y-2 border-t border-line pt-4 text-[12px] text-muted">
                <li>Jeu de 2 disques Bosch × 1 — {formatPrice(58971)}</li>
                <li>Plaquettes Brembo × 1 — {formatPrice(25451)}</li>
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
