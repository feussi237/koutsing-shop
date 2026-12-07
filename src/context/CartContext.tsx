import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { findProduct, type Product } from '../data/catalog'

export const FREE_SHIPPING_FROM = 50000
export const SHIPPING_FEE = 3870
/** Taux repris de la maquette — à ajuster selon le pays de vente */
export const VAT_RATE = 0.2

type Quantities = Record<string, number>
export type CartLine = { product: Product; quantity: number }

type CartValue = {
  lines: CartLine[]
  count: number
  subtotal: number
  shipping: number
  total: number
  vat: number
  add: (id: string, quantity?: number) => void
  setQuantity: (id: string, quantity: number) => void
  remove: (id: string) => void
  clear: () => void
}

const STORAGE_KEY = 'koutsing-cart'
/** Contenu initial identique à la maquette */
const DEMO_CART: Quantities = { 'disques-bosch': 1, 'plaquettes-brembo': 1 }

function load(): Quantities {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) return JSON.parse(saved) as Quantities
  } catch {
    /* stockage indisponible */
  }
  return DEMO_CART
}

const CartContext = createContext<CartValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [quantities, setQuantities] = useState<Quantities>(load)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(quantities))
    } catch {
      /* stockage indisponible */
    }
  }, [quantities])

  const value = useMemo<CartValue>(() => {
    const lines = Object.entries(quantities).flatMap(([id, quantity]) => {
      const product = findProduct(id)
      return product ? [{ product, quantity }] : []
    })
    const count = lines.reduce((sum, l) => sum + l.quantity, 0)
    const subtotal = lines.reduce((sum, l) => sum + l.quantity * l.product.price, 0)
    const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE
    const total = subtotal + shipping
    const clamp = (id: string, quantity: number) =>
      Math.max(1, Math.min(quantity, findProduct(id)?.stock ?? 1))

    return {
      lines,
      count,
      subtotal,
      shipping,
      total,
      vat: total - total / (1 + VAT_RATE),
      add: (id, quantity = 1) =>
        setQuantities((q) => ({ ...q, [id]: clamp(id, (q[id] ?? 0) + quantity) })),
      setQuantity: (id, quantity) => setQuantities((q) => ({ ...q, [id]: clamp(id, quantity) })),
      remove: (id) =>
        setQuantities((q) => Object.fromEntries(Object.entries(q).filter(([key]) => key !== id))),
      clear: () => setQuantities({}),
    }
  }, [quantities])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart doit être utilisé dans <CartProvider>')
  return context
}
