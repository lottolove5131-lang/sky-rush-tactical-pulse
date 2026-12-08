# Devpost Submission Pack — Cloud9 x JetBrains: Sky's The Limit Hackathon 2026

- **Project Name:** `SKY RUSH: Tactical Pulse`
- **Tagline (<=200 chars):** `Zero-install 45-second esports tournament booth reflex challenge with 3 pro-inspired micro-drills, auto Attract Mode, Spectator HUD, and persistent booth leaderboard.`
- **Category:** `Category 3: Event Mini Game` (+ Bonus: `Best AI Workflow Story — $1,000`)
- **Live Playable Demo:** `https://lottolove5131-lang.github.io/sky-rush-tactical-pulse/`
- **GitHub Repository:** `https://github.com/lottolove5131-lang/sky-rush-tactical-pulse`
- **Public YouTube Demo Video (`한 자리 필름`):** `https://youtu.be/n7hxuhYd0ps`
- **Built With:** `html5`, `canvas`, `javascript`, `css3`, `web-audio-api`, `github-pages`, `jetbrains-ai`, `playwright`

---

## Inspiration
Live esports tournament booths (LCS, VCT, fan fests) have one ruthless constraint: **throughput**. If a booth mini-game requires an account login, a 2-minute tutorial, or a 5-minute match, the line stalls and fans walk away. Meanwhile, idle screens look dead between players.

We built **SKY RUSH: Tactical Pulse** to solve both problems at once: an instant, zero-install **45-second esports reflex arena** that switches automatically into a kinetic **Booth Attract Demo** after 12 seconds of inactivity and drops any fan straight into live gameplay on their very first tap or click.

## What It Does
- **Three 15-Second Esports Micro-Drills (45s Total Turnover):**
  1. **Phase 01 — Flick Pulse (0–15s):** Rapid-fire aim drill with cyan targets, 2x gold critical orbs, and red decoy hazards that punish reckless clicking.
  2. **Phase 02 — Smite Lock (15–30s):** Objective execute timing challenge (Baron Nashor, Elder Dragon, Rift Herald) — hit `SPACE` or tap inside the golden smite window to secure the steal.
  3. **Phase 03 — Overdrive 2x (30–45s):** High-speed moving hybrid targets with a 2x fever multiplier for dramatic crowd-pleasing finishes.
- **Built for Physical Tournament Booths:**
  - **Auto Attract Mode (12s idle):** Autonomous demo bot plays live targets so unattended monitors stay electric; any click immediately starts a real 45s run.
  - **Spectator HUD Mode:** One-click oversized high-contrast HUD tailored for big booth TVs so fans waiting in line can cheer on live combos and reaction times (`ms`).
  - **Zero-Dependency Web Audio SFX:** Procedurally synthesized hit, critical, smite-steal, and miss sound effects — zero external audio assets, zero copyright risk, instant mute toggle.
  - **Persistent Booth Leaderboard:** LocalStorage top-8 high-score board with 3-letter arcade tag entry (`BLB`, `ZVN`, `OXY`, `C9F`) and a one-click reset button for booth staff.

## How We Built It (Best AI Workflow Story — Bonus Track)
We designed an end-to-end **AI-assisted iterative game engineering loop** combining JetBrains IDE workflow discipline with rapid browser verification:
1. **Constraint-First Specification:** Before writing a single line of game code, we locked booth-floor KPIs: `<1s` load time, `0` external dependencies, `45.0s` strict match cap, `12s` attract-mode trigger, and `>=60fps` Canvas rendering on modest booth laptops/tablets.
2. **Modular Pure-JS Architecture (`game.js` + `style.css` + `index.html`):** We separated the state machine (`STANDBY`, `ATTRACT`, `PLAYING`, `GAMEOVER`), phase scheduler, Web Audio synth, and Canvas renderer so each phase could be tuned independently without regressions.
3. **Automated Browser Playtesting & Visual QA:** Instead of eyeballing only the start screen, we drove the live app with headless Playwright to trigger Attract Mode, verify zero console errors, capture `preview_start.png` and `preview_gameplay.png`, inspect target contrast and reaction-time telemetry (`AVG REACT ms`), and record gameplay footage.
4. **Zero-Friction Static Deployment:** Published straight to GitHub Pages with `.nojekyll` and zero build-step lock-in so any booth staff member can open a single URL (or run offline locally) in seconds.

## Challenges We Ran Into
- Balancing **Phase 02 (Smite Lock)** timing windows so casual booth visitors feel the adrenaline of a clutch steal while competitive players can chase sub-200ms averages.
- Making **Attract Mode** transition seamlessly into a clean live game on the very first tap without accidentally registering the wake-up click as a miss.
- Keeping **Web Audio synthesis** crisp across Chrome/Safari autoplay policies by unlocking `AudioContext` on the first user gesture.

## Accomplishments That We're Proud Of
- **Zero dependencies, sub-35 KB total bundle** (`index.html` + `style.css` + `game.js`) running smoothly at 60fps on desktop and touch tablets.
- Authentic esports energy tailored specifically to Cloud9's tournament booth reality — including live reaction-time telemetry, Smite steals, and a Spectator HUD toggle.

## What's Next
- Optional QR code share card at the end of each 45-second run so fans can post their reaction time (`ms`) and booth rank to social media.
- Dual-screen WebSocket sync for side-by-side 1v1 head-to-head booth showdowns.
