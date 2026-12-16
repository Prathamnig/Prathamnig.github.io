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

// Content Security Policy for the built site. GitHub Pages can't send
// headers, so it goes in a <meta> tag: only this site's own scripts run,
// and the only outside page that may load in a frame is YouTube's
// privacy-enhanced player (used by video work items).
// It is left out of `npm run dev`, which needs inline scripts for hot reload.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "media-src 'self'",
  'frame-src https://www.youtube-nocookie.com',
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
  'upgrade-insecure-requests',
].join('; ')

/** Fills the %PLACEHOLDERS% in index.html and 404.html from src/content. */
function contentInHtml(isBuild: boolean): Plugin {
  return {
    name: 'content-in-html',
    transformIndexHtml(html) {
      const linkList =
        '<ul>' +
        links
          .map((l) => `<li><a href="${escape(l.url)}">${escape(l.name)}: ${escape(l.handle)}</a></li>`)
          .join('') +
        '</ul>'
      // Structured data for search engines: who this is and where else to find them.
      const jsonLd = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: profile.name,
        url: profile.siteUrl,
        description: profile.description,
        sameAs: links.map((l) => l.url),
      }).replace(/</g, '\\u003c')
      return html
        .replace('<!--%CSP%-->', isBuild ? `<meta http-equiv="Content-Security-Policy" content="${CSP}" />` : '')
        .replaceAll('%PAGE_TITLE%', escape(profile.pageTitle))
        .replaceAll('%DESCRIPTION%', escape(profile.description))
        .replaceAll('%SITE_URL%', escape(profile.siteUrl))
        .replaceAll('%OG_ALT%', escape(`${profile.name}: ${profile.intro}`))
        .replaceAll('%NAME%', escape(profile.name))
        .replaceAll('%NOSCRIPT_LINKS%', linkList)
        .replace('%JSON_LD%', jsonLd)
    },
  }
}

export default defineConfig(({ command }) => ({
  base,
  plugins: [react(), contentInHtml(command === 'build')],
  build: {
    // three.js (about 600 kB, 150 kB gzipped) loads only in the zero gravity
    // view, never on first paint, so its chunk may be bigger than the default.
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        notFound: resolve(import.meta.dirname, '404.html'),
      },
    },
  },
}))
