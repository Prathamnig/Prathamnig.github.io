/** The four ways to look around the site, and how the choice is remembered.
 *
 * Each view has its own address (#/gallery, #/hand, #/space, #/classic) so it
 * can be linked to directly; #/ is the view picker. The last view picked is
 * kept in localStorage, so a returning visitor goes straight back to it. */

export const MODES = ['gallery', 'hand', 'space', 'classic'] as const
export type Mode = (typeof MODES)[number]
export type View = Mode | 'picker'

const MODE_KEY = 'pratham.view'
const SEEN_KEY = 'pratham.seen'

export const isMode = (v: unknown): v is Mode => typeof v === 'string' && (MODES as readonly string[]).includes(v)

/** Reads the view from the address. Returns null for ordinary in-page
 * anchors (#projects), which are left to the browser. */
export function viewFromHash(hash = window.location.hash): View | null {
  if (hash === '' || hash === '#' || hash === '#/') return hash === '' ? null : 'picker'
  const m = /^#\/([a-z]+)\/?$/.exec(hash)
  if (!m) return null
  if (m[1] === 'picker') return 'picker'
  return isMode(m[1]) ? m[1] : null
}

export const hashFor = (view: View) => (view === 'picker' ? '#/' : `#/${view}`)

// localStorage can throw (private windows, blocked storage): fail quietly.
export function savedMode(): Mode | null {
  try {
    const v = localStorage.getItem(MODE_KEY)
    return isMode(v) ? v : null
  } catch {
    return null
  }
}

export function saveMode(mode: Mode) {
  try {
    localStorage.setItem(MODE_KEY, mode)
  } catch {
    /* storage unavailable: the choice just isn't remembered */
  }
}

/** True once the visitor has seen the full loading screen. */
export function hasSeenIntro(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) === '1'
  } catch {
    return false
  }
}

export function markIntroSeen() {
  try {
    localStorage.setItem(SEEN_KEY, '1')
  } catch {
    /* ignore */
  }
}
