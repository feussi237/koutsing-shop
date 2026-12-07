import { Link } from 'react-router'
import { button, container } from '../components/ui'

export default function NotFound() {
  return (
    <div className={`${container} py-24 text-center`}>
      <h1 className="text-[32px] font-bold">Page introuvable</h1>
      <p className="mt-3 text-muted">La page demandée n’existe pas.</p>
      <Link to="/" className={button('primary', 'mt-6 h-12 px-6 text-[14px]')}>
        Retour au catalogue
      </Link>
    </div>
  )
}
