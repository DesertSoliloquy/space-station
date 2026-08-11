# Project: Space Station — Phase 6a Addendum: Orbital Private Suites

Read `space-station-economics.md` section 19 first if you haven't
already. This adds orbital suites to the purchase screens Phase 6a
already built — that section's own build-plan note says suites belong
in Phase 6, which got missed when the original Phase 6a file was
scoped. Everything else in Phase 6a stays as-is; this only adds a new
purchase tab.

**First, check something before building anything new:** the starting-
occupancy-by-difficulty rule (Easy: 2 of 4 suites occupied at game
start, Moderate: 1, Hard: 0 — from `space-station-economics.md` section
19's starting-occupancy table) should already be reflected in the
save data the Phase 1 new-game initializer creates. Confirm whether
that's actually the case. If it's not — if new games currently start
with zero suites regardless of difficulty — that's a small Phase 1 gap
that needs fixing alongside this addition, not a new Phase 6a bug.

---

## What Claude Code will do

1. Add a Suites purchase tab, using the 4 images now in
   `/assets/suites/` (`.webp`, per the format switch).
2. Purchase mechanic, per economics.md section 19: $420M per suite,
   maximum 4 total (one per variant), single confirm-button pattern
   (not the quantity-stepper style used for medical/food) — larger
   cards showing interior detail, per that section's UI note.
3. On purchase, add $1.8M/week maintenance for that suite as a new
   recurring treasury expense in the tick engine, alongside ring
   operating costs, payroll, and ship operating costs already there.
4. Wire rental income by suite luxury level, per economics.md section
   19's rental-pricing table.
5. If the difficulty-based starting occupancy check above turned up
   a real gap, fix the Phase 1 initializer so new games correctly seed
   the right number of already-occupied suites for the chosen
   difficulty, each already generating rental income from turn one.
6. Confirm this doesn't disturb anything already working in the rest
   of Phase 6a — this should be a pure addition, not a modification of
   the existing equipment purchase flow.
7. Stop here and wait.

---

## What you'll do

1. Confirm the Suites tab appears and shows all 4 images correctly.
2. Purchase one suite (if treasury allows — $420M is a real expense,
   so check your current treasury first). Confirm it deducts correctly
   and a new $1.8M/week maintenance line appears after advancing a
   week.
3. Check whether your current save already had starting suites
   occupied matching your difficulty, or whether that got fixed as
   part of this addendum — either way, confirm the number now matches
   what section 19 specifies for your difficulty.
4. Confirm rental income from any occupied suite (starting or newly
   purchased) shows up as real income, not a placeholder.

---

## Checkpoint

**Success looks like:** all 4 suite images display, purchasing works
and correctly gates on affordability, maintenance and rental income
both tick correctly, and starting occupancy matches your difficulty.

- If starting occupancy was wrong and stayed wrong after this: worth
  stopping on, since that's a Phase 1 data gap, not just a missing UI
  tab.
- Anything else: copy the exact error text and we'll work through it.

Once this checks out — commit, push to GitHub, then let me know.
