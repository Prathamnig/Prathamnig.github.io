// Your games. The "Selected games" section stays hidden on the live site
// until this list has at least one game in it.
//
// To add a game:
//   1. Copy the example below, remove the // in front of each line and fill it in.
//   2. Run `npm run games:thumbs` to download its thumbnail into public/games/.
//   3. Run `npm run check` to make sure nothing is missing.
//
// name: the game's name as players know it
// placeId: the number in the game's link, roblox.com/games/<placeId>/...
// role: what you did on it, in your own words
// did: short tags used by the filter buttons (only shown once you have 4+ games)
// genre: optional, for example 'Hangout' or 'Fighting'
// thumbnail: file in public/games/, filled in by `npm run games:thumbs`
// thumbnailAlt: describe the thumbnail for screen readers
// ownedByMe: true if your own account or group publishes it. If not, make
//            sure the owner is fine with you using the thumbnail.

export type Game = {
  name: string
  placeId: number
  role: string
  did: string[]
  genre?: string
  thumbnail: string
  thumbnailAlt: string
  ownedByMe: boolean
}

export const games: Game[] = [
  // {
  //   name: 'Game name',
  //   placeId: 1234567890,
  //   role: 'Made the UI and the sound effects.',
  //   did: ['UI', 'SFX'],
  //   genre: 'Hangout',
  //   thumbnail: 'games/1234567890.webp',
  //   thumbnailAlt: 'Players dancing on a neon stage.',
  //   ownedByMe: true,
  // },
]
