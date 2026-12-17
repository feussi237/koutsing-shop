import { useT } from '../i18n'
import { Icon } from './Asset'
import { container } from './ui'

const ITEMS = [
  { icon: 'truck', title: 'reassure.fast', text: 'reassure.fastText' },
  { icon: 'shield', title: 'reassure.quality', text: 'reassure.qualityText' },
  { icon: 'return', title: 'reassure.returns', text: 'reassure.returnsText' },
  { icon: 'support', title: 'reassure.expert', text: 'reassure.expertText' },
]

export default function Reassurance() {
  const { t } = useT()
  return (
    <section aria-label={t('reassure.aria')} className="bg-white">
      <ul className={`${container} grid gap-6 py-8 sm:grid-cols-2 lg:h-[114px] lg:grid-cols-4 xl:grid-cols-[335px_335px_335px_1fr] lg:gap-0 lg:py-0 lg:pt-[35px]`}>
        {ITEMS.map((item) => (
          <li key={t(item.title)} className="flex items-start gap-[17px]">
            <span className="mt-[7px]">
              <Icon name={item.icon} size={27} />
            </span>
            <span>
              <span className="block text-[14px] font-semibold">{t(item.title)}</span>
              <span className="mt-[7px] block text-[12px] text-muted">{t(item.text)}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
