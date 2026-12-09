# Building Cloud9 Aim Rush with an AI-Agent Workflow

*How a 60-second booth mini game went from a constraints list to a playable, verified build — with AI agents doing the typing and a human doing the deciding.*

This is the workflow story behind **Cloud9 Aim Rush**, our entry in the Cloud9 × JetBrains "Sky's The Limit" Hackathon 2026 (Category 3: Event Mini Game). It is not a story about pressing a button and receiving a game. It is a story about a division of labor: the human fixed the constraints, picked the concept, and held the red lines; AI agents decomposed the work, wrote the code, and ran the verification loop. Every claim below is something that actually happened during the build.

---

## 1. Start with the room, not the code

The first artifact was not code — it was a constraints table. An event-booth game lives in a specific physical context, and we wrote that context down before any implementation:

- A noisy venue, a shared big screen, a queue of strangers.
- A visitor gives you ~90 seconds of attention. The game must be **learnable in 30 seconds** and **one round must fit in 60 seconds**.
- HUD text must be readable from two meters away.
- Venue Wi-Fi is unreliable, so the game must have **zero dependencies and zero external assets** — it should run from `file://` on any laptop someone brings.
- A leaderboard creates the queue-versus-screen tension a booth needs, but there can be no accounts and no network — so the Top 5 lives in `localStorage`, arcade-style, with 3-letter initials.

These constraints became the acceptance criteria for everything that followed. When the AI proposed design elements, the test was never "is this cool?" but "does this survive a booth?"

## 2. Decompose, then delegate

The build was split into explicit work packets, each with its own inputs and checks:

1. **Design packet** — turn the constraints table into concrete mechanics: one verb (*click the blue circles*), scoring that scales inversely with target size, a combo multiplier (+0.5× per 8-hit streak, capped at ×5), red trap targets that cost −50 points and break the combo, and a difficulty ramp expressed as linear curves (spawn interval, target lifetime, concurrency, trap rate) over round progress.
2. **Implementation packet** — one agent wrote the whole game as three files: `index.html` (start / game / end screens), `style.css` (Cloud9 navy + sky-blue theme, targets painted with CSS radial gradients), and `game.js` (a single IIFE: game loop, scoring, WebAudio-synthesized sound effects, Top 5 persistence). Deliberately no framework and no bundler — for a three-file deliverable, the source *is* the product, and a build step would only add failure modes.
3. **Verification packet** — described below; this is where the workflow earned its keep.
4. **Documentation packet** — README and methodology written from the actual build record, not from the plan.

Each packet was small enough to be checked independently. When something was wrong, we knew which packet it belonged to.

## 3. Verification is a loop, not a vibe

AI-generated code that "looks right" is the main failure mode of this kind of workflow, so verification was mechanical and layered:

- **Syntax gate.** `node --check game.js` before anything else. Generated code that does not parse does not get reviewed — it gets regenerated.
- **DOM contract check.** The script references 21 element IDs in `index.html`. These were cross-checked programmatically, one by one, against the markup. This is exactly the class of bug — a renamed ID, a missing node — that a human skimming the code misses and a player finds in the first ten seconds.
- **Served, not opened.** The game was served over a local HTTP server (`python3 -m http.server`) and every file in the repo was confirmed to return HTTP 200 — because `file://` and served contexts differ (module rules, storage behavior), and the deployed version is the served one.
- **Behavioral smoke test.** A full round was played through: start → play → end screen, including trap and miss penalties, leaderboard save and reload persistence, mute persistence, and Space-to-restart.
- **Edge-case review.** Static review of the un-fun cases: resizing the window mid-round (target positions are computed per spawn from the live bounding rect, so this is safe), `localStorage` unavailable in a locked-down kiosk browser (all access is wrapped in try/catch; the game degrades instead of dying), and rapid restarts (previous timers are cleared before a new round starts).

Two design decisions came directly out of this verification mindset rather than from the design packet. The round clock is deadline-based (`performance.now()` against an end timestamp) instead of a decrementing interval timer, because interval timers drift and a drifted 60-second round is a fairness bug in a leaderboard game. And sound effects are synthesized with oscillators — pitch rises with combo — because "download five audio files" is five ways for a booth laptop to play silence.

## 4. Who did what

**The human (entrant) owned:**

- Choosing the category and the concept, and approving the constraints table before code existed.
- The red lines: no entry fees, eligibility checked against the official rules first, no fabricated evidence of any kind.
- Acceptance: playing the build and judging it against the booth scenario, not against a feature checklist.

**The AI agents owned:**

- Decomposing the constraints into mechanics and tuning numbers.
- Writing all of the code, CSS, and documentation.
- Running the verification loop and reporting results factually — including reporting what was *not* yet done.

**The JetBrains packaging pass, recorded plainly:** the hackathon requires the project to be built with a JetBrains tool. The game was written in an agent workflow and then opened in **WebStorm 2026.3.1** (Build `263.8311.213`) for a final review and verification pass (JetBrains AI / Junie was not used in this session). That pass caught an unguarded `localStorage.getItem` call in `game.js` (`Sound.muted` initialization), which was wrapped in `try/catch` via `loadMuted()`, and the build was re-verified in a live browser over local HTTP. Full details are recorded in `METHODOLOGY.md`.

## 5. What we took from it

- **Constraints first, code second.** A one-page constraints table did more for the final quality than any prompt engineering. The agents rarely produced booth-inappropriate ideas because the booth was defined before they started.
- **Verification scales better than generation.** Writing 600 lines of game code is the easy part for an AI. The workflow's real value was the cheap, repeatable checks — syntax, DOM contract, served smoke test — that turn "probably works" into "was observed working."
- **Small packets, honest status.** Every work packet ended with a factual report: what exists, what was tested, what is still open. A workflow where the AI says "not done yet" when it is not done yet is one a human can actually steer.

The game itself is three files and zero dependencies. The workflow that produced it is the real submission here — and it is deliberately boring: decompose, generate, verify, report. Boring is what survives contact with an event booth.
