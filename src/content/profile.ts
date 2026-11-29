// Everything written about you on the site. Change the words here; the page
// updates when you save. Only write things that are true.

export const profile = {
  // Your name as it appears on the site.
  name: 'Pratham',
  // The small logo text in the top-left corner.
  logo: 'PRATHAM',

  // The site's public address. Used for share previews.
  siteUrl: 'https://prathamnig.github.io/',

  // Browser tab title and the description search engines and chat apps show.
  pageTitle: 'Pratham | Roblox developer, game UI, VFX and SFX',
  description:
    'Roblox developer for 4+ years. I make games, game UI, VFX and SFX, edit video and build websites.',

  // Loading screen. The words cycle while the page gets ready.
  loader: {
    words: ['Loading worlds', 'Placing parts', 'Tuning sounds', 'Ready'],
  },

  hero: {
    // The giant headline. Line two fades out like in the reference post.
    lineOne: 'Explore my',
    lineTwo: 'Worlds',
    // Bottom-left corner.
    cornerTop: 'Roblox developer',
    cornerBottom: '4+ years',
    // Bottom-right corner: one short sentence, then a short list.
    blurb: 'I make Roblox games and the things around them: the UI, the effects, the sound, the video and the website.',
    list: ['Game UI', 'VFX and SFX', 'Video editing', 'Websites'],
    // Hints next to the 3D orbit.
    orbitHintPointer: 'Drag to spin. Point at an icon to see the account.',
    orbitHintTouch: 'Tap an icon once to see the account, again to open it.',
  },

  // Big numbers in the band under the hero. Keep them true: no rounding up.
  figures: [
    { figure: '4+', text: 'years making Roblox games' },
    { figure: '1,000+', text: 'players at once on games I made' },
    { figure: '2', text: 'years editing video' },
    { figure: '1+', text: 'year building websites' },
  ],

  games: {
    heading: 'Games',
    intro:
      'Games from my own account and from the studios I work in. Visits and favourites come straight from Roblox and refresh every day.',
    // Small print under the list.
    footnote: 'Studio role is the role Roblox shows for me in that group.',
  },

  craft: {
    heading: 'What I do',
    intro: 'Four years on Roblox taught me every part of shipping a game. These are the parts I am best at.',
  },

  // The experience rows. years is shown huge, so keep it short.
  experience: {
    heading: 'Experience',
    rows: [
      {
        years: '4+',
        unit: 'years',
        title: 'Roblox development',
        text: 'Games across many genres. UI design, game design and planning, VFX and SFX.',
      },
      {
        years: '2',
        unit: 'years',
        title: 'Video editing',
        text: 'Cutting, pacing and sound for video.',
      },
      {
        years: '1+',
        unit: 'year',
        title: 'Website development',
        text: 'Building and publishing websites.',
      },
    ],
  },

  about: {
    heading: 'About',
    lead: 'I have been making Roblox games for more than four years.',
    body: 'Along the way I got good at UI design, game design and planning, VFX and SFX. I have also been editing video for two years and building websites for more than one. Some of the games I have made have had over a thousand people playing at the same time.',
  },

  contact: {
    heading: 'Say hi',
    intro: 'Need UI, VFX, SFX or a whole game? Message me on Discord or any account below.',
  },

  // Commission notice in the contact section.
  // show: false hides the notice completely (the default).
  // open: true says you are taking work, false says you are not.
  commissions: {
    show: false,
    open: true,
    openText: 'Open for commissions',
    closedText: 'Not taking commissions right now',
  },

  // Your photos. Put the files in public/media/.
  // src: the original photo (used in the share image and as a fallback).
  // cutout: the same photo with the background removed (a .webp or .png with
  //         transparency), shown in front of the headline.
  photo: {
    src: 'media/portrait.jpg',
    cutout: 'media/portrait-cut.webp',
    alt: 'Pratham, wearing glasses and a black hoodie.',
  },
}
