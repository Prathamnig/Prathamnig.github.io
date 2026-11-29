// Everything written about you on the site. Change the words here; the page
// updates when you save. Only write things that are true.

export const profile = {
  // Your name as it appears on the site.
  name: 'Pratham',

  // The site's public address. Used for share previews.
  siteUrl: 'https://prathamnig.github.io/',

  // Browser tab title and the description search engines and chat apps show.
  pageTitle: 'Pratham, Roblox developer',
  description:
    'Roblox developer for 4+ years. I make games, game UI, VFX and SFX, edit video and build websites.',

  hero: {
    // The giant word behind the medallion. Short words fit best.
    giant: 'Pratham',
    // Used in the share picture and for screen readers.
    greeting: "Hi, I'm Pratham.",
    // Small line above the flip tile.
    role: 'Roblox developer',
    // Grey words before the flip tile.
    lead: 'I make',
    // Words on the flip tile, shown one after another. The first one shows
    // when motion is paused.
    tileWords: ['Roblox games', 'game UI', 'VFX', 'SFX', 'game plans', 'video edits', 'websites'],
    // Short paragraph under the headline.
    intro:
      "I've been making Roblox games for more than four years, across a lot of genres. Games I've made have reached 1,000+ players online at once.",
    // Button that jumps to the contact section.
    primaryAction: 'Get in touch',
    // Text link that jumps to the craft section.
    secondaryAction: 'See what I do',
    // Hint under the orbit. Mouse and touch users get different wording.
    orbitHintPointer: 'Drag to spin the rings. Point at a link to see where it goes.',
    orbitHintStill: 'Point at a link to see where it goes.',
    orbitHintTouch: 'Tap a link once to see where it goes, tap again to open it.',
    // Bottom-right of the first screen, next to the pause button.
    scrollHint: 'Scroll to drop in',
  },

  craft: {
    heading: 'What I do',
    // Shown only when at least one door has work behind it.
    intro: 'Open a door to see the work behind it.',
  },

  about: {
    heading: "How long I've been at it",
    // One line under the heading.
    summary:
      'I work professionally in UI design, game design, SFX, VFX and game planning.',
    // Big numbers. Keep them true: no rounding up.
    figures: [
      { figure: '4+', unit: 'years', text: 'Making Roblox games, across many genres.' },
      { figure: '2', unit: 'years', text: 'Editing video.' },
      { figure: '1+', unit: 'year', text: 'Building websites.' },
    ],
  },

  contact: {
    heading: 'Find me',
    intro: 'These are all my accounts. Use whichever one you already have.',
  },

  // Commission notice in the contact section.
  // show: false hides the notice completely (the default).
  // open: true says you are taking work, false says you are not.
  commissions: {
    show: false,
    open: true,
    openText: "I'm taking commissions right now.",
    closedText: "I'm not taking commissions right now.",
  },

  // The photo on the medallion. Put the file in public/media/ and keep the
  // face roughly in the middle. alt describes the photo for screen readers.
  photo: {
    src: 'media/portrait.jpg',
    alt: 'Pratham, in glasses and a black hoodie, looking at the camera.',
  },
}
