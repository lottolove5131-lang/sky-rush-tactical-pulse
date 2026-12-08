# SKY RUSH: Tactical Pulse — Esports Event Booth Mini-Game

Built for **Cloud9 x JetBrains: Sky's The Limit Hackathon 2026 (Category 3: Event Mini Game)**.

## What It Is
A zero-install, 45-second arcade reflex mini-game engineered specifically for high-throughput live esports booth lines (LCS / VCT activations). Visitors step up, tap or click immediately, complete three 15-second esports micro-drills, and post their 3-letter tag to the persistent booth leaderboard.

## Three 15-Second Booth Phases
1. **Phase 01 — Flick Pulse (0–15s)**: Fast-paced aim drill with cyan standard targets, 2x gold critical orbs, and red decoy hazards.
2. **Phase 02 — Smite Lock (15–30s)**: Objective HP execute timing drill (Baron Nashor, Elder Dragon, Rift Herald) — tap or hit `SPACE` inside the golden smite zone.
3. **Phase 03 — Overdrive 2x (30–45s)**: Moving hybrid targets with a 2x fever multiplier for dramatic booth finishes.

## Booth-Ready Features
- **Automatic Attract Mode**: 12 seconds of inactivity launches an autonomous demo loop so idle booth monitors stay kinetic; any tap or click jumps straight into live play.
- **Spectator HUD Toggle**: One-click layout switch tailored for oversized booth displays and crowd visibility.
- **Zero-Dependency Web Audio SFX**: Synthesized hit, critical, smite-steal, and miss sound cues with mute toggle and zero copyright risk.
- **Persistent Booth Leaderboard**: LocalStorage top-8 high-score board with 3-character tag entry and one-click booth reset.

## Running Locally
Open `index.html` directly in any modern browser or serve statically:
```bash
npx serve .
```
