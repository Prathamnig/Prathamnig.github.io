import { games } from '../content/games'
import { extraProjects } from '../content/projects'
import stats from '../content/stats.json'

/** One project as every view shows it. Built from games.ts, the Roblox stats
 * fetched at build time, and projects.ts. */
export type Project = {
  id: string
  title: string
  summary: string
  kind: 'game' | 'web'
  stack: string[]
  /** Your role, when there is one to show. */
  role?: string
  status?: string
  image?: string
  imageAlt?: string
  links: { label: string; url: string }[]
  /** Small facts shown as label / value pairs (visits, genre...). */
  facts: { label: string; value: string }[]
  /** ISO date Roblox says the game was created, used on the timeline. */
  created?: string
}

type GameStats = {
  studio: string | null
  studioType: string | null
  genre: string[]
  maxPlayers: number | null
  created: string | null
  visits: number | null
  favorites: number | null
}

const allStats = stats as { updated: string | null; games: Record<string, GameStats> }

/** When the Roblox numbers were fetched, or null if they are hidden. */
export const statsUpdated: Date | null = allStats.updated ? new Date(allStats.updated) : null

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const monthYear = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric' })

export const formatCount = (n: number) => compact.format(n)
export const formatMonth = (iso: string | Date) => monthYear.format(new Date(iso))

function gameProject(g: (typeof games)[number]): Project {
  const s = allStats.games[String(g.placeId)]
  const genres = s?.genre?.length ? s.genre : []
  const first = genres.length
    ? `A Roblox game listed under ${genres.join(' and ')}.`
    : 'A game on Roblox.'
  const who = g.ownedByMe
    ? 'Published on my own Roblox account.'
    : s?.studio
      ? `Published by the ${s.studio} group${g.studioRole ? `, where my role is ${g.studioRole}` : ''}.`
      : g.studioRole
        ? `Published by a group where my role is ${g.studioRole}.`
        : ''
  const facts: Project['facts'] = []
  if (s?.visits) facts.push({ label: 'Visits', value: formatCount(s.visits) })
  if (s?.favorites) facts.push({ label: 'Favourites', value: formatCount(s.favorites) })
  if (s?.maxPlayers) facts.push({ label: 'Server size', value: `${s.maxPlayers} players` })
  if (s?.created) facts.push({ label: 'Created', value: formatMonth(s.created) })

  return {
    id: `game-${g.placeId}`,
    title: g.name,
    summary: [first, who, g.note].filter(Boolean).join(' '),
    kind: 'game',
    stack: ['Roblox Studio', 'Luau'],
    role: g.ownedByMe ? 'Owner' : g.studioRole ? `Group ${g.studioRole.toLowerCase()}` : undefined,
    status: g.note?.toLowerCase().includes('in progress') ? 'In progress' : undefined,
    image: g.thumbnail,
    imageAlt: g.thumbnailAlt,
    links: [{ label: 'Play on Roblox', url: `https://www.roblox.com/games/${g.placeId}` }],
    facts,
    created: s?.created ?? undefined,
  }
}

const featured = games.filter((g) => g.featured)
const rest = games.filter((g) => !g.featured)

/** Featured games first, then the website, then the other games. */
export const projects: Project[] = [
  ...featured.map(gameProject),
  ...extraProjects.map<Project>((p) => ({ ...p, kind: 'web', facts: [] })),
  ...rest.map(gameProject),
]

export const findProject = (id: string) => projects.find((p) => p.id === id)
