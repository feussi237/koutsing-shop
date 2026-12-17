const parts = import.meta.glob<{ en: Record<string, string> }>('./parts/*.ts', { eager: true })
export const en: Record<string, string> = Object.assign({}, ...Object.values(parts).map((m) => m.en))
