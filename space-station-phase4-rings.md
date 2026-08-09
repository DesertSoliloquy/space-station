# Project: Space Station — Phase 4: Ring Construction and Management

Read `space-station-roadmap.md`, `space-station-phase1-data-model.md`,
and `space-station-image-naming-convention.md` first if you haven't
already. This is the first phase where the player actually makes a
real decision that changes the station. The three mandatory rings
(docking bay, environment/comms, habitation-medical) already exist as
complete from the new-game initializer — this phase is about the five
open slots.

**Important — read before building the rendering:** an earlier draft of
the design considered four separate images per ring (20%/40%/60%/100%
complete) to show construction progress. That approach was abandoned
and corrected in `space-station-phase1-data-model.md` section 2.2a —
double-check that section directly rather than working from general
assumptions about how this might work. The correct, current approach:
**one** finished-ring image per ring type, rendered twice (full-color
"built" layer and a desaturated "unbuilt" layer) and revealed via an
SVG clip-path driven by `constructionProgressPercent`, not four
separate art assets. If anything above looks inconsistent with what's
actually in that section, the doc wins — flag the mismatch rather than
guessing.

---

## What Claude Code will do

1. Add the 16 ring image files (8 ring types × landscape + portrait) —
   ask the person where these live on their machine if they're not
   already in the project.
2. Build the outside-view station render: the spindle with all 8 slots,
   the 3 mandatory rings shown fully built, the 5 open slots shown
   empty (bare spindle, no ring geometry at all until construction
   starts on that slot).
3. Add ring selection: tapping an empty slot offers the 5 non-mandatory
   ring types (agriculture, engineering/manufacturing, science/
   education, entertainment, tourist/arcade — the 3 mandatory types
   aren't buildable again). Look up each type's build cost in
   `space-station-economics.md` and deduct it from treasury on
   confirmation; don't allow starting construction the player can't
   afford.
4. Add the construction-progress mechanic, driven by the same weekly
   tick from Phase 2: find the actual construction-duration figure for
   each ring type in the economics or data-model doc and use that —
   don't invent a duration. If you can't find one specified anywhere,
   stop and ask the person rather than picking an arbitrary number.
5. Wire the clip-path rendering described above so a ring under
   construction visibly fills in as `constructionProgressPercent` rises
   each tick, using the single-image approach — not separate art per
   stage.
6. Add a debug-only "Advance construction 1 week" button alongside
   Phase 2's existing "Advance 1 week" button, so testing doesn't
   require waiting out real construction time. Both buttons should
   trigger the same underlying tick — this is just a testing shortcut,
   not a second simulation path.
7. Add each ring's own detail/status tab (reachable by tapping a
   completed ring): thermal display (heat generated/radiated,
   radiator efficiency) and physics stats (edge speed, Coriolis
   deflection, mass contribution) from section 2.2 of the data model.
8. Wire the Station Status screen's "rings completed, by name and slot"
   field (left as a placeholder in Phase 3) to show real data now.
9. On Easy difficulty only: add the tourist-arcade nudge from
   `space-station-screens.md` — a one-time suggestion, not a repeating
   nag, pointing toward tourist/arcade as a good first build.
10. Stop here and wait.

---

## What you'll do

1. Tell Claude Code where the 16 ring image files are, if needed.
2. Open the app and reach the Status screen as before.
3. Find the outside-view station render — confirm the 3 mandatory rings
   look complete and the 5 slots look genuinely empty.
4. Tap an empty slot, pick a ring type, and confirm. Check the treasury
   number actually went down by the right amount.
5. Use the debug "Advance construction" button repeatedly and watch the
   ring visibly fill in over several taps, rather than jumping straight
   from empty to complete in one step.
6. Once a ring completes, tap it and confirm its detail tab shows
   thermal and physics numbers, not placeholders.
7. Check the Status screen's ring list now shows the new ring by name
   and slot.
8. If you're playing Easy difficulty, confirm the tourist-arcade
   suggestion appeared once, not repeatedly.

---

## Checkpoint

**Success looks like:** you can build a ring in an open slot, watch it
progress visibly (not instantly) using the debug button, see it finish
and show real thermal/physics data, and see it reflected correctly on
the Status screen.

- If a ring's construction art looks wrong — jumps straight to
  complete, shows a strange half-rendered mess, or doesn't match the
  clip-path approach described above — that's worth stopping on
  specifically, since it likely means the wrong rendering approach got
  built.
- If the cost doesn't match `space-station-economics.md`, or you can
  start building something you can't afford: also a stop-and-fix, not
  a note-for-later.
- Anything else: copy the exact error text and we'll work through it.

Once this checks out — commit, push to GitHub the same way as Phase 3,
then let me know and we'll move to Phase 5.
