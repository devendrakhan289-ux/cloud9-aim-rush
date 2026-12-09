# Devpost Submission Draft — Cloud9 Aim Rush

> Draft only — not yet submitted. Fill in the repo/demo/video links once they are live.
> Hackathon: Cloud9 × JetBrains "Sky's The Limit" Hackathon 2026 · Category 3: Event Mini Game
> Deadline: Jan 12, 2027, 11:00 AM PT (Jan 13, 2027, 03:00 Beijing)

---

## Project name

**Cloud9 Aim Rush**

## Tagline

A 60-second aim & reaction mini game built for the Cloud9 booth — learn it in 30 seconds, chase the Top 5, runs in any big-screen browser with zero setup.

---

## Description

### Inspiration

Event booths have a hard problem: a visitor gives you about ninety seconds. A demo video is ignorable, a signup form is homework — but a scoreboard with your initials on it is a magnet. We built the game we would want running on the Cloud9 booth screen: something a person in the queue can understand by watching one round, play in one minute, and immediately want to retry because the stranger ahead of them scored 40 points higher.

Aim Rush is a love letter to the aim trainers FPS players already know, compressed into a format that survives a convention floor.

### What it does

- **One verb:** click the blue targets before they vanish. Smaller targets are worth more points.
- **Combos:** consecutive hits raise a score multiplier (+0.5× every 8-hit streak, up to ×5.0), shown live in the HUD.
- **Risk:** red trap targets (marked ✕) cost −50 points and break your combo; empty clicks break the combo too. Targets that expire on their own cost nothing — first-timers are punished for greed, not for being slow.
- **A real ramp:** across the 60 seconds, targets spawn faster, live shorter, appear in greater numbers, and traps get more frequent. The last ten seconds are genuinely tense.
- **A rank to chase:** every run ends with a score, max combo, accuracy, and a rank title from ROOKIE to RADIANT — plus a local **Top 5 leaderboard** with arcade-style 3-letter initials, so the queue competes against the screen.
- **Booth-proof by design:** the leaderboard and settings live in `localStorage` on the booth machine. No accounts, no server, no network.

### How we built it

- **Zero-dependency static web:** one HTML file, one CSS file, one JavaScript file. No framework, no bundler, no build step, no external assets of any kind — the game runs from `file://` on any laptop, or from any static host (we deploy via GitHub Pages). Venue Wi-Fi cannot break it because there is nothing to download.
- **Rendering:** targets are DOM elements painted with CSS radial gradients (bullseye rings), so they stay crisp at any screen size and get spawn/hit animations and native mouse + touch pointer events for free.
- **Timing:** the round clock is deadline-based (`performance.now()` against an end timestamp) rather than a decrementing timer, so it cannot drift — a fairness requirement when a leaderboard is on the line. Difficulty is a set of linear curves over round progress, easy to retune per event.
- **Audio:** every sound effect is synthesized live with the WebAudio API (hit pitch rises with your combo; distinct cues for traps, misses, countdown, and the final whistle). No audio files to lose, and the mute button's state persists.
- **Built with an AI-agent workflow:** the game was designed constraint-first (booth context → mechanics → code) and produced by AI agents under human direction, with a mechanical verification loop — syntax checks, a programmatic DOM-ID contract check, local served smoke tests, and edge-case review. The full story is in `AI_SHOWCASE.md` in the repo.
- **JetBrains step (planned, will update before submission):** a final review/refactor pass in WebStorm, with the `.idea/` project directory committed as build evidence.

### Challenges we ran into

- **Fair timing:** an early design used a per-interval countdown; tab jitter made round lengths inconsistent. Switching to a deadline-based clock fixed it and simplified the difficulty curves.
- **Readable at two meters:** desktop-sized HUD text disappears on a booth screen. Score, combo, and timer were pushed to 30–52 px with high-contrast navy/sky-blue, and floating score popups appear at the click point so spectators can follow the action.
- **Kiosk-proofing:** locked-down browsers may block `localStorage`. All storage access is wrapped in try/catch — worst case, the leaderboard doesn't persist but the game never breaks.
- **Autoplay policies:** browsers refuse audio before a user gesture, so the WebAudio context is created lazily on the first interaction instead of at page load.

### What's next

- Sudden-death overtime rounds for tied Top-5 scores at live events.
- Optional Cloud9 trivia intermissions between rounds on the booth screen.
- A "daily seed" mode so every Cloud9 booth worldwide plays the same target sequence on the same day.
- A pass in WebStorm (JetBrains) and a playtest-tuning round on scoring curves before the deadline.

### Links (to fill in)

- GitHub repo: _TBD_
- Live demo (GitHub Pages): _TBD_
- Demo video (<3 min, YouTube, public): _TBD_

---

## Built with (tag suggestions)

`html5` · `css3` · `javascript` · `webaudio-api` · `github-pages` · `webstorm` · `jetbrains`

(Keep to tags Devpost recognizes; drop `webstorm`/`jetbrains` if they don't resolve as tags and mention them in the description instead — already covered above.)

## Submission checklist (from the official requirements)

- [ ] Public GitHub repo with open-source license (MIT — already in repo)
- [ ] Accessible demo link (GitHub Pages)
- [ ] Demo video < 3 minutes, public on YouTube
- [ ] Methodology write-up (METHODOLOGY.md — JetBrains section to be completed after the WebStorm pass)
- [ ] Bonus "Best AI-Powered Workflow Story": AI_SHOWCASE.md in repo (done — draft in this folder)
- [ ] Category selected: Event Mini Game (Category 3)
