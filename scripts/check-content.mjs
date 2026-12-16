// Checks the content files for mistakes and explains each one in plain English.
// Run: npm run check

import { existsSync } from 'node:fs'
import { links } from '../src/content/links.ts'
import { profile } from '../src/content/profile.ts'
import { games } from '../src/content/games.ts'
import { crafts, work } from '../src/content/work.ts'
import { extraProjects } from '../src/content/projects.ts'

const problems = []
const notes = []
const pub = (p) => new URL(`../public/${p.replace(/^\/+/, '')}`, import.meta.url)

function checkFile(path, where) {
  if (!path || typeof path !== 'string') {
    problems.push(`${where}: no file name given.`)
    return
  }
  if (/^https?:/i.test(path)) {
    problems.push(`${where}: "${path}" is a web address. Download the file into public/ and use its path instead.`)
    return
  }
  if (!existsSync(pub(path))) {
    problems.push(`${where}: the file public/${path} does not exist. Check the spelling, or add the file.`)
  }
}

function checkAlt(alt, where) {
  if (!alt || !alt.trim()) {
    problems.push(`${where}: the alt text is empty. Describe what the picture shows in a short sentence.`)
  } else if (alt.trim().length < 8) {
    notes.push(`${where}: the alt text "${alt}" is very short. A full short sentence helps screen reader users.`)
  }
}

function checkUrl(url, where) {
  let u
  try {
    u = new URL(url)
  } catch {
    problems.push(`${where}: "${url}" is not a full web address. It should start with https://`)
    return
  }
  if (u.protocol !== 'https:') problems.push(`${where}: "${url}" should start with https://`)
  if (/\s/.test(url)) problems.push(`${where}: "${url}" has a space in it.`)
}

// Profile
if (profile.space.characterModel) checkFile(profile.space.characterModel, 'Your 3D model (profile.ts, space.characterModel)')
checkUrl(profile.siteUrl, 'Site address (profile.ts, siteUrl)')
if (!profile.siteUrl.endsWith('/')) problems.push('Site address (profile.ts, siteUrl): end it with a / so share images load.')
if (!existsSync(pub('og.png'))) problems.push('The share image public/og.png is missing. Run: npm run share-image')

// Links
const names = new Set()
links.forEach((l, i) => {
  const where = `Link ${i + 1} (${l.name || 'no name'}) in links.ts`
  if (!l.name) problems.push(`${where}: the name is empty.`)
  if (names.has(l.name)) problems.push(`${where}: there are two links called ${l.name}.`)
  names.add(l.name)
  if (!l.handle) problems.push(`${where}: the handle is empty.`)
  checkUrl(l.url, where)
  if (!/^#[0-9a-f]{6}$/i.test(l.color)) problems.push(`${where}: the colour "${l.color}" should look like #1a2b3c.`)
  if (!/^M[\d\s.,MmLlHhVvCcSsQqTtAaZz-]+$/.test(l.icon || '')) problems.push(`${where}: the icon is not an SVG path (it should start with M).`)
})

// Games
games.forEach((g, i) => {
  const where = `Game ${i + 1} (${g.name || 'no name'}) in games.ts`
  if (!g.name) problems.push(`${where}: the name is empty.`)
  if (!Number.isInteger(g.placeId) || g.placeId <= 0) problems.push(`${where}: placeId should be the number from the game's Roblox link.`)
  if (g.thumbnail) {
    checkFile(g.thumbnail, `${where}, thumbnail`)
    checkAlt(g.thumbnailAlt, `${where}, thumbnail`)
  }
})

// Other projects
const ids = new Set()
extraProjects.forEach((p, i) => {
  const where = `Project ${i + 1} (${p.title || 'no title'}) in projects.ts`
  if (!p.id || ids.has(p.id)) problems.push(`${where}: give it an id that no other project uses.`)
  ids.add(p.id)
  if (!p.title) problems.push(`${where}: the title is empty.`)
  if (!p.summary) problems.push(`${where}: the summary is empty.`)
  if (p.image) {
    checkFile(p.image, `${where}, image`)
    checkAlt(p.imageAlt, `${where}, image`)
  }
  for (const l of p.links) {
    if (!l.label) problems.push(`${where}: a link has no label.`)
    checkUrl(l.url, where)
  }
})

// Work
const craftIds = new Set(crafts.map((c) => c.id))
work.forEach((w, i) => {
  const where = `Work item ${i + 1} (${w.title || 'no title'}) in work.ts`
  if (!craftIds.has(w.craft)) problems.push(`${where}: craft "${w.craft}" is not one of ${[...craftIds].join(', ')}.`)
  if (!w.title) problems.push(`${where}: the title is empty.`)
  if (w.kind === 'image') {
    checkFile(w.src, where)
    checkAlt(w.alt, where)
  } else if (w.kind === 'loop') {
    checkFile(w.src, `${where}, video`)
    checkFile(w.poster, `${where}, poster`)
    checkAlt(w.alt, where)
  } else if (w.kind === 'compare') {
    checkFile(w.before, `${where}, before`)
    checkFile(w.after, `${where}, after`)
    checkAlt(w.alt, where)
  } else if (w.kind === 'sound') {
    checkFile(w.src, where)
  } else if (w.kind === 'youtube') {
    if (!/^[A-Za-z0-9_-]{11}$/.test(w.videoId || '')) {
      problems.push(`${where}: videoId should be the 11 characters after watch?v= in the YouTube link.`)
    }
  } else {
    problems.push(`${where}: kind "${w.kind}" is not one of image, loop, youtube, compare or sound.`)
  }
})

console.log(`Checked: ${links.length} links, ${games.length} games, ${extraProjects.length} other projects, ${work.length} work items.`)
if (notes.length) {
  console.log('\nWorth a look:')
  for (const n of notes) console.log(' - ' + n)
}
if (problems.length) {
  console.log(`\n${problems.length} thing(s) to fix:`)
  for (const p of problems) console.log(' - ' + p)
  process.exit(1)
}
console.log('\nEverything looks right.')
