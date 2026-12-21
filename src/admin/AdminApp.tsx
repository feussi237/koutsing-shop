import { NavLink, Navigate, Route, Routes, Link } from 'react-router'
import { useAuth } from '../context/AuthContext'
import { useT } from '../i18n'
import Catalog from './Catalog'
import Customers from './Customers'
import Dashboard from './Dashboard'
import Inventory from './Inventory'
import Orders from './Orders'
import Products from './Products'
import Reports from './Reports'
import Requests from './Requests'
import SettingsPage from './SettingsPage'
import { useL } from './shared'

export default function AdminApp() {
  const { user, loading, logout } = useAuth()
  const { lang, setLang } = useT()
  const l = useL()
  if (loading) return null
  // Le contrôle réel est fait par l'API (403 pour un non-administrateur) ; ceci évite d'afficher une page vide.
  if (!user) return <Navigate to="/connexion?next=/admin" replace />
  if (user.role !== 'admin') return <Navigate to="/" replace />

  const menu = [
    ['', l('Vue d’ensemble', 'Overview')],
    ['produits', l('Produits', 'Products')],
    ['catalogue', l('Catégories, marques, véhicules', 'Categories, brands, vehicles')],
    ['stock', l('Stock & alertes', 'Stock & alerts')],
    ['commandes', l('Commandes & livraisons', 'Orders & deliveries')],
    ['clients', l('Clients', 'Customers')],
    ['demandes', l('Demandes de pièces', 'Part requests')],
    ['rapports', l('Rapports', 'Reports')],
    ['parametres', l('Paramètres & notifications', 'Settings & notifications')],
  ] as const

  return (
    <div className="min-h-screen bg-canvas md:grid md:grid-cols-[250px_minmax(0,1fr)]">
      <aside className="flex flex-col border-b border-line bg-ink p-4 text-footer md:sticky md:top-0 md:h-screen md:self-start md:overflow-y-auto md:border-r md:border-b-0">
        <p className="text-[18px] font-bold text-white">KOUTSING SHOP</p>
        <p className="text-[11px]">{l('Administration', 'Administration')}</p>
        <nav aria-label="Administration" className="mt-4 flex gap-1 overflow-x-auto md:flex-col">
          {menu.map(([to, label]) => (
            <NavLink key={to} to={`/admin/${to}`} end={to === ''} className={({ isActive }) => `rounded-[4px] px-3 py-2 text-[13px] whitespace-nowrap ${isActive ? 'bg-accent font-semibold text-white' : 'hover:bg-[#2b3540]'}`}>{label}</NavLink>
          ))}
        </nav>
        <div className="mt-6 flex flex-wrap items-center gap-3 pb-2 text-[12px] md:mt-auto md:pt-6">
          <Link to="/" className="underline">{l('Voir la boutique', 'View shop')}</Link>
          <select aria-label="Langue" value={lang} onChange={(e) => setLang(e.target.value as 'fr' | 'en')} className="rounded bg-white px-1 text-ink"><option value="fr">FR</option><option value="en">EN</option></select>
          <button type="button" onClick={() => void logout()} className="underline">{l('Déconnexion', 'Sign out')}</button>
        </div>
      </aside>
      <main className="min-w-0 p-4 sm:p-8">
        <Routes>
          <Route index element={<Dashboard />} />
          <Route path="produits" element={<Products />} />
          <Route path="catalogue" element={<Catalog />} />
          <Route path="stock" element={<Inventory />} />
          <Route path="commandes" element={<Orders />} />
          <Route path="clients" element={<Customers />} />
          <Route path="demandes" element={<Requests />} />
          <Route path="rapports" element={<Reports />} />
          <Route path="parametres" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </main>
    </div>
  )
}
