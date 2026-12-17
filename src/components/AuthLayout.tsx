import type { ReactNode } from 'react'
import { useSettings } from '../context/SettingsContext'
import { useT } from '../i18n'
import { Breadcrumb, container } from './ui'

type Props = {
  crumb: string
  title: string
  subtitle: string
  eyebrow: string
  headline: [string, string]
  intro: string
  benefits: { title: string; text: string }[]
  note?: string
  help: { title: string; text: string }
  children: ReactNode
}

export default function AuthLayout(p: Props) {
  const { t } = useT()
  const { settings } = useSettings()
  return (
    <div className={`${container} flex flex-col gap-7 pt-8 pb-16`}>
      <Breadcrumb items={[{ label: t('cat.home'), to: '/' }, { label: t('header.account'), to: '/compte' }, { label: p.crumb }]} />
      <div>
        <h1 className="text-[28px] leading-tight font-bold sm:text-[36px] sm:leading-[54px]">{p.title}</h1>
        <p className="mt-2 text-[15px] leading-[23px] text-muted">{p.subtitle}</p>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[608fr_672fr]">
        <aside className="order-last flex flex-col gap-7 rounded-[7px] bg-ink p-6 text-footer sm:p-10 lg:order-none">
          <p className="text-[12px] leading-[18px] font-semibold">{p.eyebrow}</p>
          <h2 className="text-[28px] leading-[1.5] font-bold text-white sm:text-[34px]">
            {p.headline[0]}
            <br />
            {p.headline[1]}
          </h2>
          <p className="text-[15px] leading-[23px]">{p.intro}</p>
          <hr className="border-[#374552]" />
          <ol className="flex flex-col gap-7">
            {p.benefits.map((b, i) => (
              <li key={b.title}>
                <p className="text-[16px] leading-6 font-semibold text-white">
                  <span className="mr-[13px]">0{i + 1}</span>
                  {b.title}
                </p>
                <p className="mt-[6px] text-[14px] leading-[21px]">{b.text}</p>
              </li>
            ))}
          </ol>
          {p.note && (
            <>
              <hr className="border-[#374552]" />
              <p className="text-[14px] leading-[21px] font-semibold text-white">{p.note}</p>
            </>
          )}
        </aside>
        <div className="rounded-[7px] border border-line bg-white p-6 sm:p-10">{p.children}</div>
      </div>

      <div className="flex flex-col gap-4 rounded-[7px] border border-line bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[16px] leading-6 font-semibold">{p.help.title}</p>
          <p className="mt-1 text-[13px] leading-5 text-muted">{p.help.text}</p>
        </div>
        {settings.contact_phone && (
          <a href={`tel:${settings.contact_phone.replace(/\s/g, '')}`} className="text-[14px] font-semibold text-accent sm:w-[255px]">
            {t('auth.contactSupport')}&nbsp; →
          </a>
        )}
      </div>
    </div>
  )
}
