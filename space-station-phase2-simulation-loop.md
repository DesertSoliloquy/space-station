# Project: Space Station — Phase 2: Core Simulation Loop

Read `space-station-roadmap.md` and `space-station-phase1-data-model.md`
first if you haven't already. Phase 1's database and data structures are
already in place; this phase makes time actually pass and a few core
numbers change because of it. Still no real screens or polish — just
proof that the simulation itself is alive.

---

## What Claude Code will do

1. Build the tick engine: a recurring timer that advances `GameClock`
   forward by one in-game week every 20 real minutes, per the ratio
   already defined in the data model doc. On each tick, in this order:
   - Advance `GameClock.gameCurrentDate` by one week.
   - Accrue budget: apply that difficulty's baseline weekly income and
     weekly expenses to the treasury (use the starting-difficulty
     figures from `space-station-economics.md`; no player purchases or
     random events factor in yet — this phase is intentionally just the
     baseline hum of the station running, not the full economy).
   - Advance crew tenure: increment a simple counter tracking how long
     each named `CrewLeader` has served, so there's a second value
     besides the budget that visibly changes over time.
2. Add a debug-only screen (not part of the real game UI, just for this
   checkpoint) showing three plain numbers, unstyled is fine:
   - Current game date
   - Current treasury total
   - Total combined crew tenure (or any one simple aggregate — doesn't
     need to be meaningful yet, just needs to move)
3. Add one debug button on that same screen: "Advance 1 week." Pressing
   it should trigger exactly one tick immediately, running the same
   logic as a real 20-minute tick, so the three numbers on screen change
   right away. This is what makes the checkpoint testable in a couple of
   minutes instead of requiring an actual real-time wait.
4. Confirm the automatic 20-minute timer is also genuinely running in
   the background (not just the manual button) — leave the app open and
   idle for at least one real tick interval as part of your own
   self-check before handing this to the person.
5. Stop here and wait.

---

## What you'll do

Mostly watching, this time. Once Claude Code says it's ready:

1. Open the app on your phone the same way as Phase 0.
2. You should land on the plain debug screen with three numbers and one
   button.
3. Tap "Advance 1 week" a few times in a row. Each tap should change all
   three numbers — the date moves forward, the treasury number goes up
   or down, and the crew number ticks up.
4. Optional but worth doing once: leave the app sitting open, untouched,
   for about 20-25 minutes. The numbers should change on their own, even
   without you tapping anything — that's confirming the real background
   clock works, not just the manual test button.

---

## Checkpoint

**Success looks like:** tapping the button visibly changes all three
numbers every time, and leaving it alone for ~20 minutes changes them
too, without any tap at all.

- If both of those work: tell me, and we move to Phase 3 — the first
  phase with a real screen to look at again.
- If the button works but the automatic 20-minute change doesn't: that
  likely means the manual trigger works but the background timer isn't
  actually running — tell me that specifically, since it's a different
  problem than the numbers not changing at all.
- If anything errors or nothing changes even with the button: copy the
  exact error text (or describe exactly what you see) and we'll sort it
  out before moving forward.
