/** N'autorise que les chemins internes (évite les redirections ouvertes après connexion). */
export const safeNext = (value: string | null, fallback = '/compte') => (value && value.startsWith('/') && !value.startsWith('//') ? value : fallback)
