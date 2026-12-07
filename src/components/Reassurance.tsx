import { Icon } from './Asset'
import { container } from './ui'

const ITEMS = [
  { icon: 'truck', title: 'Livraison rapide', text: 'Expédition sous 24 h' },
  { icon: 'shield', title: 'Qualité garantie', text: 'Des marques de confiance' },
  { icon: 'return', title: 'Retours sous 30 jours', text: 'Achetez l’esprit tranquille' },
  { icon: 'support', title: 'Un conseil d’expert', text: 'Une équipe à votre écoute' },
]

export default function Reassurance() {
  return (
    <section aria-label="Nos engagements" className="bg-white">
      <ul className={`${container} grid gap-6 py-8 sm:grid-cols-2 lg:h-[114px] lg:grid-cols-4 xl:grid-cols-[335px_335px_335px_1fr] lg:gap-0 lg:py-0 lg:pt-[35px]`}>
        {ITEMS.map((item) => (
          <li key={item.title} className="flex items-start gap-[17px]">
            <span className="mt-[7px]">
              <Icon name={item.icon} size={27} />
            </span>
            <span>
              <span className="block text-[14px] font-semibold">{item.title}</span>
              <span className="mt-[7px] block text-[12px] text-muted">{item.text}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
