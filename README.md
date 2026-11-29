# Pratham's portfolio

My personal site: paper white and ink black, a giant "Explore my worlds" headline, and my photo standing in front of it in 3D with my seven accounts orbiting on three rings. A loading screen counts in, then the page shows my games (with live Roblox numbers), what I do, my experience and how to reach me.

Live at **https://prathamnig.github.io**

Everything you'd normally want to change lives in three places:

| What | Where |
| --- | --- |
| Words, games, work, links | `src/content/` |
| Colours, fonts, spacing | `src/styles/tokens.css` |
| Photo, thumbnails, screenshots, sounds | `public/` |

You never need to open the files in `src/components/` to update the site.

---

## 1. Run the site on your computer

You need **Node.js** (the "LTS" version from https://nodejs.org) and **Git**.

The first time, open this folder in VS Code, open the terminal (**Terminal → New Terminal**) and run:

```
npm install
```

Then, every time you want to work on the site:

```
npm run dev
```

Open **http://localhost:5173** in your browser. Leave the terminal running: the page updates by itself every time you save a file. Press `Ctrl + C` in the terminal to stop it.

In VS Code you can also use **Terminal → Run Task → Run the site locally**.

Grey dashed boxes marked "Placeholder, only shown in npm run dev" show where content is still missing. They never appear on the live site.

## 2. Change the words

Open `src/content/profile.ts`. Every piece of text on the page is there, with a short comment above it saying where it shows up. Change the text between the quotes and save.

- If your text has an apostrophe (like `I'm`), keep the double quotes around it: `"I'm"`.
- The headline is `hero.lineOne` and `hero.lineTwo`. The loading screen words are in `loader.words`.
- The big numbers under the hero are in `figures`, and the experience rows in `experience.rows`.
- Only write things that are true. No rounding numbers up.

## 3. Change colours and fonts

Open `src/styles/tokens.css`. Each colour has a name and a comment, for example:

```css
--paper: #ecebe7; /* page background */
```

Change the `#ecebe7` part to any colour code and save. The 3D scene reads `--scene-ring` (rings and beads) when it starts.

The 3D scene only runs on devices with a real graphics chip. Phones and computers without one (and browsers with WebGL turned off) get a still version of the same picture, so the page never stutters.

Keep text readable: dark text on light backgrounds and light text on dark ones. If you're unsure, paste both colours into https://webaim.org/resources/contrastchecker/ and make sure it says **Pass** for "WCAG AA".

## 4. Change your photo

The site uses two versions of your photo:

- `public/media/portrait-cut.webp`: you with the background removed (transparent), head and shoulders, about 344 x 640. This one stands in front of the headline. The site shows it in black and white; pointing at it (or tapping it) shows it in colour.
- `public/media/portrait.jpg`: the normal photo, used in the About section and the share picture.

1. Replace either file, keeping the same name.
2. In `src/content/profile.ts`, update `photo.alt` so it describes the new photo.
3. If your face sits higher or lower in the new cut-out, adjust `FACE` in `src/components/orbit/orbitMath.ts` and run `npm run test:orbit`.
4. Run `npm run share-image` to remake the preview picture people see when you share the link.

Photos straight from a phone can carry the place they were taken. Before adding one on Windows, right-click the file → **Properties → Details → Remove Properties and Personal Information**, and remove everything.

## 5. Change your links

Open `src/content/links.ts`. Each link has a name, handle, address (`url`), colour, ring (1 = inner, 3 = outer) and starting angle.

After changing ring or angle, run:

```
npm run test:orbit
```

It checks every point of the orbit to make sure no link covers your face or falls off the edge. If it reports a problem, try a different angle.

## 6. Add a game

The "Games" section stays hidden on the live site until there is at least one game.

1. Open `src/content/games.ts`.
2. Copy one game block and change it. The `placeId` is the number in the game's link: `roblox.com/games/`**`1234567890`**`/...` `studioRole` is your role in the group that publishes it (leave it out for your own games). `note` is an optional true line, for example what you made in it.
3. Set `thumbnail: 'games/<placeId>.webp'` and run `npm run games:thumbs` to download the picture into `public/games/`. If Roblox has no picture yet, leave `thumbnail` out and the card shows the name instead.
4. Run `npm run check`.

On a computer the games show as a list; pointing at a name shows that game large, tilting toward the mouse. On a phone they are cards you swipe sideways. Once you have five or more games from both your account and studios, "Studio games" and "My account" filter buttons appear.

**Player numbers:** each build fetches "Playing now" and "Visits" from Roblox, and the live site refreshes them once a day. "Playing now" is a live count, not your peak CCU, and the site labels it that way. If Roblox can't be reached, the numbers are hidden and the site still goes live.

If someone else owns a game you worked on, ask them before using its thumbnail.

## 7. Add work to "What I do"

Open `src/content/work.ts`. Each item belongs to a craft row (`ui`, `game`, `vfx`, `sfx`, `video` or `web`). A row opens only once it has work in it. There are examples at the bottom of the file:

| Kind | Use it for | Put the file in |
| --- | --- | --- |
| `image` | UI screenshots (open full size, arrow keys to move) | `public/work/` |
| `loop` | Short silent VFX clips, `.mp4`, under about 4 MB, plus a still `poster` image | `public/work/` |
| `youtube` | Video edits on YouTube; nothing loads until someone clicks play | (none) |
| `compare` | Before and after pairs with a slider | `public/work/` |
| `sound` | Your own sound effects, `.mp3` or `.ogg` | `public/sfx/` |

Keep images small: export screenshots as `.webp` or `.jpg`, about 1600 pixels wide.

## 8. Commission notice

In `src/content/profile.ts`, under `commissions`:

- `show: true` shows the notice in the contact section (`false` hides it; it starts hidden).
- `open: true` says you're taking commissions, `false` says you're not.

## 9. Check your changes

```
npm run check
```

This lists anything wrong in plain English: missing files, empty alt text, broken links. Fix what it says, then:

```
npm run build
```

If both finish without errors, you're ready to publish.

Other checks (start `npm run dev` first in another terminal):

| Command | What it checks |
| --- | --- |
| `npm run test:orbit` | No link covers your face or falls off the edge of the stage |
| `npm run verify:links` | The seven links match the list in your original brief (it will complain after you change a link on purpose; that's expected) |
| `npm run shots` | Screenshots at six screen sizes, saved in `test-results/shots/` |
| `npm run test:ui` | Keyboard, touch, reduced motion, and the version without 3D |

## 10. Publish (deploy)

The site publishes itself with GitHub Actions every time you push to `main`.

**First time only, on github.com:**

1. Create a public repository named exactly **`Prathamnig.github.io`** (no README, no licence; this folder already has everything).
2. In the repository, open **Settings → Pages**. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Push this folder (the commands GitHub shows under "push an existing repository").

**Every time after that:**

```
git add -A
git commit -m "Say what you changed"
git push
```

Watch it publish on the repository's **Actions** tab. It takes about two minutes. A green tick means it's live.

**Daily stats refresh:** GitHub turns off scheduled workflows in public repositories that have had no activity for 60 days. If the player numbers stop updating, open the **Actions** tab, click **Deploy to GitHub Pages** on the left, and press **Enable workflow**. Any push also counts as activity.

## 11. Undo a bad change

- **Not committed yet:** in VS Code, open **Source Control** (the branch icon on the left), right-click the file and choose **Discard Changes**.
- **Already pushed:** the quickest fix is to put the last good version back live. On GitHub, open **Actions**, click the last run that worked, and press **Re-run all jobs**. That republishes the older version. Then fix the files and push again.
- **Undo the last commit for good:**

  ```
  git revert HEAD
  git push
  ```

  This adds a new commit that cancels the last one, so nothing is lost.

## What's in this folder

| Path | What it is |
| --- | --- |
| `src/content/` | Your words, links, games and work |
| `src/styles/tokens.css` | Colours, fonts, spacing |
| `public/` | Files served as they are: photo, thumbnails, work, sounds, share image |
| `src/components/` | How the page is built (you don't need to touch this) |
| `scripts/` | The check, test and download helpers behind the `npm run` commands |
| `.github/workflows/deploy.yml` | The automatic publish |

## Credits

- Fonts: [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) and [Figtree](https://github.com/erikdkennedy/figtree), both under the SIL Open Font License (copies in `public/fonts/`).
- Platform icons: [Simple Icons](https://simpleicons.org), CC0. The brand names and logos belong to their owners.
- 3D: [three.js](https://threejs.org) with [React Three Fiber](https://r3f.docs.pmnd.rs).
