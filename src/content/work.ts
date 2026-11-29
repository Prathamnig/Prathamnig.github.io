// Your crafts (the doors) and the work behind each door.
//
// A door only opens when it has at least one work item. With no work at all,
// the doors still show on the live site as a list of what you do.

export type CraftId = 'ui' | 'vfx' | 'sfx' | 'video' | 'web'

export type Craft = {
  id: CraftId
  // Name under the door.
  name: string
  // Words engraved on the brass plate. Keep it short.
  plate: string
  // Optional small line under the name. Only true facts.
  note?: string
  // Door paint: a colour variable from src/styles/tokens.css.
  paint: string
}

export const crafts: Craft[] = [
  { id: 'ui', name: 'UI design', plate: 'UI', paint: 'var(--door-blue)' },
  { id: 'vfx', name: 'VFX', plate: 'VFX', paint: 'var(--door-mauve)' },
  { id: 'sfx', name: 'SFX', plate: 'SFX', paint: 'var(--door-sage)' },
  { id: 'video', name: 'Video editing', plate: 'Video', note: '2 years', paint: 'var(--door-rust)' },
  { id: 'web', name: 'Websites', plate: 'Web', note: '1+ year', paint: 'var(--door-oxblood)' },
]

// Work items. Each one belongs to a craft (door).
//
// kind 'image'   A screenshot (UI screens). Opens full size in a viewer.
//                src: file in public/work/, alt: what the screenshot shows.
// kind 'loop'    A short silent video loop (VFX). Use .mp4, under ~4 MB.
//                src: file in public/work/, poster: a still image, alt: what happens.
// kind 'youtube' A video on YouTube. Loads only when someone clicks play.
//                videoId: the part after watch?v= in the link, poster optional.
// kind 'compare' A before and after pair with a slider.
//                before / after: files in public/work/, alt: what changed.
// kind 'sound'   A sound effect for the SFX board.
//                src: an .mp3 or .ogg in public/sfx/.
//
// title: a short name for the piece. caption: optional one line.

export type WorkItem =
  | { craft: CraftId; kind: 'image'; title: string; src: string; alt: string; caption?: string }
  | {
      craft: CraftId
      kind: 'loop'
      title: string
      src: string
      poster: string
      alt: string
      caption?: string
    }
  | { craft: CraftId; kind: 'youtube'; title: string; videoId: string; caption?: string }
  | {
      craft: CraftId
      kind: 'compare'
      title: string
      before: string
      after: string
      alt: string
      caption?: string
    }
  | { craft: CraftId; kind: 'sound'; title: string; src: string; caption?: string }

export const work: WorkItem[] = [
  // Examples. Remove the // in front of a block and change the values.
  //
  // { craft: 'ui', kind: 'image', title: 'Shop menu', src: 'work/shop-menu.webp', alt: 'A shop menu with three item slots and a buy button.' },
  // { craft: 'vfx', kind: 'loop', title: 'Sword slash', src: 'work/slash.mp4', poster: 'work/slash.webp', alt: 'A blue arc trails a sword swing.' },
  // { craft: 'video', kind: 'youtube', title: 'Game trailer', videoId: 'abcdefghijk' },
  // { craft: 'ui', kind: 'compare', title: 'Inventory redesign', before: 'work/inv-old.webp', after: 'work/inv-new.webp', alt: 'The old and new inventory screens.' },
  // { craft: 'sfx', kind: 'sound', title: 'Coin pickup', src: 'sfx/coin.mp3' },
]
