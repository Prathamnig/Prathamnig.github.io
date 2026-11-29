// Fetches "playing now" and visit counts for the games in games.ts and saves
// them to src/content/stats.json. Runs before every build, and the deploy
// workflow also runs it on a schedule.
//
// Roblox does not allow these calls from a browser (no CORS headers), which
// is why this happens at build time. If Roblox can't be reached, the numbers
// are simply left out and the build carries on.
//
// Note: "playing now" is a live count, not your game's peak CCU.

import { readFileSync, writeFileSync } from 'node:fs'
import { games } from '../src/content/games.ts'

const out = new URL('../src/content/stats.json', import.meta.url)
const TIMEOUT = 8000

async function getJson(url) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), TIMEOUT)
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { accept: 'application/json' } })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } finally {
    clearTimeout(t)
  }
}

function save(data) {
  const next = JSON.stringify(data, null, 2) + '\n'
  let prev = ''
  try {
    prev = readFileSync(out, 'utf8')
  } catch {
    // first run
  }
  if (prev !== next) writeFileSync(out, next)
}

if (games.length === 0) {
  save({ updated: null, games: {} })
  console.log('No games in games.ts, so there are no stats to fetch.')
  process.exit(0)
}

try {
  const universes = {}
  for (const g of games) {
    const r = await getJson(`https://apis.roblox.com/universes/v1/places/${g.placeId}/universe`)
    if (r && r.universeId) universes[g.placeId] = r.universeId
  }
  const ids = Object.values(universes)
  const details = ids.length
    ? await getJson(`https://games.roblox.com/v1/games?universeIds=${ids.join(',')}`)
    : { data: [] }
  const byUniverse = Object.fromEntries((details.data || []).map((d) => [d.id, d]))
  const result = {}
  for (const g of games) {
    const d = byUniverse[universes[g.placeId]]
    result[g.placeId] = {
      playing: typeof d?.playing === 'number' ? d.playing : null,
      visits: typeof d?.visits === 'number' ? d.visits : null,
    }
  }
  save({ updated: new Date().toISOString(), games: result })
  console.log(`Saved stats for ${Object.keys(result).length} game(s).`)
} catch (err) {
  // Hide the numbers rather than show stale or wrong ones, and keep building.
  save({ updated: null, games: {} })
  console.log(`Could not reach Roblox (${err.message}). Stats are hidden for this build.`)
}
