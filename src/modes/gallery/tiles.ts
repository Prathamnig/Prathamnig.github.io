import { profile } from '../../content/profile'
import { crafts } from '../../content/work'
import type { Detail } from '../../components/DetailSheet'
import { asset } from '../../lib/media'
import { projects, type Project } from '../../lib/projects'
import type { TileSpec } from '../../three/galleryScene'

/* The gallery's 24 tiles (a 6 x 4 block) and how each face is painted.
   Faces are drawn in the site's own typeface into canvas textures. */

export type GalleryTile = TileSpec & { label: string; open?: Detail }

const FONT = (w: number, px: number) => `${w} ${px}px "Hanken Grotesk", system-ui, sans-serif`

function wrapText(g: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number, lines = 3) {
  const words = text.split(' ')
  let line = ''
  let n = 0
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (g.measureText(test).width > max && line) {
      g.fillText(n === lines - 1 ? `${line}…` : line, x, y)
      if (++n >= lines) return y
      line = w
      y += lh
    } else line = test
  }
  g.fillText(line, x, y)
  return y
}

function gradient(g: CanvasRenderingContext2D, h: number, stops: string[]) {
  const gr = g.createLinearGradient(0, 0, 0, h)
  stops.forEach((s, i) => gr.addColorStop(i / (stops.length - 1), s))
  return gr
}

const CHROME = ['#f4f6f7', '#d5dbde', '#a3acb1', '#e2e7e9', '#b3bcc0']
const PORCELAIN = ['#e6eaec', '#d3d9dc']
const LACQUER = ['#2a3237', '#12171a']

function projectTile(p: Project): GalleryTile {
  return {
    id: p.id,
    label: p.title,
    image: p.image ? asset(p.image) : undefined,
    open: { kind: 'project', id: p.id },
    draw(g, w, h, img) {
      if (img) {
        // Cover-fit the picture.
        const s = Math.max(w / img.width, h / img.height)
        g.drawImage(img, (w - img.width * s) / 2, (h - img.height * s) / 2, img.width * s, img.height * s)
      } else {
        g.fillStyle = gradient(g, h, CHROME)
        g.fillRect(0, 0, w, h)
        g.fillStyle = '#0e1215'
        g.font = FONT(500, 104)
        wrapText(g, p.title, 64, 170, w - 128, 104, 3)
      }
      // A frosted caption band.
      g.fillStyle = 'rgba(224, 229, 231, 0.9)'
      g.fillRect(0, h * 0.76, w, h * 0.24)
      g.fillStyle = '#0e1215'
      g.font = FONT(560, 46)
      wrapText(g, p.title, 48, h * 0.76 + 72, w - 96, 46, 1)
      g.fillStyle = '#353d43'
      g.font = FONT(450, 32)
      g.fillText(p.kind === 'web' ? 'Website' : (p.role ?? 'Roblox game'), 48, h * 0.76 + 124)
    },
  }
}

function figureTile(f: { figure: string; text: string }): GalleryTile {
  return {
    id: `fig-${f.text}`,
    label: `${f.figure} ${f.text}`,
    draw(g, w, h) {
      g.fillStyle = gradient(g, h, LACQUER)
      g.fillRect(0, 0, w, h)
      g.fillStyle = '#e9edef'
      g.font = FONT(300, 300)
      g.fillText(f.figure, 52, 330)
      g.fillStyle = '#b4bec4'
      g.font = FONT(450, 44)
      wrapText(g, f.text, 60, h - 150, w - 120, 54, 2)
    },
  }
}

function craftTile(c: { name: string; text: string }): GalleryTile {
  return {
    id: `craft-${c.name}`,
    label: c.name,
    draw(g, w, h) {
      g.fillStyle = gradient(g, h, PORCELAIN)
      g.fillRect(0, 0, w, h)
      g.fillStyle = '#0e1215'
      g.font = FONT(460, 116)
      g.fillText(c.name, 56, h - 230)
      g.fillStyle = '#353d43'
      g.font = FONT(450, 40)
      wrapText(g, c.text, 60, h - 150, w - 120, 52, 2)
    },
  }
}

function openTile(title: string, text: string, open: Detail): GalleryTile {
  return {
    id: `open-${title}`,
    label: title,
    open,
    draw(g, w, h) {
      g.fillStyle = gradient(g, h, CHROME)
      g.fillRect(0, 0, w, h)
      g.fillStyle = '#0e1215'
      g.font = FONT(480, 130)
      g.fillText(title, 56, 190)
      g.fillStyle = '#252c31'
      g.font = FONT(450, 40)
      wrapText(g, text, 60, 290, w - 160, 54, 3)
      // An "Open" pill, bottom left.
      g.fillStyle = '#0e1215'
      g.beginPath()
      g.roundRect(56, h - 150, 220, 90, 45)
      g.fill()
      g.fillStyle = '#e9edef'
      g.font = FONT(560, 40)
      g.fillText('Open', 116, h - 92)
    },
  }
}

const nameTile: GalleryTile = {
  id: 'name',
  label: profile.name,
  draw(g, w, h) {
    g.fillStyle = gradient(g, h, ['#c6cdd0', '#aeb6ba'])
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#0e1215'
    g.font = FONT(460, 230)
    g.fillText(profile.name, 40, 300)
    g.fillStyle = '#252c31'
    g.font = FONT(450, 46)
    wrapText(g, profile.intro, 52, h - 190, w - 110, 58, 3)
  },
}

/** Exactly 24 tiles, woven so no column is all one kind. */
export function buildTiles(): GalleryTile[] {
  const extras: GalleryTile[] = [
    openTile(profile.about.heading, profile.about.lead, { kind: 'about' }),
    ...profile.figures.map(figureTile),
    openTile(profile.experience.heading, profile.experience.intro, { kind: 'experience' }),
    ...crafts.map(craftTile),
    openTile('Contact', profile.contact.intro, { kind: 'contact' }),
  ]
  const ps = projects.map(projectTile)
  const out: GalleryTile[] = [nameTile]
  while (ps.length || extras.length) {
    if (ps.length) out.push(ps.shift()!)
    if (extras.length) out.push(extras.shift()!)
    if (extras.length && out.length % 3 === 0) out.push(extras.shift()!)
  }
  return out.slice(0, 24)
}
