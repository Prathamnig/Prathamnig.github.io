// Your games. The "Selected games" section stays hidden on the live site
// until this list has at least one game in it.
//
// Everything about a game's numbers (studio, genre, visits, favourites,
// likes, server size, dates) is fetched from Roblox when the site builds, so
// you only write what Roblox can't know: the name you want shown and what
// you did on it.

export type Game = {
  name: string
  placeId: number
  role?: string
  did?: string[]
  thumbnail: string
  thumbnailAlt: string
  ownedByMe: boolean
}

export const games: Game[] = [
  {
    name: 'Guess Indian Songs',
    placeId: 109080781775824,
    role: 'Lead UI Designer & Game Developer — built the entire game interface, designed interactive UI elements, and implemented core gameplay mechanics.',
    did: ['UI', 'Game Design', 'Scripting'],
    thumbnail: 'games/109080781775824.webp',
    thumbnailAlt: 'A vibrant music quiz game with Bollywood song guessing.',
    ownedByMe: false,
  },
  {
    name: 'Garba Nights: Indian Karaoke RP',
    placeId: 80968788477163,
    role: 'UI/UX Designer & VFX Artist — designed the full user interface, created particle effects for the stage and dance floor, and produced promotional materials.',
    did: ['UI', 'VFX', 'Game Design'],
    thumbnail: 'games/80968788477163.webp',
    thumbnailAlt: 'A colorful Garba dance and karaoke roleplay game.',
    ownedByMe: false,
  },
  {
    name: 'Chatpate Vibes: Indian Karaoke',
    placeId: 80079030804356,
    role: 'Game Designer & UI Developer — created the game concept, designed all menus and HUD elements, and handled SFX integration.',
    did: ['UI', 'Game Design', 'SFX'],
    thumbnail: 'games/80079030804356.webp',
    thumbnailAlt: 'An Indian karaoke party game with chat features.',
    ownedByMe: false,
  },
]
