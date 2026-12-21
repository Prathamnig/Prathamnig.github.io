# Pratham's portfolio: standing rules

The original brief is `reference/brief.json` (private, git-ignored). On 2026-12-16 Pratham asked for a rebuild with four views and **no photo of his face anywhere on the site** (the face rule still stands). On 2026-12-21 he asked for a full redesign into one editorial, art-directed page (wellspin.design as the quality reference): monochrome space illustration plus a sculptural interactive 3D hero, ten named interactions, decode text reveals, smooth scrolling and optional UI sound. That replaced the four views. Where requests and the brief disagree, the newest request wins. The brief's facts, privacy and accessibility rules still apply.

## How to work

- Never invent facts. No made-up games, player counts, roles, clients, testimonials, dates, awards or research interests. Use only `about_me.facts` in the brief, what Roblox's public API returns, and what Pratham confirms. If something is missing, ask.
- Don't add his photo or face back. `reference/me.jpg` stays private.
- Publish only personal details that are in the brief or that he has confirmed. Don't publish his Roblox display name.
- Check current official docs before relying on a library API, GitHub Action version, install command or external endpoint.
- Don't say something works until you have run it. Say plainly what you could not test.
- Commit in small, clearly named steps.

## When rules conflict (highest first)

1. Facts, privacy and accessibility
2. Pratham's 2026-12-21 redesign request (then the 2026-12-16 one)
3. The rest of the brief
4. frontend-design
5. ui-ux-pro-max: use it for UX, accessibility and responsive checks; ignore any palette it suggests

## Design ("parts in orbit"), 2026-12-21

- One page in chapters: space (hero, Games, Every project) on true black, then regolith grey (What I do, Experience, About), then black again (Say hi). `<html data-tone>` follows the chapter in the middle of the screen and every colour role crossfades (`src/lib/scrollEffects.ts`, roles in `src/styles/global.css`).
- Tokens in `src/styles/tokens.css`. Monochrome; the only colour is marigold (the site's flower), used only for the brand mark and for things the visitor does (shortlist heart, finished hold, copied). Don't add other accents or gradients.
- One typeface: Hanken Grotesk, display sizes very light (200 to 300) and tight. No mono labels, no all-caps eyebrows, no numbered 01/02 markers (nothing here is a sequence except the timeline).
- Hero: `src/three/planet.ts`, an original planet of ~1,750 instanced bevelled blocks with a ring of loose parts, lit by a hand-built one-sided studio environment. Parts assemble on load and come apart on scroll in the vertex shader. Loads after first paint; with Save-Data or low-memory phones it waits behind a "Load the 3D planet" button. The line drawing in `src/components/Plates.tsx` holds its place and is the no-WebGL fallback.
- Line illustrations (`Plates.tsx`): one hairline weight, no fills, drawn on with `pathLength`.
- The ten interactions live in `src/components/ui/` (ToggleSquash, HoldToConfirm, Magnetic, TabPills, SkeletonImage, ProgressButton, OriginMenu, SearchExpand, LiquidHeart; velocity tilt is the hover preview in `src/sections/ProjectIndex.tsx`). Each has a real job; keep it that way.
- Sound: `src/lib/sound.ts` synthesises every cue with Web Audio. Off by default, remembered in `pratham.sound`, never autoplays.
- Never put `clip-path` on an element that an IntersectionObserver watches or on a lazy image: Chrome treats a fully clipped element as off screen, so it never reveals or loads. Clip a child instead (see `[data-reveal='mask']`).

## Repo hygiene

- The repo is public. Commits use the GitHub noreply email set in this repo's local git config. Don't change it.
- Never commit `reference/`, `.claude/`, `.impeccable/` or `lighthouse/`.
- No secrets, tracking or analytics.

## Environment notes (Windows)

- On this PC, `python3` opens the Microsoft Store. Run Python as `python`.
- The GitHub CLI (`gh`) is not installed. ffmpeg is not installed.
- Several files use CRLF line endings; prefer the Edit tool over string replacement in PowerShell.

## Run and test

- `npm run dev` (http://localhost:5173) and `npm run preview` (http://localhost:4173) are in `.claude/launch.json`.
- `npm run build`: fetches Roblox stats into `src/content/stats.json`, type-checks, builds to `dist/`.
- `npm run check`, `npm run lint`, `npm run verify:links`.
- With a server running: `npm run test:ui -- <url>` (54 checks: all ten interactions, sheet, keyboard, phone, reduced motion, save-data, no WebGL), `npm run shots -- <url> [WxH,...]` (to `test-results/shots/`), `npm run share-image -- <url>`.
- Deploy: `.github/workflows/deploy.yml` publishes to GitHub Pages on every push to `main` and daily at 03:17 UTC.

## Key files

- `src/content/`: all text and data. `src/lib/projects.ts` merges games, Roblox stats and `projects.ts` into one list.
- `src/App.tsx`: the page; old `#/gallery`-style addresses land on it, `#game-<placeId>` opens that project's sheet.
- `src/sections/`: one file per chapter. `src/components/`: nav, sheet, plates, `ui/` interactions.
- `src/lib/`: sound, shortlist (localStorage `pratham.shortlist`), smooth scroll, scroll effects, decode text.
