# Project: Space Station — Phase 6b Addendum: Destination-Locked Propellant

Read this before continuing with (or if already in progress, before
finishing) `space-station-phase6b-mining-market.md`. This replaces
steps 2 and 5 of that file only — everything else in Phase 6b (ETA
tracking, market fluctuation, cargo selling, Status screen wiring)
stays exactly as already specified.

**Why this changed:** the original spec left the dispatch/propellant
connection under-specified — it said a trip "should consume propellant
tank inventory" without saying which type, or what happens if the
player doesn't have any. That's a real gap, not a minor detail, since
it affects both the dispatch screen and how propellant purchasing
connects to it. This addendum resolves it with a simpler mechanic than
a player-facing choice would have needed: propellant type is fixed by
destination, not picked per trip.

---

## The revised rule

- **Luna missions require water propellant tanks.** Consume 2 per
  dispatch.
- **Asteroid belt missions require lead-208 propellant tanks.**
  Consume 2 per dispatch.
- No player choice at dispatch time — the destination determines the
  required type automatically.
- **If the station doesn't have enough of the required type in stock,
  dispatch is blocked.** Show the player exactly what's missing (e.g.,
  "Belt missions need 2 lead-208 tanks — you have 0. Buy some from the
  purchase screen first.") rather than silently failing or letting the
  ship launch anyway.
- Track water and lead-208 tank inventory as two separate counts, not
  one combined "propellant" number — they already are separate
  purchasable items from Phase 6a, so this should mean using the
  existing per-item inventory counts directly rather than adding a new
  abstraction.

---

## What Claude Code will do

1. Update the dispatch screen: for each destination button (Luna,
   Belt), check current inventory of the required tank type before
   allowing dispatch.
2. If sufficient tanks are in stock: allow dispatch, deduct the
   required count from that tank type's inventory immediately.
3. If not enough in stock: disable or block that destination's
   dispatch action, with a clear on-screen message naming the type and
   quantity needed versus what's currently held.
4. Remove any earlier player-facing propellant-type choice UI if
   Claude Code had already started building one for the original
   version of this step — it's not needed under this simpler rule.
5. Stop here and wait, same as any phase checkpoint.

---

## What you'll do

1. With no propellant tanks purchased yet, try dispatching a ship to
   Luna. Confirm it's correctly blocked with a clear message about
   needing water tanks.
2. Buy 2 water tanks from the purchase screen (Phase 6a). Try
   dispatching to Luna again — confirm it now succeeds and your water
   tank count drops by 2.
3. Try dispatching a different ship to the Belt without any lead-208
   tanks in stock — confirm that's blocked too, with the correct type
   named.
4. Buy 2 lead-208 tanks and confirm a Belt dispatch now succeeds,
   consuming those specifically (not touching your water tank count).

---

## Checkpoint

**Success looks like:** each destination correctly requires and
consumes its own propellant type, dispatch is blocked with a clear
message when the right type isn't in stock, and the two tank
inventories track independently.

- If a Luna dispatch consumes lead-208 (or vice versa): that's the
  core rule built backwards, worth stopping on.
- If dispatch succeeds with insufficient tanks, or silently fails
  instead of showing a clear message: also worth stopping on.
- Anything else: copy the exact error text and we'll work through it.

Once this checks out, continue with (or resume) the rest of Phase 6b's
checkpoint as originally specified.
