/** 58971 → « 58 971 » (espaces insécables) */
export const formatNumber = (value: number) =>
  Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ')

export const formatPrice = (value: number) => `${formatNumber(value)} FCFA`

export const discount = (price: number, oldPrice: number) => Math.round((1 - price / oldPrice) * 100)

export const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? 's' : ''}`
