# Project: Space Station — Phase 6a Fix: Medical/IT-Server Catalog Consolidation

This corrects two naming mistakes from earlier in the design docs, both
of the same shape: an item got named twice under two different slugs
as the project evolved, and both slugs made it into the catalog as if
they were separate purchasable things. `space-station-image-naming-
convention.md` and `space-station-economics.md` have both been updated
already — this file is just the specific patch instructions for the
code you've already written against the old, inconsistent version.

---

## What Claude Code will do

### Medical
1. Remove `medical-equipment` as a distinct catalog/manifest entry
   everywhere it appears in the codebase.
2. `medical-supplies-set` is now the only medical purchase entry, with
   a `displayMode` of `"set"` (browsable, like `farming-equipment`),
   not `"random"`. Price stays $280,000/set per
   `space-station-economics.md` section 11 — that figure didn't change.
3. Point the catalog at `/assets/equipment/medical/`, expecting files
   named `medical-supplies-set_1_landscape.png` /
   `medical-supplies-set_1_square.png` through however many variants
   currently exist there (2 right now, growing toward 4 — read the
   actual file count from the folder rather than hardcoding 4).
4. This resolves the "no delivered art" gap you flagged for
   `medical-supplies-set` — the real files exist now, at the location
   above.

### IT server
5. Remove `it-server-hardware` as a distinct catalog/manifest entry
   everywhere it appears. It's retired — `it-server-set` (4 variants,
   `displayMode: "set"`, $3.8M/set per economics.md section 13) is the
   only IT-server purchase entry going forward.
6. Confirm `it-server-set`'s art is already present at
   `/assets/equipment/it-services/` — this one shouldn't need new art,
   just the removal of the now-redundant `it-server-hardware` entry
   that was causing the confusion.

### General
7. Re-run whatever catalog-validation check originally caught the
   two "no delivered art" gaps, and confirm it now passes clean for
   both items above.
8. Stop here and wait — no new gameplay to test beyond re-confirming
   the purchase screen still works correctly for these two items now
   that they're consolidated.

---

## What you'll do

1. Rename or regenerate the medical files as described in
   `space-station-image-naming-convention.md` section 21a (2 existing,
   2 more to come from you).
2. Hand this file to Claude Code the same way as any phase file.
3. Once it confirms the fix, open the purchase screen and check:
   medical supplies shows as one browsable set (not two separate
   medical entries), and the IT server section shows only
   `it-server-set`'s four variants with no leftover reference to the
   old hardware design anywhere visible.
4. Tell me how it looks, and whether you want to fold this fix into
   Phase 6a's existing checkpoint or treat it as its own quick
   check before moving on.
