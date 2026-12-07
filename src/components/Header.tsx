import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useCart } from '../context/CartContext'
import { CATEGORIES } from '../data/catalog'
import { formatPrice, plural } from '../lib/format'
import { Icon } from './Asset'
import { container } from './ui'

const navWidths = ['xl:w-[129px]', 'xl:w-[103px]', 'xl:w-[115px]', 'xl:w-[147px]', 'xl:w-[129px]', '']

export default function Header() {
  const { total, count } = useCart()
  const [params] = useSearchParams()
  const [query, setQuery] = useState(params.get('q') ?? '')
  const navigate = useNavigate()

  const search = (e: FormEvent) => {
    e.preventDefault()
    navigate(query.trim() ? `/?q=${encodeURIComponent(query.trim())}` : '/')
  }

  return (
    <header className="bg-white">
      <div className="h-7 bg-ink text-[11px] text-[#dce1e7]">
        <div className={`${container} flex h-full items-center justify-between`}>
          <p className="font-medium">Des pièces fiables. Des trajets sereins.</p>
          <p className="hidden sm:block xl:pr-[151px]">Livraison offerte dès {formatPrice(50000)}</p>
        </div>
      </div>

      <div className={`${container} flex flex-wrap items-center gap-y-3 py-3 lg:h-[92px] lg:flex-nowrap lg:py-0`}>
        <Link to="/" className="mr-auto shrink-0 lg:-mt-[6px] lg:mr-0 lg:w-[326px]">
          <span className="block text-[22px] font-bold whitespace-nowrap sm:text-[37px] lg:text-[30px] xl:text-[37px]">
            KOUTSING SHOP
          </span>
          <span className="block pl-0.5 text-[8px] font-semibold text-muted">LES PIÈCES, EN CONFIANCE.</span>
        </Link>

        <form
          role="search"
          onSubmit={search}
          className="order-last flex h-12 w-full items-center gap-[14px] rounded-[6px] bg-soft px-4 lg:order-none lg:-mt-[14px] lg:w-auto lg:max-w-[571px] lg:flex-1"
        >
          <button type="submit" aria-label="Rechercher">
            <Icon name="search" size={22} />
          </button>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Pièce, référence OEM, marque ou modèle…"
            aria-label="Recherche par nom, référence ou véhicule"
            className="h-full min-w-0 flex-1 bg-transparent text-[14px] placeholder:text-muted focus:outline-none"
          />
        </form>

        <Link to="/connexion" className="mr-5 flex items-center gap-[11px] text-[13px] font-medium lg:mr-0 lg:ml-[31px] lg:w-[200px]">
          <Icon name="user" size={22} />
          <span className="sr-only sm:not-sr-only">Mon compte</span>
        </Link>

        <Link to="/panier" className="flex items-center gap-[11px] lg:w-[185px]">
          <Icon name="cart" size={22} />
          <span>
            <span className="block text-[13px] font-medium">Panier</span>
            <span className="mt-[5px] hidden text-[11px] whitespace-nowrap text-muted sm:block">
              {formatPrice(total)} · {plural(count, 'article')}
            </span>
          </span>
        </Link>
      </div>

      <nav aria-label="Navigation des catégories" className="h-12 border border-[#e4e7eb] text-[13px] font-medium">
        <ul className={`${container} flex h-full items-center gap-8 overflow-x-auto whitespace-nowrap xl:gap-0`}>
          <li className="font-semibold xl:w-[240px]">
            <Link to="/" className="flex gap-3">
              <span aria-hidden>☰</span>Toutes les pièces
            </Link>
          </li>
          {CATEGORIES.map((category, i) => (
            <li key={category} className={navWidths[i]}>
              <Link to={`/?categorie=${encodeURIComponent(category)}`} className="hover:text-accent">
                {category}
              </Link>
            </li>
          ))}
          <li className="ml-auto xl:pr-[31px]">
            <Link to="/?offres=1" className="font-semibold text-accent">
              Nos offres&nbsp; ↗
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  )
}
