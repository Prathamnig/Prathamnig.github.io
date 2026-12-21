import { useSyncExternalStore } from 'react'

/* The visitor's shortlist: projects they hearted, kept in this browser only
   (localStorage), never sent anywhere. They can copy it and paste it to
   Pratham on Discord. */

const KEY = 'pratham.shortlist'
const listeners = new Set<() => void>()

let ids: readonly string[] = (() => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
})()

function save(next: readonly string[]) {
  ids = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* storage unavailable: the list lasts until the tab closes */
  }
  listeners.forEach((l) => l())
}

export const shortlist = {
  has: (id: string) => ids.includes(id),
  toggle: (id: string) => save(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]),
  clear: () => save([]),
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useShortlist(): readonly string[] {
  return useSyncExternalStore(subscribe, () => ids)
}
