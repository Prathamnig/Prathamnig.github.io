/** Turns a path inside public/ into a URL that also works when the site is
 * served from a sub-folder on GitHub Pages. */
export function asset(path: string): string {
  return import.meta.env.BASE_URL + path.replace(/^\/+/, '')
}

/** True while running `npm run dev`. Placeholders only show then. */
export const isDev = import.meta.env.DEV
