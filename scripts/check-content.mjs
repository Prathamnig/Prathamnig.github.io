// Checks the content files for mistakes and explains each one in plain English.
// Run: npm run check

import { existsSync } from 'node:fs'
import { links } from '../src/content/links.ts'
import { profile } from '../src/content/profile.ts'
import { games } from '../src/content/games.ts'
import { crafts, work } from '../src/content/work.ts'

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
checkFile(profile.photo.src, 'Your photo (profile.ts, photo.src)')
checkAlt(profile.photo.alt, 'Your photo (profile.ts, photo.alt)')
checkUrl(profile.siteUrl, 'Site address (profile.ts, siteUrl)')
if (!profile.siteUrl.endsWith('/')) problems.push('Site address (profile.ts, siteUrl): end it with a / so share images load.')
if (profile.hero.tileWords.length === 0) problems.push('The flip tile (profile.ts, hero.tileWords) needs at least one word.')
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
  if (![1, 2, 3].includes(l.ring)) problems.push(`${where}: ring must be 1, 2 or 3.`)
  if (!/^M[\d\s.,MmLlHhVvCcSsQqTtAaZz-]+$/.test(l.icon || '')) problems.push(`${where}: the icon is not an SVG path (it should start with M).`)
})

// Games
games.forEach((g, i) => {
  const where = `Game ${i + 1} (${g.name || 'no name'}) in games.ts`
  if (!g.name) problems.push(`${where}: the name is empty.`)
  if (!Number.isInteger(g.placeId) || g.placeId <= 0) problems.push(`${where}: placeId should be the number from the game's Roblox link.`)
  if (!g.role || !g.role.trim()) problems.push(`${where}: say what you did on this game (role).`)
  if (!Array.isArray(g.did) || g.did.length === 0) problems.push(`${where}: add at least one tag to "did", for example 'UI'.`)
  checkFile(g.thumbnail, `${where}, thumbnail`)
  checkAlt(g.thumbnailAlt, `${where}, thumbnail`)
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

console.log(`Checked: photo, ${links.length} links, ${games.length} games, ${work.length} work items.`)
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
