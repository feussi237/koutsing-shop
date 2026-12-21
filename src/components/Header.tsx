import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useSettings } from '../context/SettingsContext'
import { useT, type Lang } from '../i18n'
import { api } from '../lib/api'
import { formatPrice } from '../lib/format'
import { Icon } from './Asset'
import { container } from './ui'

type Category = { id: number; name: string; slug: string }

function LanguageSwitcher() {
  const { lang, setLang, t } = useT()
  const { languages } = useSettings()
  const options = languages.length ? languages.filter((l) => l.code === 'fr' || l.code === 'en') : [{ code: 'fr', name: 'Français' }, { code: 'en', name: 'English' }]
  if (options.length < 2) return null
  return (
    <label className="flex items-center text-[12px] font-medium">
      <span className="sr-only">{t('header.language')}</span>
      <select value={lang} onChange={(e) => setLang(e.target.value as Lang)} className="rounded-[4px] border border-line bg-white px-2 py-1 text-[12px]">
        {options.map((l) => (
          <option key={l.code} value={l.code}>
            {l.code.toUpperCase()}
          </option>
        ))}
      </select>
    </label>
  )
}

export default function Header() {
  const { total, count } = useCart()
  const { user, logout } = useAuth()
  const { settings } = useSettings()
  const { t } = useT()
  const [params] = useSearchParams()
  const location = useLocation()
  const [query, setQuery] = useState(params.get('q') ?? '')
  const [categories, setCategories] = useState<Category[]>([])
  const [unread, setUnread] = useState(0)
  const navigate = useNavigate()

  useEffect(() => {
    api<{ data: Category[] }>('/categories').then((r) => setCategories(r.data)).catch(() => {})
  }, [])

  // Pastille de notifications non lues (rechargée à chaque changement de page)
  useEffect(() => {
    if (!user) return setUnread(0)
    api<{ unread_count: number }>('/notifications', { query: { per_page: 1 } }).then((r) => setUnread(r.unread_count)).catch(() => {})
  }, [user, location.pathname])

  const search = (e: FormEvent) => {
    e.preventDefault()
    navigate(query.trim() ? `/?q=${encodeURIComponent(query.trim())}` : '/')
  }

  return (
    <header className="bg-white">
      <div className="h-7 bg-ink text-[11px] text-[#dce1e7]">
        <div className={`${container} flex h-full items-center justify-between`}>
          <p className="font-medium">{t('header.tagline')}</p>
          <div className="flex items-center gap-4">
            <p className="hidden sm:block">{t('header.freeShipping', { amount: formatPrice(settings.free_shipping_from) })}</p>
            <div className="text-ink">
              <LanguageSwitcher />
            </div>
          </div>
        </div>
      </div>

      <div className={`${container} flex flex-wrap items-center gap-y-3 py-3 lg:h-[92px] lg:flex-nowrap lg:py-0`}>
        <Link to="/" className="mr-auto shrink-0 lg:-mt-[6px] lg:mr-0 lg:w-[326px]">
          <span className="block text-[22px] font-bold whitespace-nowrap sm:text-[37px] lg:text-[30px] xl:text-[37px]">{settings.shop_name}</span>
          <span className="block pl-0.5 text-[8px] font-semibold text-muted">{t('header.slogan')}</span>
        </Link>

        <form role="search" onSubmit={search} className="order-last flex h-12 w-full items-center gap-[14px] rounded-[6px] bg-soft px-4 lg:order-none lg:-mt-[14px] lg:w-auto lg:max-w-[571px] lg:flex-1">
          <button type="submit" aria-label={t('common.search')}>
            <Icon name="search" size={22} />
          </button>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('header.searchPlaceholder')}
            aria-label={t('header.searchAria')}
            className="h-full min-w-0 flex-1 bg-transparent text-[14px] placeholder:text-muted focus:outline-none"
          />
        </form>

        <div className="mr-5 flex shrink-0 items-center gap-4 lg:mr-0 lg:ml-[31px]">
          <Link to={user ? (user.role === 'admin' ? '/admin' : '/compte') : '/connexion'} className="flex items-center gap-[11px] text-[13px] font-medium whitespace-nowrap">
            <Icon name="user" size={22} />
            <span className="sr-only max-w-[110px] truncate sm:not-sr-only">{user ? user.name.split(' ')[0] : t('header.login')}</span>
          </Link>
          {user && (
            <Link to="/compte?tab=notifications" aria-label={t('header.notifications')} className="relative text-[18px]">
              <span aria-hidden>🔔</span>
              {unread > 0 && <span className="absolute -top-2 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">{unread}</span>}
            </Link>
          )}
          {user && (
            <button type="button" onClick={() => void logout().then(() => navigate('/'))} className="text-[12px] whitespace-nowrap text-muted hover:text-ink">
              {t('header.logout')}
            </button>
          )}
        </div>

        <Link to="/panier" className="flex shrink-0 items-center gap-[11px] lg:ml-6">
          <Icon name="cart" size={22} />
          <span>
            <span className="block text-[13px] font-medium">{t('header.cart')}</span>
            <span className="mt-[5px] hidden text-[11px] whitespace-nowrap text-muted sm:block lg:hidden xl:block">
              {formatPrice(total)} · {t(count > 1 ? 'common.articles' : 'common.article', { n: count })}
            </span>
          </span>
        </Link>
      </div>

      <nav aria-label="Navigation" className="h-12 border border-[#e4e7eb] text-[13px] font-medium">
        <ul className={`${container} flex h-full items-center gap-8 overflow-x-auto whitespace-nowrap`}>
          <li className="font-semibold">
            <Link to="/" className="flex gap-3">
              <span aria-hidden>☰</span>
              {t('header.allParts')}
            </Link>
          </li>
          {categories.map((c) => (
            <li key={c.id}>
              <Link to={`/?categorie=${encodeURIComponent(c.slug)}`} className="hover:text-accent">
                {c.name}
              </Link>
            </li>
          ))}
          <li className="ml-auto flex gap-6">
            <Link to="/demande-piece" className="hover:text-accent">
              {t('header.requestPart')}
            </Link>
            <Link to="/?offres=1" className="font-semibold text-accent">
              {t('header.offers')}&nbsp; ↗
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  )
}
