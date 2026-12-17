import { Link } from 'react-router'
import { button, container } from '../components/ui'
import { useT } from '../i18n'

export default function NotFound() {
  const { t } = useT()
  return (
    <div className={`${container} py-24 text-center`}>
      <h1 className="text-[32px] font-bold">{t('nf.title')}</h1>
      <p className="mt-3 text-muted">{t('nf.text')}</p>
      <Link to="/" className={button('primary', 'mt-6 h-12 px-6 text-[14px]')}>
        {t('checkout.backToCatalogue')}
      </Link>
    </div>
  )
}
