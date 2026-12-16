// Everything written about you on the site. Change the words here; every view
// updates when you save. Only write things that are true.

export const profile = {
  // Your name as it appears on the site.
  name: 'Pratham',

  // The site's public address. Used for share previews.
  siteUrl: 'https://prathamnig.github.io/',

  // Browser tab title and the description search engines and chat apps show.
  pageTitle: 'Pratham | Roblox developer, game UI, VFX and SFX',
  description:
    'Roblox developer for 4+ years. I make games, game UI, VFX and SFX, edit video and build websites.',

  // One line under your name on the view picker and the classic page.
  intro: 'I make Roblox games, and the UI, effects, sound and video around them.',

  // Loading screen. The words change as the flower fills in.
  loader: {
    words: ['Placing parts', 'Loading thumbnails', 'Tuning sounds', 'Ready'],
  },

  // The view picker shown after the loading screen.
  picker: {
    heading: 'How do you want to look around?',
    note: 'You can switch views any time from the button at the bottom of the screen.',
    lastUsed: 'Last time',
  },

  // The four views. Change the names and one-line descriptions here.
  modes: {
    gallery: {
      name: 'Infinite gallery',
      text: 'Drag around an endless wall of my games and work.',
    },
    hand: {
      name: 'Dynamic hand',
      text: 'Each gesture opens a part of the site. Point at one.',
    },
    space: {
      name: 'Zero gravity',
      text: 'A builder floats in space with my projects in orbit.',
    },
    classic: {
      name: 'Classic',
      text: 'One page to scroll and read. Best with a screen reader.',
    },
  },

  // Big numbers. Keep them true: no rounding up.
  figures: [
    { figure: '4+', text: 'years making Roblox games' },
    { figure: '1,000+', text: 'players at once on games I made' },
    { figure: '2', text: 'years editing video' },
    { figure: '1+', text: 'year building websites' },
  ],

  projects: {
    heading: 'Projects',
    intro:
      'Games from my own Roblox account and from the groups I work in, plus this website. Visits and favourites come straight from Roblox.',
    // Small print under the list.
    footnote: 'For group games, the role is the one Roblox shows for me in that group.',
  },

  craft: {
    heading: 'What I do',
    intro: 'Four years on Roblox taught me every part of shipping a game. These are the parts I am best at.',
  },

  // The experience timeline. years: how long, counted back from today.
  // atLeast: true draws a fading tail, because the real start is earlier
  // than the bar shows ("4+ years").
  experience: {
    heading: 'Experience',
    intro: 'How long I have been doing each thing, counted back from today.',
    lanes: [
      {
        title: 'Roblox development',
        years: 4,
        atLeast: true,
        label: '4+ years',
        text: 'Games across many genres. UI design, game design and planning, VFX and SFX.',
        // true puts a dot on this lane for each game, on the date Roblox
        // says it was created.
        showGames: true,
      },
      {
        title: 'Video editing',
        years: 2,
        atLeast: false,
        label: '2 years',
        text: 'Cutting, pacing and sound for video.',
        showGames: false,
      },
      {
        title: 'Website development',
        years: 1,
        atLeast: true,
        label: '1+ year',
        text: 'Building and publishing websites, including this one.',
        showGames: false,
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

  // Zero gravity. The character is an original blocky astronaut drawn in
  // code. To use your own 3D model instead, put a .glb file in public/models/
  // and write its path here, e.g. 'models/me.glb'. Leave it empty for the
  // astronaut.
  space: {
    characterModel: '',
    characterName: 'a blocky astronaut',
  },
}
