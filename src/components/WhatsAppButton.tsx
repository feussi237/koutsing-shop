import { useSettings } from '../context/SettingsContext'
import { useT } from '../i18n'

/** Bouton flottant : le numéro vient des paramètres du site (modifiable par l'administrateur). */
export default function WhatsAppButton() {
  const { settings } = useSettings()
  const { t } = useT()
  if (!/^\d{8,15}$/.test(settings.whatsapp_number)) return null
  const href = `https://wa.me/${settings.whatsapp_number}?text=${encodeURIComponent(t('whatsapp.message'))}`
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={t('whatsapp.label')}
      className="fixed right-4 bottom-4 z-50 flex h-14 items-center gap-2 rounded-full bg-[#25d366] px-5 text-[14px] font-semibold text-white shadow-lg hover:bg-[#1ebe5b]"
    >
      <svg viewBox="0 0 24 24" className="size-6 fill-current" aria-hidden>
        <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2Zm0 18.15a8.2 8.2 0 0 1-4.18-1.14l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 1 1 6.97 3.85Zm4.5-6.14c-.25-.12-1.46-.72-1.68-.8-.23-.08-.39-.12-.56.12-.16.25-.64.8-.78.97-.14.16-.29.18-.53.06-.25-.12-1.04-.38-1.98-1.22-.73-.65-1.23-1.46-1.37-1.7-.14-.25-.02-.38.1-.5.11-.11.25-.29.37-.43.12-.15.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.41-.56-.42h-.47c-.16 0-.43.06-.65.31-.23.25-.86.84-.86 2.05s.88 2.38 1 2.54c.12.17 1.73 2.64 4.2 3.7.59.26 1.05.41 1.4.52.59.19 1.13.16 1.55.1.47-.07 1.46-.6 1.66-1.17.2-.58.2-1.07.14-1.18-.06-.1-.23-.16-.47-.29Z" />
      </svg>
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  )
}
