---
name: video-game-builder
description: >-
  Guides the end-to-end design, art direction, tactile game-feel ("juice"),
  procedural Web Audio synthesis, architecture, and playtest verification of
  polished, addictive HTML5 Canvas and web-based video games. Use when the user
  asks to create, design, or polish a playable video game, arcade game, or
  restaurant/time-management simulation.
---

# Video Game Builder Skill

Use this skill whenever building an interactive, visually appealing, addictive video game from scratch. Never settle for flat boxes, unstyled buttons, or silent prototypes — aim for the polish, responsiveness, and craft of a published indie game.

## Phase 1: Concept & Addictive Core Loop

Before writing code, define these five pillars concisely:

1. **Core 30-Second Loop**: Input -> Tactile Execution -> Instant Feedback -> Escalating Reward.
2. **Flow-State Escalation**: Start approachable (teach mechanically through play, not walls of text) and ramp concurrent demands across rounds/days/waves.
3. **Risk-Reward & Combo Economy**: Pair clear loss aversion (impatient customers, burning food, lost multipliers) with explosive positive bursts (streaks, fever modes, tip combos).
4. **Meta-Progression ("Just One More Round")**: Persistent coins/stars unlocked between rounds that buy tangible upgrades altering pacing, capacity, or comfort (`localStorage` persistence).
5. **Cohesive Visual Theme**: Commit to a warm, memorable art palette, tactile surfaces (wood, marble, brick, neon, paper tickets), expressive animated characters, and bespoke typography.

See [Time-Management & Restaurant Blueprint](./references/time-management-blueprint.md) for genre-specific mechanics (orders, multi-station workflows, patience bars, oven/cooking gauges, and upgrade curves).

## Phase 2: Architecture & File Layout

Keep game logic decoupled from rendering and audio so every system stays testable and easy to tune:

```text
<game-project>/
├── index.html          # Semantic shell, typography, crisp responsive viewport
├── styles.css          # Tactile surfaces, animations, HUD styling, responsive layout
├── package.json        # Zero-friction local launch script
├── server.mjs          # Lightweight zero-dependency HTTP server for local play
└── src/
    ├── config.js       # Tunable constants, progression tables, recipes, upgrades
    ├── audio.js        # Procedural Web Audio SFX + toggleable ambient groove
    ├── state.js        # Pure game state, persistence, scoring, combo/fever math
    ├── renderers/      # High-DPI Canvas & SVG illustrators (entities, props, VFX)
    └── main.js         # Fixed/clamped-dt game loop, pointer/keyboard input, UI sync
```

### Engineering Rules

- **Clamped Delta Time**: Always cap `dt = Math.min((now - last) / 1000, 0.05)` so tab-switching never causes teleporting or instant burning.
- **High-DPI Canvas Scaling**: Scale canvas backing stores by `window.devicePixelRatio` and handle resize cleanly without blurring.
- **Zero-Friction Controls**: Support intuitive mouse drag/click interactions AND optional keyboard shortcuts; never force pixel-hunting or tedious repetition.
- **Works Offline & Locally**: Avoid brittle external image/audio hotlinks. Render bespoke vector/Canvas artwork and synthesize crisp Web Audio SFX so assets never 404.
- **Single-Screen Ergonomics**: Keep active stations spatially ordered left-to-right (Order -> Prep -> Cook -> Finish/Serve) so players scan shapes and colors at a glance without modal interruptions.

## Phase 3: Visual Craft & "Game Feel" (Juice)

Apply tactile polish to every single player interaction. Consult [Game Feel & Juice Reference](./references/game-feel-and-juice.md) during implementation:

- **Anticipation & Squash-Stretch**: Objects bounce on placement, settle with easing, and react physically to hover/drag.
- **Particle Systems**: Flour puffs, rising steam, oven sparks/embers, smoke alarms, flying crumbs, burst stars, and arcing gold coins into the register.
- **Color-Coded Urgency**: Universal green -> amber -> pulsing red states with subtle icon shake so players read urgency peripherally.
- **Synthesized Audio Feedback**: Unlock `AudioContext` on first user gesture; map sequential placements to an ascending pentatonic pitch curve; provide separate SFX and Music mute toggles.
- **Readable Celebration**: Non-blocking floating score badges (`+$18 PERFECT!`, `STREAK x4!`) and punchy end-of-round summaries with clear upgrade targets.

## Phase 4: Verification & Playtesting

Before presenting the game to the user:

1. **Syntax & Logic Check**: Verify all scripts parse cleanly and run a headless/browser check with zero uncaught console errors or page exceptions.
2. **Visual Inspection**: Open the live running game in a real browser, inspect the initial screen, active gameplay state, interactive mechanics (prep, cook, cut, serve), and end-of-round upgrade shop via screenshots.
3. **Responsiveness Check**: Confirm no overlapping HUD elements, clipped text, or off-screen stations at standard desktop viewport (`1280x800` / `1440x900`).
4. **Polish Pass**: Fix any visual clutter, dead zones, contrast issues, or sluggish timings observed during live playtesting.
