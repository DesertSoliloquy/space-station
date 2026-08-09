# Project: Space Station — Phase 3: Start Screen and Station Status Screen

Read `space-station-roadmap.md`, `space-station-screens.md`, and
`space-station-image-naming-convention.md` first if you haven't already.
This phase replaces the plain debug screen from Phase 2 with the first
two real, finished-looking screens. Phase 2's tick engine underneath
doesn't change at all — this phase is purely about building the
presentation layer on top of it.

Scope note: the Station Status screen's full design (in
`space-station-screens.md`) includes fields that depend on systems not
built yet — rings, ships, private suites, mass/angular-momentum
physics. Build the full layout with a slot for every field, but only
wire real data into the ones Phase 1 and 2 already produce (game date,
treasury, crew count/tenure). Everything else shows a clearly-labeled
placeholder ("—" or "Coming soon") rather than a fabricated number or a
missing field. Multi-screen swipe/tab navigation is also deferred —
there's only one real destination screen so far, so a full tab bar has
nothing to switch between yet. Don't build it now; it belongs with
whichever later phase adds the second real screen.

---

## What Claude Code will do

### Start screen
1. Add the two finished background images (`start-screen_landscape.png`,
   `start-screen_portrait.png` — the person will tell you where these
   live on their machine if they're not already in the project) and
   display the correct one for the device's current orientation.
2. Render the game's title as real text on top of the image, using a
   Google Font (any clean, legible sci-fi-appropriate one is fine to
   choose) — not baked into the art, per the design doc.
3. Add a text field for an optional Station Director name, plus an
   approve/confirm button. Leaving the field blank and confirming is
   valid — don't require text to proceed.
4. Add a how-to/help button, reachable before the name is entered. Its
   content can be a simple placeholder screen for now ("How-to content
   coming soon") — the actual instructional text hasn't been written
   yet and isn't part of this phase.
5. On confirm, save the name (or lack of one) and navigate to the
   Station Status screen. Nothing should be reachable by swiping or
   tapping back past this screen before confirming.

### Station Status screen
6. Build the full field layout from `space-station-screens.md` section
   2, in whatever arrangement reads cleanly on a phone screen — tabs or
   a scroll are both fine, your call.
7. Wire real, live data (pulled from the store, updating as Phase 2's
   tick engine runs) into: current game date, treasury/budget, and a
   crew count or tenure figure. If the Station Director name was
   entered, display "Station Director {name}" somewhere visible; if
   blank, just "Station Director."
8. Every other field slot (rings, mass/angular momentum, heat radiator,
   ships, private suites, station worth, food/water/fuel, and the rest)
   should be visibly present but show a placeholder value, not a fake
   number and not a missing gap in the layout.
9. Stop here and wait.

---

## What you'll do

1. Tell Claude Code where the two start-screen image files are on your
   computer, if they aren't already in the project folder.
2. Open the app the same way as before.
3. You should land on the start screen — the tablet-circuit art filling
   the screen, the game's title rendered as real text over it, a name
   field, and a confirm button.
4. Try the how-to button first, then back out of it.
5. Try confirming with a name typed in, and separately (on a fresh
   launch, if easy to do) confirming with the name left blank — both
   should work and both should land you on the Status screen.
6. On the Status screen, confirm: the game date and treasury numbers
   match what Phase 2 was already showing you (just prettier now), and
   every other field has some visible placeholder rather than being
   blank or missing.

---

## Checkpoint

**Success looks like:** the start screen displays correctly in your
phone's current orientation with the real art and real title text, both
the blank-name and named-name paths reach the Status screen, and the
Status screen shows live numbers for date/treasury/crew alongside
clearly-placeholder values for everything else.

- If all of that holds: tell me, and we move to Phase 4 — building
  rings for real.
- If the art doesn't show, or shows the wrong orientation's image: tell
  me which one displayed and which way your phone was held.
- If confirming with a blank name breaks something: that's a real bug
  worth stopping on, not a skip-it-for-later issue — it was explicitly
  supposed to work.
- Anything else: copy the exact error text and we'll work through it
  together.
