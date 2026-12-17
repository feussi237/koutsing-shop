import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, setUnauthorizedHandler, tokenStore } from '../lib/api'
import type { User } from '../lib/types'

type RegisterInput = { name: string; email: string; phone: string; password: string; password_confirmation: string }
type Value = {
  user: User | null
  /** true tant que la session enregistrée n'a pas été vérifiée auprès de l'API */
  loading: boolean
  login: (email: string, password: string) => Promise<User>
  register: (input: RegisterInput) => Promise<User>
  logout: () => Promise<void>
  refresh: () => Promise<void>
  /** Fonctions appelées après connexion (ex. fusion du panier invité) */
  onSignedIn: (fn: () => Promise<void> | void) => () => void
}

const Context = createContext<Value | null>(null)
const listeners = new Set<() => Promise<void> | void>()

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(!!tokenStore.get())

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null))
    if (!tokenStore.get()) return
    api<{ data: User }>('/me')
      .then((r) => setUser(r.data))
      .catch(() => tokenStore.set(null))
      .finally(() => setLoading(false))
  }, [])

  const finish = async (res: { token: string; user: User }) => {
    tokenStore.set(res.token)
    setUser(res.user)
    await Promise.all([...listeners].map((fn) => fn()))
    return res.user
  }

  const login = useCallback((email: string, password: string) => api<{ token: string; user: User }>('/auth/login', { method: 'POST', body: { email, password } }).then(finish), [])
  const register = useCallback((input: RegisterInput) => api<{ token: string; user: User }>('/auth/register', { method: 'POST', body: input }).then(finish), [])
  const logout = useCallback(async () => {
    try {
      await api('/auth/logout', { method: 'POST' })
    } catch {
      /* le jeton est supprimé localement dans tous les cas */
    }
    tokenStore.set(null)
    setUser(null)
  }, [])
  const refresh = useCallback(async () => setUser((await api<{ data: User }>('/me')).data), [])
  const onSignedIn = useCallback((fn: () => Promise<void> | void) => {
    listeners.add(fn)
    return () => {
      listeners.delete(fn)
    }
  }, [])

  return <Context.Provider value={{ user, loading, login, register, logout, refresh, onSignedIn }}>{children}</Context.Provider>
}

export function useAuth() {
  const c = useContext(Context)
  if (!c) throw new Error('useAuth doit être utilisé dans <AuthProvider>')
  return c
}
