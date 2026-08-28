# Project: Space Station — Addendum: Mining Ships, Station Energy, Vacations, Grubstake Art

Four related fixes/additions bundled together since they surfaced from
the same conversation. Read the updated `space-station-economics.md`,
`space-station-mining-operations.md`, `space-station-content-design.md`
(Part 3's new energy section and the new Part 4.0), and
`prospector-discoveries.md` before starting — all four changed.

---

## 1. Split mining craft into Luna and Belt types

Real, distinct art exists for both — this was previously built as one
generic "mining craft" type dispatched to either destination, which
was wrong. Per the updated docs:
1. Split the mining-craft catalog entry into two: Luna mining craft
   and Belt mining craft, $120M each, using the destination-specific
   art.
2. Add real purchase controls for both to the Mining Operations tab
   (mining-operations.md section 4a) — this never actually existed
   before; the old "fuel tank" section occupying that spot is retired.
3. A ship's destination is now fixed by its type, not chosen at
   launch — a Luna craft only ever launches to Luna.
4. If there's an existing save with generic mining craft already in
   it, split them reasonably into the two new types (even split is
   fine) rather than losing them.

## 2. Station energy production, consumption, and display

This had no mechanics behind it before now — just a list of four
source names. Build per content-design.md Part 3's new section:
1. Track total demand (rings + small-craft launch/dock draws) and
   total supply (PV + Lagrange + alien pods + generator-as-backstop)
   each tick.
2. Add purchasable "generator fuel" as a new item, separate from
   propellant tanks.
3. Add the energy panel (Status screen or its own tab) showing live
   production/consumption/breakdown.
4. Add the shortfall handling: early morning-meeting warning from the
   Director of Engineering, then a mild recoverable ring-efficiency
   penalty if an actual shortfall happens — never a hard blackout,
   never stopping time, same philosophy as the financial safety net.

## 3. Earth/Luna vacation approvals

Per content-design.md's new Part 4.0: crew vacation requests surface
at the morning meeting like any other approvable task. Approving
dispatches an Earth or Luna transport for the trip, reusing the
existing dispatch/ETA machinery from mining operations — this is
content on top of what's already built, not a new system underneath.

## 4. Outer-planet ship art for grubstake approvals

Per the note added to prospector-discoveries.md section 1: show the
outer-planet transport art at the moment a grubstake is approved,
across all three grubstake tiers.

---

## What you'll do

1. Confirm both mining craft types show their correct distinct art in
   the fleet list and on purchase.
2. Buy one of each type, launch both, confirm each only goes to its
   own destination.
3. Watch the energy panel for a while — confirm the numbers move and
   the generator only kicks in when the other sources fall short, not
   constantly.
4. Deliberately let energy run short (a lot of rings, low PV fill,
   little battery/generator fuel) and confirm you get a warning first,
   then a mild penalty — not a sudden hard failure, and confirm weeks
   keep advancing throughout.
5. Approve a vacation request when one appears and confirm a transport
   actually dispatches for it.
6. Approve a grubstake and confirm the outer-planet ship art displays.

---

## Checkpoint

**Success looks like:** all four features work as described above,
existing mining functionality (dispatch, propellant, cargo sale)
still works exactly as it did before this addendum, and nothing about
the energy shortfall handling ever stops time or hard-fails the game.

- If time stops anywhere in the energy shortfall handling: worth
  stopping on immediately — same non-negotiable as the financial
  safety net.
- Anything else: copy the exact error text and we'll work through it.
