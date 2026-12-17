import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { api } from '../lib/api'

export type Language = { code: string; name: string; is_default: boolean }
type Settings = {
  shop_name: string
  currency: string
  whatsapp_number: string
  contact_phone: string
  contact_email: string
  vat_rate: number
  shipping_fee: number
  free_shipping_from: number
}
type Value = { settings: Settings; languages: Language[]; reload: () => void }

// Valeurs de repli tant que l'API n'a pas répondu (identiques aux valeurs par défaut du back-end)
const FALLBACK: Settings = {
  shop_name: 'KOUTSING SHOP',
  currency: 'FCFA',
  whatsapp_number: '',
  contact_phone: '',
  contact_email: '',
  vat_rate: 19.25,
  shipping_fee: 3870,
  free_shipping_from: 50000,
}

const Context = createContext<Value | null>(null)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(FALLBACK)
  const [languages, setLanguages] = useState<Language[]>([])
  const [tick, setTick] = useState(0)

  useEffect(() => {
    api<{ settings: Record<string, string>; languages: Language[] }>('/settings')
      .then(({ settings: s, languages: l }) => {
        setSettings({
          ...FALLBACK,
          ...s,
          vat_rate: Number(s.vat_rate ?? FALLBACK.vat_rate),
          shipping_fee: Number(s.shipping_fee ?? FALLBACK.shipping_fee),
          free_shipping_from: Number(s.free_shipping_from ?? FALLBACK.free_shipping_from),
        })
        setLanguages(l)
      })
      .catch(() => {
        /* on garde les valeurs de repli */
      })
  }, [tick])

  return <Context.Provider value={{ settings, languages, reload: () => setTick((t) => t + 1) }}>{children}</Context.Provider>
}

export function useSettings() {
  const c = useContext(Context)
  if (!c) throw new Error('useSettings doit être utilisé dans <SettingsProvider>')
  return c
}
