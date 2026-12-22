import { lazy, Suspense, useEffect, type ComponentType } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import Layout from './components/Layout'
import { busy } from './lib/busy'
import { PageLoader, TopProgress } from './components/Loaders'
/** React.lazy + barre de chargement du haut de page pendant le téléchargement du module
 *  (react-router garde l'ancienne page affichée pendant ce temps, le Suspense n'apparaît donc pas). */
function lazyPage<T extends ComponentType<any>>(factory: () => Promise<{ default: T }>) {
  return lazy(() => {
    busy.begin()
    return factory().finally(() => busy.end())
  })
}

const Account = lazyPage(() => import('./pages/Account'))
const AdminApp = lazyPage(() => import('./admin/AdminApp'))
const Cart = lazyPage(() => import('./pages/Cart'))
import Catalogue from './pages/Catalogue'
const Checkout = lazyPage(() => import('./pages/Checkout'))
const Login = lazyPage(() => import('./pages/Login'))
const NotFound = lazyPage(() => import('./pages/NotFound'))
const PartRequest = lazyPage(() => import('./pages/PartRequest'))
const ForgotPassword = lazyPage(() => import('./pages/PasswordReset').then((m) => ({ default: m.ForgotPassword })))
const ResetPassword = lazyPage(() => import('./pages/PasswordReset').then((m) => ({ default: m.ResetPassword })))
const Product = lazyPage(() => import('./pages/Product'))
const Register = lazyPage(() => import('./pages/Register'))
const Reviews = lazyPage(() => import('./pages/Reviews'))

export default function App() {
  const { pathname } = useLocation()
  // Les accolades sont nécessaires : un effet ne doit rien renvoyer, or scrollTo() renvoie une Promise sur certains navigateurs
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <>
    <TopProgress />
    <Suspense fallback={<PageLoader fullscreen />}>
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Catalogue />} />
        <Route path="produit/:id" element={<Product />} />
        <Route path="produit/:id/avis" element={<Reviews />} />
        <Route path="panier" element={<Cart />} />
        <Route path="commande" element={<Checkout />} />
        <Route path="compte" element={<Account />} />
        <Route path="connexion" element={<Login />} />
        <Route path="inscription" element={<Register />} />
        <Route path="mot-de-passe-oublie" element={<ForgotPassword />} />
        <Route path="reinitialiser-mot-de-passe" element={<ResetPassword />} />
        <Route path="demande-piece" element={<PartRequest />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="admin/*" element={<AdminApp />} />
    </Routes>
    </Suspense>
    </>
  )
}
