# Project: Space Station — Phase 9 Addendum: Financial Safety Net and Display Gaps

Two unrelated fixes bundled here since both are small, both belong in
Phase 9's polish pass, and neither needs its own file.

---

## Part 1 — Financial safety net

**Goal:** warn the player well before a debt spiral becomes
unrecoverable, and restrict digging the hole deeper once things are
genuinely dire — without ever freezing time itself, since nearly every
recovery path (mining returns, tourist income, patents, ring
completion) depends on time continuing to pass.

1. Add an early-warning check each tick: if treasury falls below
   roughly 8 weeks' worth of the station's current total fixed weekly
   costs (ring operating costs + payroll + ship operating costs
   combined), the appropriate finance-facing officer raises it at the
   next morning meeting — informational, not blocking anything yet.
2. Add a more severe restricted-spending state: if treasury is
   negative, block new discretionary purchases — new ring
   construction, new equipment purchases, new ship purchases, orbital
   suite purchases — with a clear on-screen reason why, rather than a
   silently disabled button.
3. **Explicit exception: propellant tank purchases (both types)
   remain allowed even while restricted-spending is active.**
   Propellant is what unlocks mining dispatch, which is the primary
   way out of debt — blocking it would remove the player's actual
   recovery path, defeating the point of this whole feature.
4. Time never stops in either state. This is a spending gate, not a
   pause.
5. Exit the restricted state automatically once treasury goes positive
   again — no separate unlock action needed.

### What you'll do
1. Deliberately let treasury go negative (stop dispatching ships for a
   while, same failure mode as before) and confirm the morning-meeting
   warning appears before you're actually negative, not after.
2. Once negative, confirm new ring construction and new equipment
   purchases are blocked with a clear message.
3. Confirm you can still buy propellant tanks while negative, and that
   doing so lets you dispatch a mining ship normally.
4. Confirm weeks keep advancing the whole time — nothing pauses.
5. Recover treasury to positive (via mining income) and confirm the
   restriction lifts on its own.

---

## Part 2 — Remaining display gaps

6. **Ring heat generated/radiated** — this was already supposed to be
   in Phase 4's per-ring detail tab. Check whether it's actually
   missing from the UI or just missing from the data being passed to
   it — those are different bugs with different fixes.
7. **Station-wide physics aggregate** (mass balance, angular momentum,
   heat radiator efficiency) — never assigned to any phase before now.
   Compute these from the per-ring data Phase 4 already tracks and
   display them on the Status screen where Phase 3 left a placeholder.
8. **Resources on hand** (food/water/fuel inventory levels) — same
   story: Phase 6a built purchasing for these but nothing was ever
   told to display the resulting inventory. Wire the real numbers into
   Phase 3's placeholder fields.
9. Stop and wait once both parts are done.

### What you'll do
1. Check the Status screen shows real, changing numbers for station
   physics and resources on hand — not zeros, not placeholders.
2. Check a completed ring's detail tab shows real heat generated/
   radiated numbers.

---

## Checkpoint

**Success looks like:** the warning fires before treasury goes
negative, spending restricts (with propellant exempted) once it does,
time never stops, and all three previously-missing display fields show
real data.

- If time advancement stops anywhere in this feature: that's a direct
  contradiction of the design goal, worth stopping on immediately.
- If propellant gets blocked along with everything else: also worth
  stopping on — that's the one exception that matters most.
- Anything else: copy the exact error text and we'll work through it.
