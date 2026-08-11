# Project: Space Station Remake — Screens: Start & Station Status

Companion to `space-station-phase1-data-model.md` (entities/fields),
`space-station-economics.md` (numbers), and `space-station-content-design.md`
(flavor/narrative). This document covers screen composition specifically —
what appears on-screen and how it's built — for the two screens discussed
so far. Not exhaustive; more screens will get their own sections here as
they're designed.

---

## 1. Setup / Start Screen

- Includes a how-to/help section, reachable before any name is entered.
- The player may optionally type a Station Director name. Navigation past
  this screen requires an explicit approve/confirm step, but the name
  field itself may be left blank.
- If left blank, the player is referred to as "Station Director" alone
  throughout the game (no name interpolated) rather than leaving a stray
  space or blank in the "Station Director {name}" string used elsewhere.
- On approval, the app navigates to the Station Status screen.
- The game title is rendered as real text in-app (a Google Font), not
  baked into the background artwork — deliberately, since baked-in AI-
  generated text has been unreliable throughout this project's art pipeline
  (garbled labels on multiple finalized assets).

### Background art

Final approach: a single abstract circuit-texture image — a flat,
straight-on close-up of a glowing sci-fi tablet screen, isolated product
photography with no room, floor, walls, or environment. No planet or
station imagery in the background at all; earlier plans (an Earth
backdrop, a composited station overlay, a full control-room terminal)
were all tried and abandoned after repeated rendering failures (Earth
and starfield/nebula renders kept adding hallucinated terrain/cloud
texture; terminal framing kept pulling in a full control-room scene
instead of a close-up).

What got it working: switching the object from "terminal" to "tablet"
(a different, more product-photography-associated training association),
combined with the same "isolated studio photography, no environment, no
room, no walls" language that had already solved an identical
full-environment problem on `it-server-set`. The player's own name entry,
settings, and the game title all render as real in-app UI on top of this
texture — nothing functional is baked into the art.

Final source prompt (generated at `--ar 9:16`, portrait; the 16:9
landscape version is a direct 90° rotation of the same image, not a
separate generation):
```
Product photography, extreme close-up of a futuristic sci-fi tablet's
glowing screen, filling the entire frame edge to edge, no visible
bezel, no hand, no floor, no room, no walls, no environment - screen
surface only, soft blue-white ambient glow, gentle abstract
circuit-like patterns, no legible text, subtle glass reflection
catching light, isolated black background, photorealistic --no text
watermarks logos room floor walls environment bezel hand --ar 9:16
--stylize 400 --v 7
```

The raw render included a glowing border/frame around the texture; that
border was manually cropped out afterward (not part of the prompt
result), and the crop was resized to land on exact 9:16 in the process.

Delivered as two orientation variants: `start-screen_landscape.webp`
(1920×1080) and `start-screen_portrait.webp` (1080×1920) — see the
image-naming-convention doc.

---

## 2. Station Status Screen

Draft field list (not exhaustive — expect additions as other screens get
designed):

- Budget: cash on hand.
- Rings completed, by player-given name and slot number (slots 1, 4, and 8
  are the fixed mandatory rings; 2/3/5/6/7 are player-built).
- Station mass, mass balance (0.00–1.00), total angular momentum.
- Heat radiator efficiency (reads mass balance, per the thermal display
  system) — station-wide summary here; the full per-ring/per-spindle
  breakdown lives on each ring's own status tab.
- Attitude-jet correction: Newtons required, Newtons currently applied,
  the remainder, and a ticks-to-correction countdown — so the player can
  watch the correction happen rather than only seeing mass balance jump.
- Crew count and additional crew needed.
- Station worth = treasury + sum of `currentSellValue` across all
  `StationInventoryItem` rows. Confirmed.
- Food and water on hand; fuel counts.
- Reputation (`reputationGlobal`).
- Current in-game date (from `GameClock`).
- Other purchase-item counts, using each item's actual defined starting
  value (treasury, PV array fill %, starting fleet composition, debt
  interest rate, etc. are fixed-per-difficulty figures already specified
  in `space-station-economics.md` and `space-station-mining-operations.md`
  — not a generic pseudorandom roll across the board; only a few specific
  things, like guest stay length and trip-profit variance, are actually
  randomized).
- Easy-mode only: a nudge suggesting a tourist-arcade ring as a good first
  build (it's an income-producing ring type; moderate/hard modes get no
  such hint, by design).
- Private-suite occupancy summary, reading the starting-occupancy-by-
  difficulty table in `space-station-economics.md` section 19.
- Small-ship status: docked / outbound-to-mining / inbound-from-mining
  counts, value of inbound minerals, and each in-transit ship's ETA
  (reads the `weeksUntilArrival` field on Ship).
- Navigation: swipeable tabs to the other screens, plus a secondary access
  method (menu button, dot indicator, or grid overview) alongside swipe,
  since swipe-only navigation gets error-prone once the tab count climbs.
