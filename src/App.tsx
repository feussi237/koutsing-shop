import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import Layout from './components/Layout'
import Account from './pages/Account'
import AdminApp from './admin/AdminApp'
import Cart from './pages/Cart'
import Catalogue from './pages/Catalogue'
import Checkout from './pages/Checkout'
import Login from './pages/Login'
import NotFound from './pages/NotFound'
import PartRequest from './pages/PartRequest'
import { ForgotPassword, ResetPassword } from './pages/PasswordReset'
import Product from './pages/Product'
import Register from './pages/Register'
import Reviews from './pages/Reviews'

export default function App() {
  const { pathname } = useLocation()
  // Les accolades sont nécessaires : un effet ne doit rien renvoyer, or scrollTo() renvoie une Promise sur certains navigateurs
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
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
  )
}
