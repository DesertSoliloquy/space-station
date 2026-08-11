# Project: Space Station — Phase 7a Addendum: Suite Re-Rental

Adds one mechanic to Phase 7a (or the suite purchase system from the
Phase 6a suites addendum, if that's the cleaner place for it in the
code) before moving to Phase 7b: suites currently go vacant forever
once a guest leaves, which was never actually specified either place
it should have been. Without this, a $420M suite is a real financial
risk rather than the reliable income asset it's meant to be.

---

## The mechanic

1. When an occupied suite's `weeksRemaining` (or equivalent guest-stay
   counter) hits zero, the guest leaves and the suite becomes vacant —
   already true today.
2. Start a short vacancy timer: 1-2 weeks, pseudorandom.
3. When the vacancy timer expires, roll for re-rental: a high
   probability (85-90%) of getting a new guest that week. If it
   doesn't hit, re-roll the following week (and each week after) until
   it does — don't leave a suite vacant indefinitely, just let the
   exact week vary a little.
4. On re-rental, draw a new stay length from the same pseudorandom
   guest-stay-length weighting already used for the original occupants
   (economics.md section 19's 1-week/2-3-week/1-month/2-3-month
   distribution), and resume rental income at that suite's rate.
5. No hard "minimum 2 of 4" rule needed — the short vacancy window
   relative to typical stay lengths should naturally produce "usually
   2-3+ occupied" on its own once you run the numbers, without a rule
   that would need special-casing for players who own fewer than 4
   suites.

## Morning meeting integration

6. When a suite goes vacant, and again when it gets re-rented, add an
   informational entry to the morning meeting from the Director of
   Visitor Experience — same role already flagging low guest reviews
   in Phase 7a, same "no approval needed" pattern as that and the
   mining briefing.

---

## What you'll do

1. If you don't already have an occupied suite, purchase one and
   advance weeks until its guest's stay ends.
2. Confirm the suite shows vacant, and that the Director of Visitor
   Experience mentions it at the next morning meeting.
3. Keep advancing — confirm the suite gets a new guest within roughly
   1-2 weeks of going vacant, not immediately and not never.
4. Confirm the re-rental also gets mentioned at the morning meeting.
5. If you own more than one suite, let this run for a while and
   sanity-check that most weeks, most of your suites are occupied —
   not scientifically, just eyeballing that it feels like the "usually
   2-3 of 4" pattern rather than everything sitting empty.

---

## Checkpoint

**Success looks like:** vacant suites reliably get a new guest within
a week or two, both vacancy and re-rental show up as informational
morning-meeting items, and suite occupancy trends toward "usually
occupied" over a longer stretch of ticks rather than draining to zero.

- If a suite stays vacant for many weeks in a row with no re-rental
  attempt: worth stopping on — that's the core mechanic not actually
  running.
- Anything else: copy the exact error text and we'll work through it.

Once this checks out — commit, push to GitHub, then Phase 7b is next.
