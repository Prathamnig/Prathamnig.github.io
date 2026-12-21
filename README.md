# Pratham's portfolio

My personal site: one page that starts in space, with a planet built from small porcelain and chrome parts. It assembles when the page opens, leans toward your pointer, spins when you drag it, and comes apart as you scroll. Below it: my games with their real numbers from Roblox, every project in an index you can filter and shortlist, what I do, how long I've been doing it, and how to reach me.

A few things you can do on it:

| | |
| --- | --- |
| **Search** | Press `/` (or Ctrl + K) anywhere, type a game or a craft, press Enter. |
| **Shortlist** | Press the heart on any project. Copy the list and paste it to me on Discord. Hold "Hold to clear" to empty it. |
| **Sound** | Off until you switch it on (top right or in the menu). Every sound is made in the browser; nothing downloads. |
| **Motion** | The Motion switch in the menu pauses the planet's idle spin. If your system asks for reduced motion, everything starts still. |

A single project can be linked to: `/#game-<placeId>` opens its details. Old links from the four-view site (`/#/gallery` and so on) land on the page.

Live at **https://prathamnig.github.io**

Everything you'd normally change lives in three places:

| What | Where |
| --- | --- |
| Words, games, projects, work, links | `src/content/` |
| Colours, fonts, spacing, motion | `src/styles/tokens.css` |
| Thumbnails, screenshots, sounds | `public/` |

You never need to open `src/components/` or `src/sections/` to update the site.

---

## 1. Run it on your computer

