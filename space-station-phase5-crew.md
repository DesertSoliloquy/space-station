# Project: Space Station — Phase 5: Crew and the Morning Meeting

Read `space-station-roadmap.md` and `space-station-content-design.md`
section 1 first if you haven't already. Phase 2 already created one
named `CrewLeader` per starting ring as part of fixing that Phase 1 gap
— this phase builds the rest of the org chart on top of that existing
pattern, not from scratch.

**Scoping decisions, and why** (so it's clear what's deliberately left
out, not forgotten):
- The labor-union pay-renegotiation mechanic is economy-flavored (pay,
  inflation), so it's deferred to Phase 6 rather than built here.
- The "newspaper-only" roles (chief physician, nursing supervisor, and
  similar — see content-design.md section 1.1) never attend the
  morning meeting, and the newspaper system itself doesn't exist until
  Phase 7. Generating those roles now would just be names with nothing
  to do yet, so they're deferred to Phase 7 alongside the system that
  actually uses them.
- Real task-generating systems (crew morale events, patents, faction
  incidents) belong to Phase 7 and Phase 8. Phase 5 needs *something*
  to fill the morning-meeting queue for testing purposes now, so it
  gets a small debug tool rather than waiting on those later systems.

---

## What Claude Code will do

1. Expand `CrewLeader` generation to the full org chart from
   content-design.md section 1.1: some department heads are tied to a
   specific ring (medical → habitation-medical, agriculture →
   agriculture ring, and so on for any ring type with an obvious
   department match), others are station-wide and not tied to any one
   ring slot (commerce, HR, IT, security, logistics, transportation,
   AI systems). Use the same gender-balanced generated-name-pool
   approach Phase 2 already established — extend it, don't replace it.
2. Whenever Phase 4's ring-construction logic completes a new ring
   going forward, seed a named department head for it automatically,
   the same way the 3 starting rings already work. This connects
   Phase 4 and Phase 5 — a ring finishing construction should visibly
   grow the leadership roster, not just the station itself.
3. Add `CrewPool` aggregate numbers per ring for the ~3,000-3,500
   rank-and-file crew (not individually named) — split proportionally
   across departments in a way that's reasonable, doesn't need to be
   exact.
4. Add a leadership roster screen or section listing every named
   `CrewLeader`, their role, and their `tenureWeeks` (already ticking
   since Phase 2).
5. Build the morning-meeting mechanic: a queue of pending tasks, each
   with a cost and a timeframe, sorted by duration (shortest first,
   per content-design.md), with approve/reject actions. Approving
   deducts the cost from treasury; rejecting does nothing. Tie this
   into the existing tick engine so the queue is checked each time a
   week advances.
6. Add a debug-only "Generate test task" button that creates one
   simple placeholder task (e.g., "Routine ring maintenance," a small
   plausible cost and 1-2 week timeframe) into the queue on demand —
   clearly a testing stand-in, not real task content. Real, varied task
   generation arrives with Phase 7 and Phase 8's actual systems.
7. Wire the Station Status screen's crew count field to reflect the
   real total (named leaders + pool numbers combined) instead of
   Phase 3's placeholder.
8. Stop here and wait.

---

## What you'll do

1. Open the app and reach the Status screen as before.
2. Find the new leadership roster and confirm it shows department
   heads for your 3 starting rings plus the station-wide roles (not
   just ring-tied ones) — station-wide roles are easy to accidentally
   miss, so specifically check for at least one.
3. Build (or if you already have from Phase 4 testing) a 4th ring, and
   confirm a new named leader appears for it once construction
   finishes — this checks that Phase 4 and Phase 5 are actually
   talking to each other, not just each working alone.
4. Tap the debug "Generate test task" button. Confirm it appears in the
   morning-meeting queue with a cost and timeframe shown.
5. Approve one test task and confirm treasury drops by the right
   amount. Generate a second one and reject it — confirm treasury
   doesn't change that time.
6. Generate two or three tasks with different timeframes and confirm
   they're sorted shortest-duration-first in the queue.
7. Check the Status screen's crew count reflects a real total, not the
   placeholder from before.

---

## Checkpoint

**Success looks like:** the full org chart (ring-tied and station-wide)
is populated, a newly-built ring grows the roster automatically, the
morning-meeting queue accepts debug-generated tasks, approving and
rejecting both behave correctly, sorting is right, and the Status
screen's crew number is real.

- If station-wide roles are missing and only ring-tied ones showed up:
  worth stopping on specifically — that's the part most likely to get
  skipped by accident.
- If a newly-completed ring doesn't grow the roster: also worth
  stopping on, since that's the Phase 4/5 connection point working
  incorrectly.
- Anything else: copy the exact error text and we'll work through it.

Once this checks out — commit, push to GitHub, then let me know and
we'll move to Phase 6.
