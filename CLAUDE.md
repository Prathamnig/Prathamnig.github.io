# Pratham's portfolio: standing rules

The full brief is `reference/brief.json`. That folder is private and git-ignored. Read the whole brief before starting any work. If this file and the brief disagree, the brief wins.

## How to work

- Go through the brief's phases in order. Where a phase says stop, stop and wait for Pratham's approval.
- Never invent facts. No made-up games, player counts, roles, clients, testimonials, dates or awards. If something is missing, ask.
- If a required input is missing, say so and wait. Don't substitute your own.
- Use only his photo (`reference/me.jpg`). Cropping, resizing and compressing are fine. Never redraw, replace or AI-alter his face.
- Publish only personal details that are in the brief or that he has confirmed.
- Check current official docs before relying on a library API, GitHub Action version, install command or external endpoint.
- Don't say something works until you have run it. Say plainly what you could not test.
- Commit in small, clearly named steps. Ask before creating the GitHub repo or pushing for the first time.

## When rules conflict (highest first)

1. Facts, privacy and accessibility in the brief
2. The look of the reference post (`reference/post/`)
3. The rest of the brief
4. impeccable
5. frontend-design
6. ui-ux-pro-max: use it only for UX, accessibility and responsive checks, and ignore any palette it suggests

## Repo hygiene

- The repo is public. Commits use the GitHub noreply email set in this repo's local git config. Don't change it.
- Never commit `reference/`, `.claude/` or `.impeccable/`.
- Check `PRODUCT.md` and `DESIGN.md` for personal details before committing them.
- No secrets, tracking or analytics.

## Environment notes (Windows)

- On this PC, `python3` opens the Microsoft Store. Run Python as `python`, for example: `python .claude/skills/ui-ux-pro-max/scripts/search.py "<query>" --domain style`
- impeccable's hooks live in `.claude/settings.local.json`. They run at session start, after each Edit/Write, and when a turn ends. Telemetry is off in `.impeccable/config.json`.
- The GitHub CLI (`gh`) is not installed.