You need **Node.js 22.18 or newer** (the LTS from https://nodejs.org) and **Git**.

The first time, open this folder in VS Code, open the terminal (**Terminal > New Terminal**) and run:

```
npm install
```

Then, every time:

```
npm run dev
```

Open **http://localhost:5173**. The page updates when you save a file. Press `Ctrl + C` in the terminal to stop.

VS Code tasks (**Terminal > Run Task**) do the same: *Run the site locally*, *Build the site*, *Check my content*.

## 2. Change text

All words are in `src/content/profile.ts`: your intro line (everything before the first comma is the big headline), the big numbers, About, Experience and Contact. Each field has a comment saying where it shows.

Only write things that are true. The numbers in `figures` and the experience lanes come from your brief: keep them as they are unless they change.

## 3. Change colours and fonts

Open `src/styles/tokens.css`. Every colour has a name and a comment. Change a hex value, save, and every view follows, including the 3D scene (`--scene-*`).

The page is black and white on purpose. The only colour is marigold, the site's flower: it appears in the logo and when a visitor does something (shortlists, copies, finishes a hold). Keep it that way so it keeps meaning something.

## 4. Add or change projects

**A Roblox game:** add a block to `src/content/games.ts`:

```ts
{
  name: 'My New Game',
  placeId: 1234567890,   // the number in roblox.com/games/<this>/...
  ownedByMe: true,       // false for group games, and add studioRole: 'Admin'
},
```

Then run `npm run games:thumbs` to download its thumbnail into `public/games/` and add `thumbnail` and `thumbnailAlt` to the block. Genre, visits, favourites, server size and the created date are fetched from Roblox on every build. `featured: true` moves a game to the front.

**Anything else (a website, a tool):** add a block to `src/content/projects.ts` with a title, a one-line summary, what it's built with, links and an optional picture in `public/projects/`.

## 5. Add work samples and sounds

`src/content/work.ts` has commented examples for screenshots, short VFX loops, YouTube videos (loaded only when someone presses play), before/after pairs and sounds. Put the files in `public/work/` or `public/sfx/`. A craft only opens to show work once it has at least one item.

## 6. Check your work

```
npm run check
```

Reports missing files, missing alt text and badly formed links in plain English. The deploy stops if this fails, so a typo never goes live.

With `npm run dev` (or `npm run preview`) running, in a second terminal:

| Command | What it does |
| --- | --- |
| `npm run test:ui` | Uses the page like a visitor (54 checks): the planet, all ten interactions, search, the sheet, the shortlist, keyboard paths, phones, reduced motion, Save-Data and no-WebGL fallbacks, Discord copy, link safety. |
| `npm run shots` | Screenshots every chapter at 360, 390, 844 (landscape), 768, 1440 and 1920 px wide into `test-results/shots/`, and reports sideways scrolling, console errors and the hero's frame rate. |
| `npm run share-image` | Remakes `public/og.png` (the link preview) and `public/projects/portfolio.webp` from the top of the page. |
| `npm run verify:links` | Compares the seven links with your private brief. |

## 7. Publish

Every push to `main` builds and publishes the site with GitHub Actions (`.github/workflows/deploy.yml`). It also rebuilds once a day at 03:17 UTC so the Roblox numbers stay fresh.

```
git add -A
git commit -m "Describe what you changed"
git push
```

Watch it on the **Actions** tab of the repository; the site updates a minute or two after it turns green.

One-time GitHub setting (already done for this repo): **Settings > Pages > Build and deployment > Source: GitHub Actions**.

GitHub turns off scheduled workflows in a public repo after 60 days without a commit. If the daily refresh stops, open **Actions > Deploy to GitHub Pages** and press **Enable workflow** (or push any commit).

### Hosting on Vercel instead

Import the repo at https://vercel.com/new. It detects Vite: build command `npm run build`, output folder `dist`. `vercel.json` adds security headers that GitHub Pages can't send (`X-Frame-Options`, `Permissions-Policy` and others).

## 8. Undo a bad change

Before you commit: in VS Code's **Source Control** panel, right-click the file and choose **Discard Changes**.

After you pushed: find the commit on GitHub (**Commits**), then run

```
git revert <commit id>
git push
```

This adds a new commit that undoes it, and the site republishes.

---

## How it's built

- **Vite + React 19 + TypeScript**, plain CSS Modules, **three.js** for the planet. No UI, animation, scroll or sound library: springs, smooth wheel scrolling (`src/lib/smoothScroll.ts`), scroll reveals and parallax (`src/lib/scrollEffects.ts`), the decode text (`src/lib/Decode.tsx`) and the Web Audio sounds (`src/lib/sound.ts`) are small files of their own.
- **The planet** (`src/three/planet.ts`): about 1,750 instanced blocks in two draw calls, a ring of 760 loose parts and a still star field, lit by a studio built in code (nothing downloaded). Assembly and break-apart run in the vertex shader, so scrolling costs no extra JavaScript per part. It loads after the first paint, draws only while on screen and while something moves, and holds about 60 fps on integrated graphics. Phones get fewer parts and a lower pixel ratio; with Save-Data on, it waits for a button that shows real loading steps.
- **Accessibility**: real links and buttons, a skip link, visible focus, the sheet is a `<dialog>` (focus stays inside, Escape closes, focus returns), tabs, search (combobox) and the menu follow their ARIA patterns with full keyboard use, decoding text is read out as plain text immediately, and `prefers-reduced-motion` turns off the assembly, break-apart, decode, parallax and reveals.
- **Security**: a Content-Security-Policy `<meta>` tag in the built site, every new-tab link has `rel="noopener noreferrer"`, no API keys, no tracking, no forms. Roblox numbers are fetched at build time; the shortlist never leaves the visitor's browser.

### Folder map

```
src/
  content/       profile.ts, games.ts, projects.ts, work.ts, links.ts, stats.json (generated)
  styles/        tokens.css (all design values), global.css, not-found.css
  sections/      Hero, Games, ProjectIndex, Crafts, Experience, About, Contact
  components/    Nav, Sheet, ProjectSheet, Plates (line drawings), Marigold, craft/ (work viewers)
    ui/          the ten interactions: ToggleSquash, HoldToConfirm, Magnetic, TabPills, SkeletonImage,
                 ProgressButton, OriginMenu, SearchExpand, LiquidHeart (+ velocity tilt in ProjectIndex)
  lib/           sound, shortlist, smoothScroll, scrollEffects, Decode, site (chapters), projects, motion
  three/         planet.ts (the hero), stage.ts (renderer and frame loop), webgl.ts
public/          fonts, games/ thumbnails, projects/, favicon, share image
scripts/         check, fetch-stats, test-ui, shots, share-image, favicon, verify-links
```
