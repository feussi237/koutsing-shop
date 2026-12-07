// Télécharge les images et icônes de la maquette Figma dans public/assets.
// Les liens Figma sont temporaires : lancez ce script avant le 3 décembre 2026.
// Les fichiers déjà présents sont conservés ; vous pouvez aussi les déposer à la main.
import { mkdir, stat, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'assets')
const base = 'https://www.figma.com/api/mcp/asset/'

const assets = {
  'hero-automobile.png': '31923f51-fb94-44e5-bd6d-e1e248cedf58.png',
  'disques-de-frein.png': 'f1bb4467-9c04-4c96-b428-f1af19b4ecbf.png',
  'amortisseur-avant.png': '3e28cc38-c3bb-47ad-971b-2f8dd6100d2b.png',
  'plaquettes-de-frein.png': '9f67df86-5533-42e9-9ec0-36ccd4186e92.png',
  'huile-moteur.png': 'f439786a-85df-4e1b-952a-c8e1720925c2.png',
  'filtre-a-huile.png': 'e4a6033c-ec3a-4540-b552-0a6bab934c4d.png',
  'kit-de-distribution.png': '46390d35-aab0-43a8-b467-ba781035fd19.png',
  'disques-vue-1.png': 'ca6b84c4-f260-455a-a43b-2c9c01fa81b2.png',
  'disques-vue-2.png': '5c642826-0e2c-469c-baca-d8a25d04ad4d.png',
  'disques-vue-3.png': '24dd331e-aff0-4b64-b8f6-4a2b6ffdc419.png',
  'search.svg': 'c0dad5b0-a621-4198-a17d-0e598956c594.svg',
  'user.svg': '84d37105-f706-4ce6-8d5c-bf161d4cd083.svg',
  'cart.svg': '605a0ded-9ba0-40f0-a45c-649fa859f02c.svg',
  'price-cursor.svg': 'cd5f15b5-4f29-419e-8ec1-c13df256ef57.svg',
  'truck.svg': 'abf899c9-76f0-412c-afd4-8e195f42027d.svg',
  'shield.svg': 'e1a2cc58-d0eb-444c-8e08-731bb89faef5.svg',
  'return.svg': '0b8aef06-a944-4dfa-a37e-27c1c12ff642.svg',
  'support.svg': '8c6f8f4d-6f53-459e-9084-be0293e59677.svg',
}

await mkdir(outDir, { recursive: true })
const failed = []

await Promise.all(
  Object.entries(assets).map(async ([name, id]) => {
    const target = join(outDir, name)
    const existing = await stat(target).catch(() => null)
    if (existing && existing.size > 0) return
    try {
      const res = await fetch(base + id, { signal: AbortSignal.timeout(20000) })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = Buffer.from(await res.arrayBuffer())
      if (!data.length) throw new Error('fichier vide')
      await writeFile(target, data)
      console.log(`✓ ${name}`)
    } catch (error) {
      failed.push(`${name} (${error.message})`)
    }
  }),
)

// Un échec ne bloque pas le démarrage : l'application affiche un emplacement réservé.
if (failed.length) {
  console.warn(`\n⚠ ${failed.length} fichier(s) non téléchargé(s) dans public/assets :`)
  failed.forEach((f) => console.warn(`  - ${f}`))
}
