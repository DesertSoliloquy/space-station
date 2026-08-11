# Project: Space Station — Phase 6b: Mining Operations and Market

Read `space-station-mining-operations.md` and
`space-station-economics.md` sections 4 and 5 first if you haven't
already. This closes out Phase 6 — after this, purchasing, payroll,
and the mining economy are all running together.

---

## What Claude Code will do

### Mining fleet and dispatch
1. Build a Mining Operations tab showing each ship: callsign, current
   status, and (if in transit) its ETA via `weeksUntilArrival`.
2. Add dispatch: a docked ship can be sent to Luna (3-week trip) or the
   asteroid belt (12-week trip), moving it through the status sequence
   already defined in `mining-operations.md` (docked → outbound →
   mining → inbound → docked), decrementing `weeksUntilArrival` each
   tick and transitioning status when it hits zero.
3. On completing a full loop, increment `commerceLoopsCompleted` and
   add the trip's value to `lifetimeValueDelivered`.

### Fuel and market
4. Add weekly ship operating cost (active vs. docked rate, from
   economics.md section 4) as a new recurring treasury expense in the
   tick engine, alongside ring operating costs and payroll.
5. Connect this to the propellant tanks purchased in Phase 6a: an
   active mining trip should consume propellant tank inventory, not
   just deduct a dollar figure. If the exact consumption rate (tanks
   per trip) isn't specified anywhere in the docs, stop and ask rather
   than inventing one — same rule as every phase so far.
6. Add mineral market pricing with the jitter factor from economics.md
   section 5 — prices should drift somewhat each tick, not stay fixed.
7. When a ship arrives home from mining, sell its cargo at the current
   market price (not a fixed price), add the proceeds to treasury, and
   set `estimatedCargoValue` back to null until its next trip.

### Wiring up
8. Wire the Station Status screen's small-ship fields (left as
   placeholder since Phase 3): docked/outbound/inbound counts, value
   of inbound minerals, and each in-transit ship's ETA.
9. Confirm the existing "Advance 1 week" debug button correctly drives
   ship movement too — this shouldn't need a new debug tool, just
   confirming the existing one reaches this system as well.
10. Stop here and wait.

---

## What you'll do

1. Open the app and find the new Mining Operations tab.
2. Dispatch a docked ship to Luna. Confirm its status and ETA show up
   correctly.
3. Use "Advance 1 week" repeatedly and watch the ETA count down. Buy a
   few propellant tanks first if you haven't, then confirm your
   propellant inventory actually decreases when the ship goes active,
   not just the treasury number.
4. Keep advancing until the ship completes its full loop — confirm it
   returns to docked, cargo gets sold, and treasury goes up by a
   plausible amount.
5. Dispatch a second ship and let it run alongside the first — confirm
   the Status screen's ship counts update correctly with two ships in
   different states at once.
6. Watch the mineral market price over several weeks — it should move
   around somewhat rather than sitting perfectly still.

---

## Checkpoint

**Success looks like:** dispatch and status transitions work correctly
end to end for at least one full Luna loop, propellant inventory
actually depletes (not just an abstract cost), market price visibly
fluctuates, and the Status screen reflects real fleet data.

- If a ship never returns, or gets stuck in one status forever: worth
  stopping on specifically — that's the tick-to-status wiring, not a
  minor display issue.
- If propellant inventory doesn't move at all while treasury does:
  also worth stopping on — that means the dollar cost is wired but the
  physical-inventory connection isn't.
- Anything else: copy the exact error text and we'll work through it.

Once this checks out — commit, push to GitHub, then let me know and
we'll move to Phase 7.
