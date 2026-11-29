// Everything written about you on the site. Change the words here; the page
// updates when you save. Only write things that are true.

export const profile = {
  // Your name as it appears on the site.
  name: 'Pratham Anand',

  // The site's public address. Used for share previews.
  siteUrl: 'https://prathamnig.github.io/',

  // Browser tab title and the description search engines and chat apps show.
  pageTitle: 'Pratham Anand — Game Developer & Designer',
  description:
    'Roblox developer for 4+ years. I make games, game UI, VFX and SFX, edit video and build websites.',

  hero: {
    // The intro text stack on the hero.
    eyebrow: 'Roblox Game Developer',
    greeting: 'Pratham\nAnand',
    role: 'I build worlds\nplayers love.',
    // Short intro above the hero buttons.
    subtitle:
      '4+ years shipping Roblox games with millions of visits — crafting game UI, VFX, SFX, video edits, and websites along the way.',
    // Button that jumps to the contact section.
    primaryAction: 'Get in touch',
    // Button that jumps to the games.
    secondaryAction: 'See my work',
    // Hint under the pause button. Mouse and touch users get different wording.
    orbitHintPointer: 'Drag to spin the rings. Point at a link to see where it goes.',
    orbitHintStill: 'Point at a link to see where it goes.',
    orbitHintTouch: 'Tap a link once to see where it goes, tap again to open it.',
    // Bottom-centre of the first screen.
    scrollHint: 'Scroll',
    // The readout on the right edge: how far the camera is from the black hole.
    readoutLabel: 'Distance to horizon',
    readoutUnit: 'horizon radii',
  },

  // The first thing past the horizon: who you are, in two short paragraphs.
  story: {
    lead: "I've been making Roblox games for over four years — and I'm just getting started.",
    body: "My toolkit spans the entire production pipeline: from game design and UI mockups in Figma to custom VFX and SFX inside Studio, two years of video editing for trailers and content, and over a year building websites. I don't just develop — I design, polish, and ship.",
    // The numbers under the story. Keep them true: no rounding up.
    figures: [
      { figure: '4+', text: 'years making Roblox games' },
      { figure: '1,000+', text: 'concurrent players at peak' },
      // The visits figure is added automatically from Roblox (games.ts + stats).
      { figure: '2', text: 'years editing video' },
      { figure: '1+', text: 'year building websites' },
    ],
  },

  games: {
    heading: 'Selected Games',
    intro: 'Live numbers straight from Roblox, refreshed daily.',
  },

  craft: {
    heading: 'What I Do',
    // Shown only when at least one craft has work to show.
    intro: 'Open a craft to see the work behind it.',
  },

  // The tools you use. Only list what's true.
  tools: [
    { name: 'Roblox Studio & Luau', use: 'Game scripting, building & level design' },
    { name: 'Figma', use: 'UI/UX design and prototyping' },
    { name: 'Photoshop', use: 'Textures, thumbnails, and graphic design' },
    { name: 'Blender', use: '3D modeling, VFX, and animation' },
    { name: 'DaVinci Resolve / Premiere Pro', use: 'Video editing and motion graphics' },
    { name: 'VS Code & GitHub', use: 'Web development and version control' },
  ],

  contact: {
    heading: "Let's work together",
    intro: "Whether it's a Roblox game, a website, or a creative project — I'd love to hear from you.",
  },

  // Commission notice in the contact section.
  // show: false hides the notice completely (the default).
  // open: true says you are taking work, false says you are not.
  commissions: {
    show: true,
    open: true,
    openText: "Currently open for commissions & collaborations.",
    closedText: "I'm not taking commissions right now.",
  },

  // The photo on the medallion. Put the file in public/media/ and keep the
  // face roughly in the middle. alt describes the photo for screen readers.
  photo: {
    src: 'media/portrait.jpg',
    alt: 'Pratham Anand, game developer and designer.',
  },
}
