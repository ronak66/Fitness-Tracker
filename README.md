# Fitness Tracker

A deliberately minimal habit tracker. Rate each day one of three colours, then watch the calendar fill in.

| Colour | Meaning |
| --- | --- |
| 🟢 **Green** | Home food **and** a workout |
| 🟡 **Yellow** | Home food, no workout |
| 🔴 **Red** | Ate outside / junk food |

## What's in it

- **Today** — opens straight to the three buttons. Tap one; tap it again to undo.
- **Calendar** — the whole month in colour. Tap any past day to set or change it. Swipe left/right for other months, tap the month name to jump back to now.
- **Stats** — current green streak, current no-red streak, best green run, all-time split, and a GitHub-style heatmap of the whole year.
- **Settings** (gear, top right) — export a JSON backup, import one back, or erase everything.

## How data is stored

Everything lives in the browser's `localStorage` under the key `fitness-tracker.v1`:

```json
{ "v": 1, "days": { "2026-12-25": "green", "2026-12-24": "yellow" } }
```

There is no server and no account — the data never leaves the device. iOS can evict
storage for websites that go unused for a long stretch, which is much less likely once
the app is on the Home Screen, but **export a backup now and then** anyway.

## Install on iPhone

1. Open the site in **Safari** (not Chrome — only Safari can install to the Home Screen).
2. Tap **Share** → **Add to Home Screen**.
3. Launch it from the icon: it runs fullscreen, with no browser chrome, and works offline.

## Run locally

No build step, no dependencies. Just serve the folder:

```bash
python3 -m http.server 8777
# → http://localhost:8777
```

Opening `index.html` directly via `file://` mostly works, but the service worker won't
register — use the server if you want to test offline behaviour.

## Deploy

Hosted with GitHub Pages from the `main` branch. After pushing a change, bump `VERSION`
in `sw.js` so the service worker fetches the new files instead of serving the cached ones.

## Files

```
index.html             markup for all three tabs and both sheets
styles.css             design tokens, light + dark, iOS safe areas
app.js                 state, storage, rendering, backup
sw.js                  offline cache
manifest.webmanifest   PWA metadata
icons/                 app icons
tools/make_icons.py    regenerates the icons (stdlib only)
```
