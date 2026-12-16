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

## Design (fog and foil), revised 2026-12-16 after Pratham rejected the first rebuild

- He wants every view 3D with realistic, shiny materials; a mid-tone palette (not bright, not dark); nothing that reads as AI-generated. References he named: an @bendoescareer reel (Instagram, login-walled), Dribbble "Ottografie 2025 Dynamic UI" and "Salomon", unhued.4wide.jp, a Pinterest pin; the Dribbble and Pinterest pages could not be fetched.
- Tokens in `src/styles/tokens.css`: fog ground (#abb3b7 family), graphite ink, no flat accent colour. Shine comes from real PBR materials in `src/three/materials.ts` (chrome, foil with thin-film iridescence, glazed porcelain, lacquer) lit by RoomEnvironment in `src/three/stage.ts`, and from the chrome rim on `.btn-chrome` and the glyph wells.
- One typeface: Hanken Grotesk (self-hosted, OFL), display sizes light (300 to 480) and tight.
- Every view has a live 3D piece: loader (chrome helix), picker (object per view), gallery (WebGL wall), hand (jointed glove), zero gravity (astronaut), classic (foil marigold emblem). All load three.js after first paint and stop drawing when idle.
- Never violet: keep foil iridescence subtle (thickness 260 to 420 nm).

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
