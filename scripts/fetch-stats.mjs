// Fetches each game's public details from Roblox (studio, genre, server size,
// dates, visits, players right now, favourites and likes) and saves them to
// src/content/stats.json. Runs before every build, and the deploy workflow
// also runs it every day.
//
// Roblox does not allow these calls from a browser (no CORS headers), which
// is why this happens at build time. If Roblox can't be reached, the numbers
// are simply left out and the build carries on.
//
// Note: "playing now" is a live count, not a game's peak CCU.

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

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const str = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null)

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
  const [details, votes] = ids.length
    ? await Promise.all([
        getJson(`https://games.roblox.com/v1/games?universeIds=${ids.join(',')}`),
        getJson(`https://games.roblox.com/v1/games/votes?universeIds=${ids.join(',')}`).catch(() => ({ data: [] })),
      ])
    : [{ data: [] }, { data: [] }]
  const byUniverse = Object.fromEntries((details.data || []).map((d) => [d.id, d]))
  const votesBy = Object.fromEntries((votes.data || []).map((v) => [v.id, v]))
  const result = {}
  for (const g of games) {
    const u = universes[g.placeId]
    const d = byUniverse[u]
    const v = votesBy[u]
    const up = num(v?.upVotes)
    const down = num(v?.downVotes)
    result[g.placeId] = {
      studio: str(d?.creator?.name),
      studioType: str(d?.creator?.type),
      genre: [str(d?.genre_l1), str(d?.genre_l2)].filter(Boolean),
      maxPlayers: num(d?.maxPlayers),
      created: str(d?.created),
      updated: str(d?.updated),
      visits: num(d?.visits),
      playing: num(d?.playing),
      favorites: num(d?.favoritedCount),
      likes: up !== null && down !== null && up + down > 0 ? { up, down } : null,
    }
  }
  save({ updated: new Date().toISOString(), games: result })
  console.log(`Saved stats for ${Object.keys(result).length} game(s).`)
} catch (err) {
  // Hide the numbers rather than show stale or wrong ones, and keep building.
  save({ updated: null, games: {} })
  console.log(`Could not reach Roblox (${err.message}). Stats are hidden for this build.`)
}
