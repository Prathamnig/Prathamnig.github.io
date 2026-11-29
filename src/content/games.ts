// Your games. The "Games" section stays hidden on the live site until this
// list has at least one game in it.
//
// Numbers (studio, genre, visits, favourites, likes, players now) are fetched
// from Roblox when the site builds (scripts/fetch-stats.mjs), so you only
// write what Roblox can't know.
//
// name:        the name shown on the site (without emojis)
// placeId:     the number in the game's link: roblox.com/games/<placeId>/...
// studioRole:  your role in the group that publishes the game, as Roblox shows
//              it. Leave it out for games on your own account.
// note:        optional one line. Only true facts, e.g. what you made in it.
// featured:    true puts it in the big 3D showcase at the top of the section.
// thumbnail:   file in public/games/ (npm run games:thumbs downloads it).
//              Leave it out if Roblox has no picture yet; the card shows the name.
// thumbnailAlt: describes the picture for screen readers
// ownedByMe:   true if it's on your own account

export type Game = {
  name: string
  placeId: number
  studioRole?: string
  note?: string
  featured?: boolean
  thumbnail?: string
  thumbnailAlt?: string
  ownedByMe: boolean
}

export const games: Game[] = [
  {
    name: 'Guess Indian Songs',
    placeId: 109080781775824,
    studioRole: 'Admin',
    featured: true,
    thumbnail: 'games/109080781775824.webp',
    thumbnailAlt: 'Roblox thumbnail for Guess Indian Songs.',
    ownedByMe: false,
  },
  {
    name: 'Garba Nights: Indian Karaoke RP',
    placeId: 80968788477163,
    studioRole: 'Admin',
    featured: true,
    thumbnail: 'games/80968788477163.webp',
    thumbnailAlt: 'Roblox thumbnail for Garba Nights, an Indian karaoke roleplay game.',
    ownedByMe: false,
  },
  {
    name: 'Chatpate Vibes: Indian Karaoke',
    placeId: 80079030804356,
    studioRole: 'Member',
    featured: true,
    thumbnail: 'games/80079030804356.webp',
    thumbnailAlt: 'Roblox thumbnail for Chatpate Vibes, an Indian karaoke game.',
    ownedByMe: false,
  },
  {
    name: 'Indian Samosa Shop',
    placeId: 134570873889557,
    studioRole: 'Admin',
    thumbnail: 'games/134570873889557.webp',
    thumbnailAlt: 'Roblox thumbnail for Indian Samosa Shop, a horror game.',
    ownedByMe: false,
  },
  {
    name: 'Musical Chair Indian',
    placeId: 135208613536610,
    studioRole: 'Admin',
    thumbnail: 'games/135208613536610.webp',
    thumbnailAlt: 'Roblox thumbnail for Musical Chair Indian.',
    ownedByMe: false,
  },
  {
    name: 'Indian Village RP',
    placeId: 82584481728653,
    studioRole: 'Admin',
    thumbnail: 'games/82584481728653.webp',
    thumbnailAlt: 'Roblox thumbnail for Indian Village RP.',
    ownedByMe: false,
  },
  {
    name: 'Dance if you PEAK',
    placeId: 129101910421878,
    ownedByMe: true,
  },
  {
    name: 'Life To Life',
    placeId: 139820167835049,
    thumbnail: 'games/139820167835049.webp',
    thumbnailAlt: 'Roblox thumbnail for Life To Life, a hangout game.',
    ownedByMe: true,
  },
  {
    name: 'Swordstorm Skies',
    placeId: 79324923710471,
    note: 'Still in progress.',
    ownedByMe: true,
  },
]
