// Downloads a thumbnail for each game in games.ts into public/games/, so the
// site never hotlinks Roblox images. Existing files are kept.
// Run: npm run games:thumbs

import { existsSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { games } from '../src/content/games.ts'

const dir = new URL('../public/games/', import.meta.url)
mkdirSync(dir, { recursive: true })

if (games.length === 0) {
  console.log('No games in games.ts yet. Add one first; the README explains how.')
  process.exit(0)
}

let failed = 0
for (const g of games) {
  if (!g.thumbnail) {
    console.log(`${g.name}: no thumbnail set in games.ts, skipped`)
    continue
  }
  const target = new URL(`../public/${g.thumbnail}`, import.meta.url)
  if (existsSync(target)) {
    console.log(`${g.name}: already have ${g.thumbnail}`)
    continue
  }
  try {
    const uni = await (await fetch(`https://apis.roblox.com/universes/v1/places/${g.placeId}/universe`)).json()
    if (!uni.universeId) throw new Error('could not find the game from its placeId')
    const thumbs = await (
      await fetch(
        `https://thumbnails.roblox.com/v1/games/multiget/thumbnails?universeIds=${uni.universeId}&countPerUniverse=1&size=768x432&format=Png`,
      )
    ).json()
    const url = thumbs.data?.[0]?.thumbnails?.[0]?.imageUrl
    if (!url) throw new Error('Roblox has no thumbnail for this game yet')
    const img = Buffer.from(await (await fetch(url)).arrayBuffer())
    await sharp(img).resize(768, 432, { fit: 'cover' }).webp({ quality: 80 }).toFile(fileURLToPath(target))
    console.log(`${g.name}: saved ${g.thumbnail}`)
  } catch (err) {
    failed++
    console.log(`${g.name}: could not download a thumbnail (${err.message}). Add one by hand at public/${g.thumbnail}.`)
  }
}
process.exit(failed ? 1 : 0)
