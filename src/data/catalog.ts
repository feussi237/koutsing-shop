export const CATEGORIES = [
  'Freinage',
  'Filtres',
  'Moteur',
  'Suspension',
  'Électricité',
  'Huiles & entretien',
] as const

export type Category = (typeof CATEGORIES)[number]

export type Product = {
  id: string
  brand: string
  name: string
  /** Nom complet affiché sur la fiche produit et le panier */
  fullName?: string
  shortName: string
  reference: string
  detail?: string
  category: Category
  price: number
  oldPrice?: number
  /** Pastille affichée sur la carte du catalogue */
  bestSeller?: boolean
  showDiscount?: boolean
  stock: number
  image: string
}

export const PRODUCTS: Product[] = [
  {
    id: 'disques-bosch',
    brand: 'Bosch',
    name: 'Jeu de 2 disques de frein',
    fullName: 'Jeu de 2 disques de frein avant',
    shortName: 'Jeu de 2 disques Bosch',
    reference: '0 986 479 153',
    category: 'Freinage',
    price: 58971,
    oldPrice: 72090,
    bestSeller: true,
    stock: 24,
    image: '/assets/disques-de-frein.png',
  },
  {
    id: 'plaquettes-brembo',
    brand: 'Brembo',
    name: 'Jeu de plaquettes avant',
    shortName: 'Plaquettes Brembo',
    reference: 'P 61 066',
    category: 'Freinage',
    price: 25451,
    stock: 56,
    image: '/assets/plaquettes-de-frein.png',
  },
  {
    id: 'filtre-mann',
    brand: 'Mann-Filter',
    name: 'Filtre à huile HU 711/51 x',
    shortName: 'Filtre à huile Mann',
    reference: 'HU 711/51 X',
    category: 'Filtres',
    price: 8462,
    oldPrice: 10823,
    showDiscount: true,
    stock: 112,
    image: '/assets/filtre-a-huile.png',
  },
  {
    id: 'amortisseur-monroe',
    brand: 'Monroe',
    name: 'Amortisseur avant droit',
    shortName: 'Amortisseur Monroe',
    reference: 'G 7328',
    category: 'Suspension',
    price: 42572,
    stock: 7,
    image: '/assets/amortisseur-avant.png',
  },
  {
    id: 'huile-castrol',
    brand: 'Castrol',
    name: 'Huile moteur EDGE 5W-30',
    shortName: 'Huile Castrol EDGE',
    reference: '15F7E7',
    detail: '5 litres',
    category: 'Huiles & entretien',
    price: 28141,
    oldPrice: 32732,
    showDiscount: true,
    stock: 18,
    image: '/assets/huile-moteur.png',
  },
  {
    id: 'distribution-gates',
    brand: 'Gates',
    name: 'Kit de distribution + pompe',
    shortName: 'Kit de distribution Gates',
    reference: 'KP15656XS',
    category: 'Moteur',
    price: 78649,
    stock: 9,
    image: '/assets/kit-de-distribution.png',
  },
]

export const findProduct = (id?: string) => PRODUCTS.find((p) => p.id === id)

export const VEHICLE = { make: 'Peugeot', model: '308 II', engine: '1.6 BlueHDi', year: '2017' }
export const CATALOGUE_TOTAL = 1248
export const PRICE_MAX = 163989
