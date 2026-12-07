import { container } from './ui'

export default function Footer() {
  return (
    <footer className="bg-ink text-footer">
      <div className={`${container} pt-[33px] pb-5 lg:h-[198px] lg:pb-0`}>
        <div className="grid gap-8 lg:h-[110px] lg:grid-cols-3 lg:gap-0 xl:grid-cols-[441px_464px_1fr]">
          <div>
            <p className="text-[24px] font-bold text-white">KOUTSING SHOP</p>
            <p className="mt-[18px] text-[13px]">La bonne pièce. Le bon conseil.</p>
          </div>
          <div className="pt-0.5">
            <h2 className="text-[14px] font-semibold text-white">À votre service</h2>
            <ul className="mt-[13px] grid w-fit grid-cols-[auto_auto] gap-x-[18px] text-[12px] leading-[25px]">
              {['Nous contacter', 'Livraison & retours', 'Aide & FAQ', 'Suivre ma commande'].map((label) => (
                <li key={label}>
                  <a href="#" onClick={(e) => e.preventDefault()} className="hover:text-white">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="pt-0.5">
            <h2 className="text-[14px] font-semibold text-white">Acheter en confiance</h2>
            <div className="mt-[13px] text-[12px] leading-[25px]">
              <p>
                Paiement sécurisé <span className="mx-3">•</span> MoMo / Mobile Money
              </p>
              <p>
                Lun. – ven. : 9 h – 18 h <span className="mx-1">•</span> 01 84 80 20 20
              </p>
            </div>
          </div>
        </div>
        <div className="mt-6 flex flex-col gap-3 border-t border-[#36414d] pt-5 text-[11px] text-[#aeb8c2] lg:mt-0 lg:flex-row lg:justify-between">
          <p>© 2026 Koutsing shop. Tous droits réservés.</p>
          <ul className="flex flex-wrap gap-x-[18px] gap-y-2 lg:pr-[14px]">
            {['Conditions générales', 'Confidentialité', 'Mentions légales'].map((label) => (
              <li key={label}>
                <a href="#" onClick={(e) => e.preventDefault()} className="hover:text-white">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  )
}
