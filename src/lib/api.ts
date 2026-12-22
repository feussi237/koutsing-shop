const TOKEN_KEY = 'koutsing-token'
/** Les images téléversées arrivent en "/storage/…" ; en production (API sur un autre domaine) on préfixe l'origine de l'API. */
export function assetUrl(src: string | null | undefined): string {
  if (!src) return ''
  const api = import.meta.env.VITE_API_URL as string | undefined
  if (!src.startsWith('/storage/') || !api) return src
  return `${api.replace(/\/$/, '').replace(/\/api$/, '')}${src}`
}

import { busy } from './busy'

const BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? '/api'

export const tokenStore = {
  get: () => {
    try {
      return localStorage.getItem(TOKEN_KEY)
    } catch {
      return null
    }
  },
  set: (token: string | null) => {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token)
      else localStorage.removeItem(TOKEN_KEY)
    } catch {
      /* stockage indisponible */
    }
  },
}

/** Erreur renvoyée par l'API : {message, code, errors?, details?} */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code: string,
    public errors: Record<string, string[]> = {},
    public details: Record<string, unknown> = {},
  ) {
    super(message)
  }
  /** Premier message d'erreur d'un champ */
  field(name: string) {
    return this.errors[name]?.[0]
  }
}

let onUnauthorized: () => void = () => {}
export const setUnauthorizedHandler = (fn: () => void) => (onUnauthorized = fn)

type Options = {
  method?: string
  body?: unknown
  query?: Record<string, string | number | boolean | undefined | null>
  headers?: Record<string, string>
  signal?: AbortSignal
  /** Requête d'arrière-plan : n'affiche pas la barre de chargement. */
  silent?: boolean
}

export async function api<T = unknown>(path: string, options: Options = {}): Promise<T> {
  if (!options.silent) busy.begin()
  try {
    return await request<T>(path, options)
  } finally {
    if (!options.silent) busy.end()
  }
}

async function request<T>(path: string, { method = 'GET', body, query, headers = {}, signal }: Options): Promise<T> {
  const url = new URL(`${BASE}${path}`, window.location.origin)
  for (const [k, v] of Object.entries(query ?? {})) if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v))

  const token = tokenStore.get()
  const isForm = body instanceof FormData
  let response: Response
  try {
    response = await fetch(url, {
      method,
      signal,
      headers: {
        Accept: 'application/json',
        ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body ? (isForm ? (body as FormData) : JSON.stringify(body)) : undefined,
    })
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e
    throw new ApiError(0, 'Impossible de joindre le serveur.', 'network_error')
  }

  if (response.status === 204) return undefined as T
  const text = await response.text()
  let data: any = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    /* réponse non JSON */
  }
  if (!response.ok) {
    if (response.status === 401 && token) {
      tokenStore.set(null)
      onUnauthorized()
    }
    throw new ApiError(response.status, data?.message ?? `Erreur ${response.status}`, data?.code ?? 'error', data?.errors ?? {}, data?.details ?? {})
  }
  return data as T
}

/** Téléchargement d'un fichier protégé (CSV des rapports) */
export async function download(path: string, query: Record<string, string>, filename: string) {
  const url = new URL(`${BASE}${path}`, window.location.origin)
  for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v)
  const response = await fetch(url, { headers: { Authorization: `Bearer ${tokenStore.get() ?? ''}` } })
  if (!response.ok) throw new ApiError(response.status, 'Téléchargement impossible.', 'download_error')
  const blob = await response.blob()
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = filename
  link.click()
  URL.revokeObjectURL(link.href)
}

export type Paginated<T> = { data: T[]; meta: { current_page: number; last_page: number; total: number } }
