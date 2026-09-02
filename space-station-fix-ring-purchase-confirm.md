# Fix: Confirm Step Missing on Ring Purchase

Tapping an empty slot and picking a ring type currently executes the
purchase immediately — no confirm step. This was actually part of the
original Phase 4 spec (tap slot → pick type → confirm), so this is a
regression, not a new feature.

## What Claude Code will do
1. In the build-on-slot picker (whether the original screen or the
   redesigned modal from the UI handoff), selecting a ring type should
   highlight/select that option, not immediately purchase it.
2. Add an explicit "Confirm" action, separate from selecting the ring
   type — only tapping Confirm deducts cost and starts construction.
3. Keep a visible way to back out without buying (Cancel, or tapping
   the selected option again to deselect) — the redesign handoff
   already has a Cancel action in that dialog; make sure it still
   works once Confirm is added.

## What you'll do
1. Tap an empty slot, pick a ring type, and confirm nothing is
   deducted or started until you explicitly tap Confirm.
2. Confirm Cancel (or backing out without confirming) doesn't charge
   anything or start construction.
3. Confirm tapping Confirm actually starts construction and deducts
   the right cost, same as before this fix.
