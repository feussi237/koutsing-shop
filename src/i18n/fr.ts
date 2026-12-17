// Les textes sont répartis par page dans ./parts/*.ts ; chaque fichier exporte { fr, en }.
const parts = import.meta.glob<{ fr: Record<string, string> }>('./parts/*.ts', { eager: true })
export const fr: Record<string, string> = Object.assign({}, ...Object.values(parts).map((m) => m.fr))
