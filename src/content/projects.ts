// Projects that are not Roblox games (websites, tools, videos...).
// Games live in games.ts; both lists are merged into one "projects" list by
// src/lib/projects.ts, so every view shows them the same way.
//
// title:    shown everywhere
// summary:  one or two plain sentences. Only true facts.
// stack:    what it is built with
// image:    optional picture in public/ (16:9 works best), with imageAlt
// links:    live site, source code... each needs a label and an https:// url

export type ExtraProject = {
  id: string
  title: string
  summary: string
  stack: string[]
  image?: string
  imageAlt?: string
  links: { label: string; url: string }[]
}

export const extraProjects: ExtraProject[] = [
  {
    id: 'portfolio',
    title: 'This website',
    summary:
      'My portfolio, with four ways to look around it: an endless gallery, a gesture-driven hand, a zero gravity scene and a classic page.',
    stack: ['TypeScript', 'React', 'three.js', 'Vite', 'GitHub Pages'],
    image: 'projects/portfolio.webp',
    imageAlt: 'The view picker of this website: four rows, one for each way to look around.',
    links: [
      { label: 'Open the live site', url: 'https://prathamnig.github.io/' },
      { label: 'Read the source on GitHub', url: 'https://github.com/Prathamnig/Prathamnig.github.io' },
    ],
  },
]
