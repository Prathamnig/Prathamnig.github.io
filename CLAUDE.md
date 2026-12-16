# Pratham's portfolio: standing rules

The original brief is `reference/brief.json` (private, git-ignored). On 2026-12-16 Pratham asked for a full rebuild with four views (infinite gallery, dynamic hand, zero gravity, classic), a loading screen and view picker, an iOS-inspired look, and **no photo of his face anywhere on the site**. Where that request and the brief disagree, the newer request wins. The brief's facts, privacy and accessibility rules still apply.

## How to work

- Never invent facts. No made-up games, player counts, roles, clients, testimonials, dates, awards or research interests. Use only `about_me.facts` in the brief, what Roblox's public API returns, and what Pratham confirms. If something is missing, ask.
- Don't add his photo or face back. `reference/me.jpg` stays private.
- Publish only personal details that are in the brief or that he has confirmed. Don't publish his Roblox display name.
- Check current official docs before relying on a library API, GitHub Action version, install command or external endpoint.
- Don't say something works until you have run it. Say plainly what you could not test.
- Commit in small, clearly named steps.

## When rules conflict (highest first)

1. Facts, privacy and accessibility
2. Pratham's 2026-12-16 rebuild request
3. The rest of the brief
4. frontend-design
5. ui-ux-pro-max: use it for UX, accessibility and responsive checks; ignore any palette it suggests

## Design (porcelain and marigold)

- Tokens in `src/styles/tokens.css`. Porcelain surfaces, graphite text, one accent: marigold, only ever as a fill behind dark text. Zero gravity uses the night colours (deep navy, never purple).
- Display face Bricolage Grotesque (self-hosted); body text is the system face (San Francisco on Apple devices).
- The marigold (golden-angle spiral of square "parts") is the mark, the loader and the spiral motif. The astronaut's tether is the same spiral.
- Frosted glass only on floating chrome (switcher pill, sheets, zero gravity panels), never on content cards.
- Motion that runs by itself must stop with the pause button and with reduced motion.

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
- With a server running: `npm run test:ui -- <url>` (28 interaction checks), `npm run shots -- <url> [WxH,...]` (to `test-results/shots/`), `npm run share-image -- <url>`.
- Deploy: `.github/workflows/deploy.yml` publishes to GitHub Pages on every push to `main` and daily at 03:17 UTC.

## Key files

- `src/content/`: all text and data. `src/lib/projects.ts` merges games, Roblox stats and `projects.ts` into one list every view uses.
- `src/lib/modes.ts`: view ids, `#/view` addresses, localStorage keys (`pratham.view`, `pratham.seen`).
- `src/modes/<view>/`: one folder per view. `src/components/`: loader, picker, switcher, sheet, shared content blocks.
