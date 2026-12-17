import { Link } from 'react-router'
import { useSettings } from '../context/SettingsContext'
import { useT } from '../i18n'
import { container } from './ui'

export default function Footer() {
  const { settings } = useSettings()
  const { t } = useT()
  return (
    <footer className="bg-ink text-footer">
      <div className={`${container} pt-[33px] pb-5 lg:h-[198px] lg:pb-0`}>
        <div className="grid gap-8 lg:h-[110px] lg:grid-cols-3 lg:gap-0 xl:grid-cols-[441px_464px_1fr]">
          <div>
            <p className="text-[24px] font-bold text-white">{settings.shop_name}</p>
            <p className="mt-[18px] text-[13px]">{t('footer.motto')}</p>
          </div>
          <div className="pt-0.5">
            <h2 className="text-[14px] font-semibold text-white">{t('footer.service')}</h2>
            <ul className="mt-[13px] grid w-fit grid-cols-[auto_auto] gap-x-[18px] text-[12px] leading-[25px]">
              <li>
                <Link to="/demande-piece" className="hover:text-white">{t('footer.requestPart')}</Link>
              </li>
              <li>
                <Link to="/compte?tab=orders" className="hover:text-white">{t('footer.trackOrder')}</Link>
              </li>
              {settings.whatsapp_number && (
                <li>
                  <a href={`https://wa.me/${settings.whatsapp_number}`} target="_blank" rel="noreferrer" className="hover:text-white">WhatsApp</a>
                </li>
              )}
              {settings.contact_email && (
                <li>
                  <a href={`mailto:${settings.contact_email}`} className="hover:text-white">{t('footer.contact')}</a>
                </li>
              )}
            </ul>
          </div>
          <div className="pt-0.5">
            <h2 className="text-[14px] font-semibold text-white">{t('footer.trust')}</h2>
            <div className="mt-[13px] text-[12px] leading-[25px]">
              <p>
                {t('footer.securePay')} <span className="mx-3">•</span> MoMo / Mobile Money
              </p>
              <p>
                {t('footer.hours')} {settings.contact_phone && <><span className="mx-1">•</span> {settings.contact_phone}</>}
              </p>
            </div>
          </div>
        </div>
        <div className="mt-6 flex flex-col gap-3 border-t border-[#36414d] pt-5 text-[11px] text-[#aeb8c2] lg:mt-0 lg:flex-row lg:justify-between">
          <p>© {new Date().getFullYear()} {settings.shop_name}. {t('footer.rights')}</p>
          <ul className="flex flex-wrap gap-x-[18px] gap-y-2 lg:pr-[14px]">
            {['footer.terms', 'footer.privacy', 'footer.legal'].map((key) => (
              <li key={key}>
                <a href="#" onClick={(e) => e.preventDefault()} className="hover:text-white">
                  {t(key)}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  )
}
