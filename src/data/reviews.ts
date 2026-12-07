export type Review = {
  id: number
  author: string
  date: string
  rating: number
  title: string
  body: string
  vehicle: string
  helpful: number
}

export const RATING = { average: '4,8', total: 126, breakdown: [104, 20, 1, 1, 0] }

/** Triés du plus récent au plus ancien */
export const REVIEWS: Review[] = [
  {
    id: 1,
    author: 'Jean M.',
    date: '18 novembre 2026',
    rating: 5,
    title: 'Freinage impeccable, montage sans surprise.',
    body: 'Installés sur ma Peugeot 308 II. Les dimensions correspondent parfaitement et le freinage est progressif, sans vibration. Très bon rapport qualité-prix.',
    vehicle: 'Peugeot 308 II · 1.6 BlueHDi 120',
    helpful: 12,
  },
  {
    id: 2,
    author: 'Aminata D.',
    date: '15 novembre 2026',
    rating: 5,
    title: 'La qualité Bosch au rendez-vous',
    body: 'Produit conforme à la référence annoncée. Mon garagiste les a montés sans difficulté et le freinage est silencieux. Je recommande.',
    vehicle: 'Citroën C4 II · 1.6 BlueHDi 120',
    helpful: 8,
  },
  {
    id: 3,
    author: 'Patrick N.',
    date: '12 novembre 2026',
    rating: 4,
    title: 'De bons disques, bien protégés',
    body: 'Les disques sont arrivés bien emballés. Bonne qualité de finition et aucune vibration après le montage. Un jour de retard sur la livraison, mais satisfait du produit.',
    vehicle: 'Peugeot 308 II SW · 1.6 BlueHDi 120',
    helpful: 4,
  },
]
