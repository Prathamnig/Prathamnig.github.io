# Pratham's portfolio

My personal site, built in 3D: misty fog-grey ground, graphite type, and real chrome, foil and glazed-porcelain objects lit like a studio. A chrome spiral winds up while it loads, then you pick how to look around:

| View | What it is |
| --- | --- |
| **Infinite gallery** | An endless WebGL wall of my games, numbers and crafts, bent like a lens. Drag, scroll or use the arrow keys; it wraps forever. Every tile is also in the Index. |
| **Dynamic hand** | A jointed 3D glove in glazed porcelain. Each section is a gesture: thumbs up for About, pointing at Projects, an open hand for Craft, four fingers for 4+ years of Experience, "call me" for Contact. |
| **Zero gravity** | A porcelain astronaut floats in a dusk fog on a chrome spiral tether while my projects orbit it. Drag to spin the orbit, tap a card to open it. |
| **Classic** | One calm page to scroll and read, with a foil marigold emblem. The best view for screen readers and keyboard users. |

The site remembers the last view you picked, and the button at the bottom of every view switches to another. Each view has its own address, so you can link straight to one: `/#/gallery`, `/#/hand`, `/#/space`, `/#/classic` (`/#/` is the picker).

Live at **https://prathamnig.github.io**

Everything you'd normally change lives in three places:

| What | Where |
| --- | --- |
| Words, games, projects, work, links | `src/content/` |
| Colours, fonts, spacing, motion | `src/styles/tokens.css` |
| Thumbnails, screenshots, sounds, 3D model | `public/` |

You never need to open `src/components/` or `src/modes/` to update the site.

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

To see the loading screen again, open the browser's developer tools, then **Application > Local storage**, and delete `pratham.seen` (or use a private window).

VS Code tasks (**Terminal > Run Task**) do the same: *Run the site locally*, *Build the site*, *Check my content*.

## 2. Change text

All words are in `src/content/profile.ts`: your intro line, the picker, the four view names, the big numbers, About, Experience and Contact. Each field has a comment saying where it shows.

Only write things that are true. The numbers in `figures` and the experience lanes come from your brief: keep them as they are unless they change.

## 3. Change colours and fonts

Open `src/styles/tokens.css`. Every colour has a name and a comment. Change a hex value, save, and every view follows, including the 3D scene (`--scene-*`).

There is no flat accent colour on purpose: shine comes from the 3D materials in src/three/materials.ts (chrome, foil, porcelain). Keep text graphite on the fog ground so it passes contrast.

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

## 6. Use your own 3D character in Zero gravity

The astronaut is drawn in code, so nothing needs downloading. To use your own model instead, export it as a `.glb` (Blender: **File > Export > glTF 2.0**, format *glTF Binary*), keep it under about 3 MB, put it in `public/models/`, and set `space.characterModel` in `profile.ts` to `'models/your-file.glb'`. It is scaled to fit automatically.

## 7. Check your work

```
npm run check
```

Reports missing files, missing alt text and badly formed links in plain English. The deploy stops if this fails, so a typo never goes live.

With `npm run dev` (or `npm run preview`) running, in a second terminal:

| Command | What it does |
| --- | --- |
| `npm run test:ui` | Clicks through all views like a visitor: loading screen, remembering the view, gallery drag, hand keyboard tabs, zero gravity list, no-WebGL fallback, reduced motion, Discord copy, link safety. |
| `npm run shots` | Screenshots every view at 360, 390, 844 (landscape), 768, 1440 and 1920 px wide into `test-results/shots/`, and reports any sideways scrolling or console errors. |
| `npm run share-image` | Remakes `public/og.png` (the link preview) and `public/projects/portfolio.webp` from the view picker. |
| `npm run verify:links` | Compares the seven links with your private brief. |

## 8. Publish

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

## 9. Undo a bad change

Before you commit: in VS Code's **Source Control** panel, right-click the file and choose **Discard Changes**.

After you pushed: find the commit on GitHub (**Commits**), then run

```
git revert <commit id>
git push
```

This adds a new commit that undoes it, and the site republishes.

---

## How it's built

- **Vite + React 19 + TypeScript**, plain CSS Modules. No UI or animation library: springs are a 60-line damped spring (`src/lib/spring.ts`), CSS uses a `linear()` spring curve (`--spring`).
- **three.js** only in Zero gravity, loaded after the page has painted and the browser is idle. Shaders compile in the background where the browser supports it; frames are drawn only when something moves.
- Each view is its own chunk, so visitors download only the view they open.
- **Accessibility**: real links and buttons everywhere, a skip link, visible focus (an ink ring with a light halo), sheets built on `<dialog>` (focus stays inside, Escape closes, focus returns), the hand's sections are an ARIA tablist with arrow keys, the gallery's repeated copies are hidden from screen readers and tab order, the 3D canvas is hidden from screen readers with every project also listed as a button. `prefers-reduced-motion` starts everything paused and makes springs snap; a pause button sits in every moving view.
- **Security**: a Content-Security-Policy `<meta>` tag in the built site (only the site's own scripts; frames only from YouTube's privacy-enhanced player), every new-tab link has `rel="noopener noreferrer"`, no API keys, no tracking, no forms. Roblox numbers are fetched at build time, never from visitors' browsers.
- Browsers without WebGL (or when the graphics driver drops it) get a designed fallback in Zero gravity with every project listed.

### Folder map

```
src/
  content/         profile.ts, games.ts, projects.ts, work.ts, links.ts, stats.json (generated)
  styles/          tokens.css (all design values), global.css, not-found.css
  three/           stage.ts (renderer, studio lighting), materials.ts, hand.ts, astronaut.ts, objects.ts, one scene file per view
  lib/             modes.ts (views, addresses, remembering), spring.ts, motion.tsx, projects.ts
  components/      Loader, Emblem, Marigold (the small mark), Sheet, Switcher, picker/, content/ (shared blocks), craft/
  modes/
    gallery/       Gallery.tsx: the endless wall
    hand/          Hand.tsx (the glove and its springs), HandView.tsx (gestures, tabs, panels)
    space/         SpaceView.tsx (page), scene.ts (three.js), webgl.ts
    classic/       Classic.tsx
public/            fonts, games/ thumbnails, projects/, favicon, share image
scripts/           check, fetch-stats, test-ui, shots, share-image, favicon, verify-links
```
