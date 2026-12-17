/** Produit tel que renvoyé par l'API */
export type ApiProduct = {
  id: number
  slug: string
  name: string
  detail: string | null
  sku: string
  oem_number: string | null
  ean?: string | null
  headline: string | null
  description: string | null
  specifications: { label: string; value: string }[]
  price: number
  old_price: number | null
  is_best_seller: boolean
  in_stock: boolean
  stock_quantity: number
  is_low_stock: boolean
  image: string | null
  images: string[]
  category?: { id: number; name: string; slug: string }
  brand?: { id: number; name: string; slug: string }
  rating: number | null
  reviews_count: number
  compatible_vehicles?: { id: number; label: string; make: string; model: string }[]
  status?: boolean
  low_stock_threshold?: number
  deleted_at?: string | null
}

/** Modèle d'affichage utilisé par les composants (id = slug, comme dans la maquette) */
export type Product = {
  id: string
  numericId: number
  brand: string
  name: string
  fullName?: string
  shortName: string
  reference: string
  detail?: string
  category: string
  price: number
  oldPrice?: number
  bestSeller?: boolean
  showDiscount?: boolean
  stock: number
  image: string
}

export const toProduct = (p: ApiProduct): Product => ({
  id: p.slug,
  numericId: p.id,
  brand: p.brand?.name ?? '',
  name: p.name,
  fullName: p.headline ?? undefined,
  shortName: `${p.name}`,
  reference: p.sku,
  detail: p.detail ?? undefined,
  category: p.category?.name ?? '',
  price: p.price,
  oldPrice: p.old_price ?? undefined,
  bestSeller: p.is_best_seller,
  showDiscount: !!p.old_price,
  stock: p.stock_quantity,
  image: p.image ?? '',
})

export type User = { id: number; name: string; email: string; phone: string; role: 'customer' | 'admin'; locale: string; is_active: boolean }
export type Address = { id: number; label: string; recipient_name: string; phone: string; address_line: string; city: string; region?: string | null; is_default: boolean }
export type Order = {
  id: number
  order_number: string
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
  payment_status: 'unpaid' | 'paid' | 'failed' | 'refunded'
  subtotal: number
  shipping_fee: number
  vat_amount: number
  total_amount: number
  can_cancel: boolean
  next_statuses: string[]
  created_at: string
  customer_note?: string | null
  customer?: { id: number; name: string; email: string; phone: string }
  items?: { product_id: number; slug: string | null; name: string; sku: string; quantity: number; unit_price: number; line_total: number; image: string | null }[]
  payment?: { method: string; status: string; payer_phone: string | null; transaction_ref: string | null; paid_at: string | null } | null
  delivery?: { status: string; recipient_name: string; recipient_phone: string; address: string; city: string; carrier: string | null; tracking_number: string | null; shipped_at: string | null; delivered_at: string | null } | null
  history?: { from: string | null; to: string; note: string | null; at: string }[]
}
export type Notification = { id: number; type: string; title: string; message: string; read: boolean; created_at: string }
export type PartRequest = {
  id: number
  reference_number: string | null
  vehicle: string | null
  description: string
  status: 'pending' | 'in_review' | 'found' | 'unavailable' | 'closed'
  admin_response: string | null
  created_at: string
  contact_name?: string
  contact_email?: string | null
  contact_phone?: string | null
}
export type VehicleMake = { id: number; name: string; models: { id: number; label: string; model_name: string }[] }
