import { useT } from '../i18n'

const STEPS = ['steps.cart', 'steps.delivery', 'steps.confirmation']
const widths = ['sm:w-[240px]', 'sm:w-[240px]', '']

export default function Steps({ current }: { current: 1 | 2 | 3 }) {
  const { t } = useT()
  return (
    <ol className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] sm:gap-0">
      {STEPS.map((label, i) => {
        const step = i + 1
        const reached = step <= current
        return (
          <li key={label} aria-current={step === current ? 'step' : undefined} className={`flex items-center ${widths[i]}`}>
            <span
              className={`flex size-[25px] shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${reached ? 'bg-ink text-white' : 'bg-[#e4e8ec] text-muted'}`}
            >
              {step < current ? '✓' : step}
            </span>
            <span className={`ml-3 whitespace-nowrap ${step === current ? 'font-semibold' : 'text-muted'}`}>{t(label)}</span>
            {step < 3 && <span aria-hidden className="mr-[14px] ml-auto hidden h-px w-[52px] bg-line sm:block" />}
          </li>
        )
      })}
    </ol>
  )
}
