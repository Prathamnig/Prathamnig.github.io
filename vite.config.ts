import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import { links } from './src/content/links.ts'
import { profile } from './src/content/profile.ts'

// The site lives at https://prathamnig.github.io/, so the base is '/'.
// If you ever move it to a repo with another name, change this to '/<repo-name>/'.
const base = '/'

const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Fills the %PLACEHOLDERS% in index.html and 404.html from src/content. */
function contentInHtml(): Plugin {
  return {
    name: 'content-in-html',
    transformIndexHtml(html) {
      const linkList =
        '<ul>' +
        links
          .map((l) => `<li><a href="${escape(l.url)}">${escape(l.name)}: ${escape(l.handle)}</a></li>`)
          .join('') +
        '</ul>'
      return html
        .replaceAll('%PAGE_TITLE%', escape(profile.pageTitle))
        .replaceAll('%DESCRIPTION%', escape(profile.description))
        .replaceAll('%SITE_URL%', escape(profile.siteUrl))
        .replaceAll('%OG_ALT%', escape(`${profile.name}'s photo on a brass medallion, with the words ${profile.hero.greeting}`))
        .replaceAll('%NAME%', escape(profile.name))
        .replaceAll('%NOSCRIPT_LINKS%', linkList)
    },
  }
}

export default defineConfig({
  base,
  plugins: [react(), contentInHtml()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        notFound: resolve(import.meta.dirname, '404.html'),
      },
    },
  },
})
