/** Pays acceptés pour les numéros de téléphone (indicatif international). */
export type Country = { code: string; iso: string; flag: string; fr: string; en: string }

export const COUNTRIES: Country[] = [
  { code: '237', iso: 'CM', flag: '🇨🇲', fr: 'Cameroun', en: 'Cameroon' },
  { code: '241', iso: 'GA', flag: '🇬🇦', fr: 'Gabon', en: 'Gabon' },
  { code: '234', iso: 'NG', flag: '🇳🇬', fr: 'Nigeria', en: 'Nigeria' },
  { code: '221', iso: 'SN', flag: '🇸🇳', fr: 'Sénégal', en: 'Senegal' },
  { code: '242', iso: 'CG', flag: '🇨🇬', fr: 'Congo', en: 'Congo' },
  { code: '236', iso: 'CF', flag: '🇨🇫', fr: 'Centrafrique', en: 'Central African Republic' },
  { code: '235', iso: 'TD', flag: '🇹🇩', fr: 'Tchad', en: 'Chad' },
]

export const DEFAULT_CODE = '237'

/** Découpe un numéro stocké ("+237699123456", ou ancien format local "699123456") en indicatif + numéro national. */
export function parsePhone(value: string | null | undefined): { code: string; national: string } {
  const raw = (value ?? '').replace(/[\s.\-()]/g, '')
  if (!raw) return { code: DEFAULT_CODE, national: '' }
  const digits = raw.startsWith('+') ? raw.slice(1) : raw.startsWith('00') ? raw.slice(2) : null
  if (digits !== null) {
    const c = COUNTRIES.find((x) => digits.startsWith(x.code))
    if (c) return { code: c.code, national: digits.slice(c.code.length) }
  }
  return { code: DEFAULT_CODE, national: raw.replace(/\D/g, '') }
}

/** Assemble le numéro envoyé à l'API : "+<indicatif><numéro national>" (le 0 initial est retiré). Vide si pas de numéro. */
export function buildPhone(code: string, national: string): string {
  const n = national.replace(/\D/g, '').replace(/^0+/, '')
  return n ? `+${code}${n}` : ''
}

const TIMEZONES: Record<string, string> = {
  'Africa/Douala': '237', 'Africa/Libreville': '241', 'Africa/Lagos': '234', 'Africa/Dakar': '221',
  'Africa/Brazzaville': '242', 'Africa/Bangui': '236', 'Africa/Ndjamena': '235',
}

/** Détection silencieuse (sans autorisation) d'après le fuseau horaire de l'appareil. */
export function detectFromTimezone(): string | null {
  try {
    return TIMEZONES[Intl.DateTimeFormat().resolvedOptions().timeZone] ?? null
  } catch {
    return null
  }
}

// Boîtes englobantes approximatives [latMin, latMax, lonMin, lonMax]
const BOXES: Record<string, [number, number, number, number]> = {
  '237': [1.6, 13.1, 8.4, 16.2], '241': [-3.98, 2.33, 8.7, 14.5], '234': [4.2, 13.9, 2.7, 14.7], '221': [12.3, 16.7, -17.6, -11.3],
  '242': [-5.1, 3.7, 11.1, 18.7], '236': [2.2, 11.0, 14.4, 27.5], '235': [7.4, 23.5, 13.5, 24.0],
}

export function countryFromCoords(lat: number, lon: number): string | null {
  let best: string | null = null
  let bestDist = Infinity
  for (const [code, [a, b, c, d]] of Object.entries(BOXES)) {
    if (lat < a || lat > b || lon < c || lon > d) continue
    const dist = (lat - (a + b) / 2) ** 2 + (lon - (c + d) / 2) ** 2 // en cas de chevauchement, le centre le plus proche gagne
    if (dist < bestDist) { best = code; bestDist = dist }
  }
  return best
}

/** Localisation de l'appareil (demande l'autorisation du navigateur) ; repli sur le fuseau horaire. Aucune donnée n'est envoyée. */
export function detectFromDevice(): Promise<string | null> {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) return resolve(detectFromTimezone())
    navigator.geolocation.getCurrentPosition(
      (p) => resolve(countryFromCoords(p.coords.latitude, p.coords.longitude) ?? detectFromTimezone()),
      () => resolve(detectFromTimezone()),
      { timeout: 7000, maximumAge: 600000 },
    )
  })
}
