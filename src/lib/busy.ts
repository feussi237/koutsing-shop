import { useSyncExternalStore } from 'react'

/** Compteur de requêtes API en cours (alimente la barre de chargement du haut de page). */
let pending = 0
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export const busy = {
  begin() { pending++; emit() },
  end() { pending = Math.max(0, pending - 1); emit() },
}

export function useBusy(): boolean {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => { listeners.delete(cb) } },
    () => pending > 0,
  )
}
