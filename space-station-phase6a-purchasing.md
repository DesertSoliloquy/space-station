# Project: Space Station — Phase 6a: Purchasing and Labor Renegotiation

Read `space-station-image-naming-convention.md` and
`space-station-economics.md` first if you haven't already. This is
where all the finished equipment art you spent so long generating
finally shows up in the game. Phase 6b (mining operations, fuel
consumption by ships, and market fluctuation) comes after this one as
its own separate file and checkpoint.

---

## What Claude Code will do

### Equipment purchasing
1. Build a purchase screen listing every item from the equipment
   manifest in `image-naming-convention.md` section 13 — that's about
   20 categories across medical, food/water, power/fuel, construction/
   repair, security, farming, IT services, and small-craft-bay.
2. Respect the manifest's display mode per item: categories marked as
   a browsable "set" (farming-equipment, medical-equipment, the
   security-* sub-slugs, food-water, it-server-set) should show all
   their variants for the player to pick from; everything else shows
   just one variant, randomly selected per the manifest's existing
   rule.
3. Look up each item's actual price in `space-station-economics.md` —
   don't invent one. If a price genuinely isn't specified anywhere for
   some item, stop and ask rather than guessing.
4. On purchase: deduct the price from treasury, add the item to
   station inventory (`StationInventoryItem`). Don't allow buying
   something the player can't afford.
5. Confirm this correctly feeds the station-worth calculation from
   Phase 3 (treasury + summed inventory sell value) — buying something
   shouldn't change station worth on its own, since it's converting
   cash into an asset of roughly equal value, not creating value from
   nothing.

### Labor renegotiation
6. Add biweekly crew payroll as a new recurring expense in the tick
   engine, alongside the ring operating costs Phase 2 already built —
   base pay rate × total crew (named leaders + pool numbers from
   Phase 5), adjusted for inflation per the existing economics figures.
7. Add a labor-renegotiation action: the player can offer a raise
   beyond inflation, which increases the ongoing payroll expense
   accordingly. This phase only needs the mechanic and its budget
   effect to work correctly — the downstream morale/retention
   consequences described in the design docs depend on systems that
   don't exist until Phase 7, so don't try to model those yet.
8. Stop here and wait.

---

## What you'll do

1. Open the app and find the new purchase screen.
2. Confirm the art actually shows up correctly for a few different
   items — check at least one "set" category (like farming-equipment)
   to make sure multiple variants appear, and at least one single-
   variant category too.
3. Buy one item. Confirm treasury drops by the exact listed price, and
   that station worth on the Status screen doesn't jump strangely
   afterward.
4. Try to buy something you can't currently afford — confirm it's
   correctly blocked rather than letting treasury go negative from a
   purchase.
5. Use the debug "Advance 1 week" button from Phase 2 a couple of times
   and confirm a new payroll expense line is now showing up alongside
   the ring operating costs you've already seen ticking.
6. Trigger a labor renegotiation and confirm the payroll expense
   increases afterward, matching what you offered.

---

## Checkpoint

**Success looks like:** the purchase screen shows real art and correct
prices, buying and affordability-blocking both work, station worth
stays sensible after a purchase, payroll now ticks as its own expense,
and renegotiating a raise visibly changes that expense.

- If any item's art is missing or shows a broken image: worth stopping
  on — check whether the file actually made it into the right
  `/assets/equipment/` subfolder.
- If a "set" category only shows one variant, or a single-variant
  category shows several: that's the display-mode logic built wrong,
  worth a stop rather than a note-for-later.
- Anything else: copy the exact error text and we'll work through it.

Once this checks out — commit, push to GitHub, then let me know and
we'll move to Phase 6b.
