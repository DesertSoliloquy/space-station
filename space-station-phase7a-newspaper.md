# Project: Space Station — Phase 7a: Newspaper and Station Log

Read `space-station-content-design.md` Part 5, sections 5.3-5.4 and
5.7-5.10 first if you haven't already — that's where all the actual
content for this phase lives (crew morale events, newspaper rumors,
bear sightings, the parrot, paired entries, guest reviews). This phase
is a content-generation and display system, not a decision-making one
— nothing here requires the player to approve, reject, or spend
anything. Phase 7b covers everything that does.

**Scoping note:** the 60 crew morale events (section 5.3) are treated
as newspaper/log entries here, not morning-meeting tasks — they're
narrative color, not economic decisions, so they belong with the rest
of this phase's content rather than Phase 5's meeting queue.

---

## What Claude Code will do

1. Build a station log data table: timestamp (game date), category,
   text, and optionally a ring/location reference.
2. Build the generation engine: each tick, roll against the various
   weighted content pools and add entries when they hit. Sources, all
   from content-design.md Part 5:
   - Crew morale events (5.3) — the 60 approved ones
   - Comic newspaper rumors (5.4) — explicitly flagged as not-serious
   - Recurring community-board posts (5.4) — missing pets, escaped
     agricultural animals, escaped predators, free puppies
   - Recurring club/hobby notices (5.7) — needs a day/time slot filled
     per notice
   - One-time special events (5.7) — using the same name-pool-slot
     pattern as crew morale events
   - Facilities/incident notices (5.7) — templated with ring/level/
     location slots
   - Bear sightings (5.7) — both the curated 25-entry pool AND the
     mad-lib generator (20 activities × 20 locations) active
     simultaneously, independent of each other, low probability
   - The overheard parrot (5.7) — weighted line pool, "Read more
     books!" weighted heaviest
3. Build the paired-entry mechanic (5.9): entries flagged `paired:
   true` with `followupDelay: 1` publish a second entry exactly one
   game-week after the first. Implement the one canonical hard-coded
   example from that section verbatim (the private-suite towel-review
   story) — low probability (~0.3 per game lifetime), requires an
   occupied suite, fires at most once per game. No gameplay
   consequence beyond the suite becoming vacant afterward, per the doc.
4. Build the guest review dot system (5.10): 0-8 dot scale, the exact
   gradient colors specified, empty-dot styling for unused slots.
   Reviews come from occupied orbital suites (built in the Phase 6a
   suites addendum) — each occupied suite periodically generates a
   review using this system. If the tourist/arcade ring has been
   built, it can also generate simpler general tourist reviews using
   the same dot system, on a separate, lighter-weight cadence.
5. Route 0-3 dot reviews into Phase 5's existing morning-meeting queue
   as an informational item (not requiring approval — same "no player
   action needed" pattern as the mining briefing). 0-dot reviews use
   the more urgent phrasing from section 5.10. Celebrity/suite reviews
   display separately from general tourist reviews, per that section.
6. Build a Station News / Log screen where the player can read recent
   entries, newest first.
7. Stop here and wait.

---

## What you'll do

1. Open the app and find the new Station News screen.
2. Use the "Advance 1 week" debug button repeatedly (a good number of
   times — this phase needs several ticks to see variety) and watch
   entries start appearing.
3. Confirm you see a genuine mix over enough ticks — not just one
   category repeating. Crew morale events, at least one newspaper
   rumor, and at least one bear sighting are the easiest to spot early
   since bear sightings alone have 400+ combinations.
4. If you have an occupied suite, keep advancing and watch for a guest
   review to appear with the dot rating displayed correctly.
5. If a review comes in at 3 dots or below, check the morning meeting
   — it should show up there too, informational only, no approve/
   reject needed.
6. The paired Venus/towel story is rare by design (~0.3 per game) — no
   need to specifically hunt for it, but if it does appear, confirm
   the follow-up entry lands exactly one week after the first.

---

## Checkpoint

**Success looks like:** the Station News screen fills in with varied
content over several ticks, guest reviews display with correct dot
styling, low reviews surface in the morning meeting as informational
only, and nothing in this phase ever asks for a purchase or approval
decision.

- If entries only ever come from one or two categories after a lot of
  ticking: worth stopping on — that likely means most of the content
  pools aren't actually wired in, just one or two.
- If a review shows up requiring approval/rejection rather than as
  pure information: that's a scope bleed from Phase 7b's territory,
  worth a stop.
- Anything else: copy the exact error text and we'll work through it.

Once this checks out — commit, push to GitHub, then let me know and
we'll move to Phase 7b.
