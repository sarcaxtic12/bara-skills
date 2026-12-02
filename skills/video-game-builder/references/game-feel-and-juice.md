# Game Feel & "Juice" Reference

Great games feel alive before you even understand the rules. Apply these concrete techniques to turn functional mechanics into tactile joy:

## 1. Tactile Micro-Feedback

- **Placement Bounce**: When an item lands (dough, topping, plate), animate its scale from `1.28 -> 0.92 -> 1.0` over ~180ms with slight random rotation (`±15°`) so organic items look handcrafted rather than robotic.
- **Hover & Affordance**: Interactive bins, tools, and drop zones should lift subtly (`translateY(-2px)`), glow with a warm highlight border, and change cursor to indicate the active tool.
- **Screen & Register Punch**: Trigger a subtle 2–4px micro-shake on heavy impacts (trashing an item, burnt alarm, Fever activation) and pop-scale the cash register counter whenever coins land.

## 2. Particle Vocabulary

Keep particles lightweight (pooled or capped at ~120 active particles):

- **Flour Puff**: 8–12 soft translucent cream circles expanding outward with drag (`vx *= 0.92`) and fading alpha.
- **Oven Embers**: Slow-rising warm orange/gold sparks drifting upward inside the hearth.
- **Steam Wisps**: Soft sinusoidal curving cream wisps rising off freshly baked items on the cutting board.
- **Burnt Smoke**: Dark charcoal expanding puffs pulsing upward when a cooking timer crosses into danger.
- **Coin Arcs**: Gold coins launched from the served customer along a quadratic Bezier curve directly into the HUD coin counter, incrementing the displayed total on impact.
- **Perfect Burst**: Radial golden stars + confetti sparks + floating callout (`PERFECT!`, `CHEF'S KISS!`, `FEVER x2!`).

## 3. Procedural Web Audio Palette

Never spam harsh square waves. Shape envelopes cleanly with gain ramps (`exponentialRampToValueAtTime`) and filtered noise:

- **Soft Thump / Dough Slap**: Low sine pitch drop (`140Hz -> 48Hz` in 90ms) + short low-passed white noise burst.
- **Swirl / Spread**: Band-pass filtered noise (`700–1200Hz`) modulated gently during pointer movement.
- **Topping Plop**: Short sine/triangle chirp (`260Hz -> 420Hz`) scaled along a pentatonic progression (`C5, D5, E5, G5, A5, C6`) as consecutive toppings land.
- **Oven Ding**: Layered harmonic bell (fundamental `1046Hz` + overtone `2093Hz` + `3136Hz`) with long gentle decay (~650ms).
- **Rotary Slice Crunch**: Short high-pass filtered noise burst (`2500Hz+`) with crisp 40ms attack/release.
- **Cash Register Ka-Ching**: Crisp metallic transient + bright major triad arpeggio (`E5 -> G#5 -> B5 -> E6`).
- **Gentle Warning Tick**: Soft woodblock/pulse double-tap when a customer or oven slot enters the red zone (throttled so it never annoys).

## 4. Visual Hierarchy & Ergonomics

- **Warm Foreground, Receded Background**: High-contrast focal surfaces (marble prep slab, glowing pizza, bright toppings) over textured, slightly darker framing surfaces (brick wall, espresso wood, warm shadows).
- **At-a-Glance Tickets**: Use unmistakable ingredient icons, half-and-half split diagrams, bake color chips, and slice icons instead of dense paragraphs.
- **Zero-Modal Flow**: Show quick feedback pops in-world above served customers so the player never has to click "OK" mid-shift.
