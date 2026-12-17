import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { en } from './en'
import { fr } from './fr'

export type Lang = 'fr' | 'en'
const dictionaries: Record<Lang, Record<string, string>> = { fr, en }
const KEY = 'koutsing-lang'

type I18n = { lang: Lang; setLang: (lang: Lang) => void; t: (key: string, vars?: Record<string, string | number>) => string }
const Context = createContext<I18n | null>(null)

function initial(): Lang {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'fr' || saved === 'en') return saved
  } catch {
    /* stockage indisponible */
  }
  return 'fr'
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initial)

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const setLang = useCallback((next: Lang) => {
    setLangState(next)
    try {
      localStorage.setItem(KEY, next)
    } catch {
      /* stockage indisponible */
    }
  }, [])

  const value = useMemo<I18n>(
    () => ({
      lang,
      setLang,
      // Clé manquante en anglais → français → la clé elle-même
      t: (key, vars) => {
        let text = dictionaries[lang][key] ?? fr[key] ?? key
        for (const [name, v] of Object.entries(vars ?? {})) text = text.replaceAll(`{${name}}`, String(v))
        return text
      },
    }),
    [lang, setLang],
  )
  return <Context.Provider value={value}>{children}</Context.Provider>
}

export function useT() {
  const c = useContext(Context)
  if (!c) throw new Error('useT doit être utilisé dans <I18nProvider>')
  return c
}
