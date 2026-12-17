import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { api, ApiError } from '../lib/api'
import type { Product } from '../lib/types'
import { useAuth } from './AuthContext'
import { useSettings } from './SettingsContext'

export type CartLine = { product: Product; quantity: number; available: boolean }

type CartValue = {
  lines: CartLine[]
  count: number
  subtotal: number
  shipping: number
  total: number
  vat: number
  /** Dernière erreur métier (stock insuffisant…), à afficher puis effacer */
  error: string | null
  clearError: () => void
  add: (product: Product, quantity?: number) => Promise<void>
  setQuantity: (id: string, quantity: number) => Promise<void>
  remove: (id: string) => Promise<void>
  /** Vide le panier côté navigateur ET serveur */
  clear: () => Promise<void>
  /** Recharge le panier depuis le serveur (après une commande) */
  reload: () => Promise<void>
}

type ApiCart = { data: { items: { slug: string; product_id: number; name: string; brand: string | null; detail: string | null; image: string | null; unit_price: number; quantity: number; stock_quantity: number; available: boolean }[] } }

const KEY = 'koutsing-guest-cart'
/** Panier invité : conservé dans le navigateur avec un instantané du produit, fusionné au compte à la connexion. */
type Stored = { product: Product; quantity: number }[]

function load(): Stored {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as Stored
  } catch {
    return []
  }
}
function save(items: Stored) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items))
  } catch {
    /* stockage indisponible */
  }
}

const Context = createContext<CartValue | null>(null)

const fromApi = (cart: ApiCart): CartLine[] =>
  cart.data.items.map((i) => ({
    quantity: i.quantity,
    available: i.available,
    product: { id: i.slug, numericId: i.product_id, brand: i.brand ?? '', name: i.name, shortName: i.name, reference: '', detail: i.detail ?? undefined, category: '', price: i.unit_price, stock: i.stock_quantity, image: i.image ?? '' },
  }))

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, loading, onSignedIn } = useAuth()
  const { settings } = useSettings()
  const [guest, setGuest] = useState<Stored>(load)
  const [server, setServer] = useState<CartLine[]>([])
  const [error, setError] = useState<string | null>(null)
  const signedIn = useRef(false)
  // Vrai pendant la fusion du panier invité : évite un rechargement concurrent qui écraserait le résultat.
  const merging = useRef(false)
  signedIn.current = !!user

  const reload = useCallback(async () => {
    if (!signedIn.current) return
    setServer(fromApi(await api<ApiCart>('/cart')))
  }, [])

  // À la connexion : on fusionne le panier invité dans le compte, puis on le vide.
  useEffect(() => {
    return onSignedIn(async () => {
      merging.current = true
      const items = load()
      try {
        const merged = items.length
          ? await api<ApiCart>('/cart/merge', { method: 'POST', body: { items: items.map((i) => ({ slug: i.product.id, quantity: i.quantity })) } })
          : await api<ApiCart>('/cart')
        setServer(fromApi(merged))
        save([])
        setGuest([])
      } catch {
        /* le panier invité est conservé si la fusion échoue */
      } finally {
        merging.current = false
      }
    })
  }, [onSignedIn])

  // Session restaurée au chargement de la page
  useEffect(() => {
    if (!user) setServer([])
    else if (!merging.current) void reload()
  }, [user, reload])

  const fail = (e: unknown) => {
    if (e instanceof ApiError) setError(e.message)
    else throw e
  }

  const lines: CartLine[] = useMemo(() => (user ? server : guest.map((g) => ({ ...g, available: true }))), [user, server, guest])

  const persistGuest = (next: Stored) => {
    setGuest(next)
    save(next)
  }
  const clampGuest = (p: Product, q: number) => Math.max(1, Math.min(q, p.stock || 1))

  const value = useMemo<CartValue>(() => {
    const count = lines.reduce((s, l) => s + l.quantity, 0)
    const subtotal = lines.reduce((s, l) => s + l.quantity * l.product.price, 0)
    const shipping = subtotal === 0 || (settings.free_shipping_from > 0 && subtotal >= settings.free_shipping_from) ? 0 : settings.shipping_fee
    const total = subtotal + shipping
    // Les prix sont TTC : la TVA est extraite du total, jamais ajoutée.
    const vat = Math.round((subtotal * settings.vat_rate) / (100 + settings.vat_rate))

    return {
      lines, count, subtotal, shipping, total, vat, error,
      clearError: () => setError(null),
      add: async (product, quantity = 1) => {
        setError(null)
        if (!user) {
          const existing = guest.find((g) => g.product.id === product.id)
          if (product.stock < 1) return setError('Ce produit est en rupture de stock.')
          persistGuest(existing ? guest.map((g) => (g === existing ? { product, quantity: clampGuest(product, g.quantity + quantity) } : g)) : [...guest, { product, quantity: clampGuest(product, quantity) }])
          return
        }
        try {
          setServer(fromApi(await api<ApiCart>('/cart/items', { method: 'POST', body: { slug: product.id, quantity } })))
        } catch (e) {
          fail(e)
        }
      },
      setQuantity: async (id, quantity) => {
        setError(null)
        if (!user) return persistGuest(guest.map((g) => (g.product.id === id ? { ...g, quantity: clampGuest(g.product, quantity) } : g)))
        try {
          setServer(fromApi(await api<ApiCart>(`/cart/items/${encodeURIComponent(id)}`, { method: 'PATCH', body: { quantity } })))
        } catch (e) {
          fail(e)
        }
      },
      remove: async (id) => {
        if (!user) return persistGuest(guest.filter((g) => g.product.id !== id))
        try {
          setServer(fromApi(await api<ApiCart>(`/cart/items/${encodeURIComponent(id)}`, { method: 'DELETE' })))
        } catch (e) {
          fail(e)
        }
      },
      clear: async () => {
        if (!user) return persistGuest([])
        try {
          setServer(fromApi(await api<ApiCart>('/cart', { method: 'DELETE' })))
        } catch (e) {
          fail(e)
        }
      },
      reload,
    }
  }, [lines, error, user, guest, settings, reload])

  // Tant que la session n'est pas vérifiée on n'affiche pas un faux panier invité
  if (loading) return null
  return <Context.Provider value={value}>{children}</Context.Provider>
}

export function useCart() {
  const c = useContext(Context)
  if (!c) throw new Error('useCart doit être utilisé dans <CartProvider>')
  return c
}
