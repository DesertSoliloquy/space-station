# Project: Space Station — Phase 7b: Real Events and Factions

Read `space-station-content-design.md` Parts 2 and 4, and section 5.5,
first if you haven't already. This replaces Phase 5's debug "generate
test task" button with real, varied content — everything here requires
an actual player decision, unlike Phase 7a's purely informational
newspaper content.

---

## What Claude Code will do

1. Build faction event generation, feeding real tasks into the
   existing morning-meeting queue from Phase 5 (approve/reject, cost
   and timeframe, sorted by duration — same mechanism already built,
   just real content instead of the placeholder):
   - **Megacorp** — recurring hindrance or help events (content-design
     Part 2's ~8 hindrance / ~20 help framing — exact numbers there are
     a rough count, not a hard-coded list, so build a reasonable
     variety rather than exactly 8 and exactly 20).
   - **Pirates/Smugglers** — occasional theft events (reduces station
     supplies/income) and occasional black-market sale offers
     (inferior goods, cheaper than normal).
   - **Belter/Asteroid Collective** — occasional labor-union friction
     events.
   - **Martian Colonial Authority** — on Hard difficulty only: asteroid
     belt mining interference (temporarily reduces mining yield or
     increases transit time) and research interference (delays a
     pending patent). On any difficulty: the mining-craft-seizure event
     from section 5.5 (removes some mining craft outright, reduces
     belt yield for a caution period after) — this one fires a few
     times per game, not tied to difficulty, and generates its own
     paired station-log entries (seizure notice, then a resumed-
     capacity notice when the caution period ends) — this reuses Phase
     7a's paired-entry mechanic, so build on that rather than a new one.
2. Build the neighbor-station catastrophic-failure rare event (Part
   4.1): a fund/don't-fund decision for refugee evacuation, with
   reputation/tourism/crew-defection consequences either way. Track
   refugee headcount and expenses if funded; refugees become
   recruitable crew; funding costs get reimbursed gradually over time
   by Earth government or the disabled station.
3. Build the Science & Education patent system (content-design 5.1): a
   periodic discovery roll surfaced by the Science Director at the
   morning meeting, approve/reject with a modest research-continuation
   cost, resolving into small recurring royalty income if approved.
4. Add a public financial disclosures screen (Part 3) — a simple
   comparison view of the player's station against rival factions'
   published figures. Keep this lightweight; it's a comparison display,
   not a new economic subsystem.
5. If anything here implies a deeper faction standing/reputation
   tracking system beyond firing individual events, stop and ask rather
   than inventing one — the design docs describe these as recurring
   independent events, not a relationship meter, but flag it if the
   actual content makes that feel wrong once it's running.
6. Leave Phase 5's debug test-task button in place if convenient, or
   remove it now that real generation exists — your call, doesn't
   affect gameplay either way.
7. Stop here and wait.

---

## What you'll do

1. Use "Advance 1 week" repeatedly — this phase needs real ticks to
   see variety, similar to Phase 7a.
2. Watch the morning meeting for a real event to appear (not the old
   placeholder). Approve one, reject another, and confirm treasury
   responds correctly either way.
3. If you're on Hard difficulty, specifically watch for a Martian
   interference event and confirm it actually affects mining yield or
   a pending patent, not just cosmetic text.
4. If a mining-craft-seizure event fires, check the Station News screen
   for the paired notice-then-resolution entries from Phase 7a's
   mechanism.
5. Check the financial disclosures screen shows your numbers alongside
   at least one rival faction's.

---

## Checkpoint

**Success looks like:** varied real events reach the morning meeting
and behave correctly on approve/reject, Hard-mode Martian interference
actually affects the systems it's supposed to, a mining-craft seizure
(if one fires) produces a correct paired log entry, and the
disclosures screen shows real comparative numbers.

- If every event that fires is the same one repeating: worth stopping
  on — that means only one generator is actually wired in.
- If a Hard-mode interference event shows up but doesn't measurably
  change mining yield or patent timing: also worth stopping on, since
  that's flavor without function.
- Anything else: copy the exact error text and we'll work through it.

Once this checks out — commit, push to GitHub, then let me know. That
closes out Phase 7 entirely, and Phase 8 (prospecting and alien
discoveries) is next.
