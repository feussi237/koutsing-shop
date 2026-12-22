import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router'
import Footer from './Footer'
import Header from './Header'
import { PageLoader } from './Loaders'
import WhatsAppButton from './WhatsAppButton'

export default function Layout() {
  const { search } = useLocation()
  return (
    <div className="flex min-h-screen flex-col">
      {/* La clé resynchronise le champ de recherche avec l'URL */}
      <Header key={search} />
      <main className="flex-1">
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  )
}
