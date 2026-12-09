# Cloud9 Aim Rush

A 60-second aim & reaction mini game built for **Cloud9 event booths** — big-screen friendly, learnable in 30 seconds, one round per visitor. Developed for the **Cloud9 × JetBrains "Sky's The Limit" Hackathon 2026** (Category 3: Event Mini Game).

Pure static HTML/CSS/JS. No build step, no dependencies, no external assets — open it and play.

## How to play

- **Blue targets** pop up at random spots. Click them before they vanish — smaller targets are worth more points.
- **Combos:** consecutive hits raise your multiplier (+0.5× every 8 combo, up to ×5.0). The HUD shows your current combo and multiplier.
- **Red trap targets** (marked ✕): clicking one costs **−50 points** and resets your combo.
- **Empty clicks** reset your combo. Targets that expire on their own cost nothing.
- **Difficulty ramps:** over the 60 seconds, targets spawn faster, live shorter, and more appear at once.
- At the end you get a final score, max combo, accuracy, and a rank title — from **ROOKIE** up to **RADIANT**.
- The **Top 5 leaderboard** is stored in `localStorage` on the booth machine. Players who place can enter 3-letter initials, arcade style.

Sound effects are synthesized live with the WebAudio API (no audio files) and can be muted with the 🔊 button.

## Run locally

Option A — just open the file (works fully offline):

```
open index.html        # macOS
start index.html       # Windows
xdg-open index.html    # Linux
```

Option B — serve it (closer to the deployed setup):

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Deploy (GitHub Pages)

1. Push this repository to GitHub.
2. Repo **Settings → Pages → Build and deployment → Source: Deploy from a branch**, branch `main`, folder `/ (root)`.
3. The game is live at `https://<username>.github.io/<repo>/` within a minute or two.

Any other static host (Netlify, Vercel, an event-booth laptop with a local server) works the same way — it's three files.

## Project structure

```
index.html      Screens: start / game (HUD + arena) / end + leaderboard
style.css       Cloud9 navy + sky-blue theme, targets, animations
game.js         Game loop, difficulty ramp, scoring, WebAudio SFX, Top 5 storage
METHODOLOGY.md  How this was built (tools & workflow, incl. JetBrains)
LICENSE         MIT
```

## Tech notes

- Vanilla JS in a single IIFE; game state is one object, DOM targets are plain divs painted with CSS radial gradients (crisp at any screen size, no images to load — ideal for venue Wi-Fi).
- Timer runs off `performance.now()` deadlines, so tab jitter doesn't drift the clock.
- Leaderboard persistence is wrapped in try/catch so the game still runs where `localStorage` is blocked.

## License

MIT — see [LICENSE](LICENSE). Fan-made event mini game; not an official Cloud9 product.
