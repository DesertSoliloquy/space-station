# Project: Space Station — Fix: PNG to WebP Across All Image Assets

`space-station-image-naming-convention.md` and `space-station-screens.md`
have both been updated already — every filename in those documents now
ends in `.webp`, not `.png`. This file covers reconciling the code
you've already written (Phase 3's start screen, Phase 4's rings, Phase
6a's equipment catalog) against that change.

**Why:** the original PNG asset set ran several hundred megabytes total.
JPG was considered but rejected — it can't preserve transparency, which
several ring and equipment images specifically rely on (backgrounds
were deliberately removed so they'd sit cleanly on the app's UI).
WebP was chosen instead: comparable file-size savings to JPG, while
keeping transparency exactly like PNG did.

---

## What Claude Code will do

1. Search the codebase for every place an image is referenced by
   filename — asset imports/requires, the equipment manifest, any
   ring/screen-loading code from Phases 3, 4, and 6a — and change the
   extension from `.png` to `.webp`. This is a find-and-replace across
   existing code, not new functionality.
2. Confirm the bundler/build tooling handles `.webp` correctly for
   this Expo project. If anything needs a config change to support
   `.webp` assets (some bundler setups need image extensions
   explicitly allowed), make that change and note what you changed.
3. Don't touch any game logic, pricing, or mechanics — this is purely
   an asset-format housekeeping pass.
4. Stop and wait once the code side is done. The actual image files
   still need to be converted and dropped in by the person — see
   below — so there's nothing to visually test until that happens.

---

## What you'll do

1. Convert your existing PNG files to WebP. A free browser tool like
   Squoosh (squoosh.app) works well — no install, drag a file in,
   export as WebP, keep the same filename but change the extension.
2. This includes the start-screen images you already finalized
   earlier (`start-screen_landscape.png` / `start-screen_portrait.png`)
   — convert those too, to `start-screen_landscape.webp` /
   `start-screen_portrait.webp`, even though they don't need
   transparency, just for consistency with everything else.
3. Drop the converted `.webp` files into the same folders the `.png`
   versions were already in — same paths, just the new extension.
   Remove the old `.png` files once you've confirmed the `.webp`
   versions are in place, so nothing's referencing stale files.
4. Hand this file to Claude Code, then once it confirms the code side
   is updated, open the app and confirm everything still displays
   correctly — art shouldn't look any different, just smaller.

---

## Checkpoint

**Success looks like:** every screen that showed art before (start
screen, rings, equipment purchase catalog) still shows it correctly
after the switch, with no broken-image icons anywhere, and total
asset folder size is meaningfully smaller than before.

- If anything shows a broken/missing image: check that the `.webp`
  file actually landed in the right folder with the exact right name
  — this is the most likely cause given it's a pure rename/format
  swap.
- If transparency looks wrong (a visible box behind something that
  used to blend in): that specific file may have exported without
  its alpha channel preserved — re-export it from Squoosh and confirm
  "keep transparency" wasn't accidentally left off.
- Anything else: copy the exact error text and we'll work through it.
