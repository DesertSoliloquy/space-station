# Expo HAS CHANGED

Read the exact versioned docs at <https://docs.expo.dev/versions/v57.0.0/> before writing any code.

---

## Project conventions

Read `space-station-roadmap.md` first — it's the map of the whole project.
Phases arrive one file at a time; don't start a phase whose file hasn't
been handed over yet, and stop at the end of each phase for explicit
approval before moving on. The rest of this file is durable, cross-phase
convention — things worth knowing before touching any phase's code.

### Architecture (three layers + one pure engine)

```
UI (screens, app/)  →  State store (Zustand, store/)  →  SQLite (expo-sqlite, data/)
                              ↑
                    Simulation engine (engine/) — tick logic, events, economy
```

- **`data/`** — SQLite is the source of truth. One repository file per
  table (`data/repositories/*Repo.ts`), aggregated by `data/saveGame.ts`
  into whole-save load/persist. Screens never touch SQLite directly.
- **`store/`** (`gameStore.ts`) — Zustand holds live game state, hydrated
  from SQLite on load, flushed back after ticks/actions. No game logic
  lives here; it delegates to `engine/`.
- **`engine/`** — plain TypeScript, no React, no DB, no image assets. Pure
  functions taking a `SaveGame` and returning the next one. This
  separation is deliberate and has been enforced strictly since an early
  bug where engine code accidentally depended on `app/`; keep it that way.
- **`app/`** — screens and components. Image imports (`require('...webp')`)
  live in dedicated `app/*Art.ts` modules (`ringArt.ts`, `equipmentArt.ts`,
  `suiteArt.ts`, `fidgewickArt.ts`, `alienArt.ts`), never in `engine/`.
- **`types/`** — shared interfaces, re-exported from `types/index.ts`.

### Numbers and doc discipline

Don't invent numbers — if a design doc doesn't specify a value, stop and
ask rather than guessing. The one carve-out: several docs explicitly say
a number is unspecified and "tune freely" (e.g. grubstake tier costs,
several pacing/probability constants in `engine/stationNews.ts`). In
those cases, pick something reasonable relative to the existing economy
scale, document the choice inline with a comment explaining it's a pacing
choice and why, and move on — that's a defensible implementation
decision, not a guess.

### Image assets

Full rules in `space-station-image-naming-convention.md`. The one gotcha
worth knowing up front: every "landscape" image is exported at a fixed
**2688x1792** (1.5:1) — see `app/imageAspectRatio.ts`. A container that
displays one of these with a crop-to-fill resize mode
(`resizeMode="cover"`, or SVG `preserveAspectRatio="...slice"`) **must**
share that aspect ratio, or the image gets scaled up past the container
and cropped down to a thin sliver. Two fixes are in use depending on
context, pick deliberately:
- **Compact card/list thumbnail** (must stay a bounded size, e.g. inside
  a scrolling list of many items): fixed height + `resizeMode="contain"`
  (letterboxed, never cropped, never enlarged past the item).
- **Full detail view** (a dedicated zoom/detail screen with room to
  spare): derive height from `LANDSCAPE_IMAGE_ASPECT_RATIO`. Do this with
  literal computed pixel numbers (from `useWindowDimensions()`), not a
  CSS `aspectRatio` style — that didn't get bounded correctly inside a
  transparent `Modal`. Bound by *both* window width and height (pick
  whichever is the tighter constraint), not width alone — a width-only
  calculation overflows the screen in landscape.

### Testing

- **Automated**: one `scripts/verify-phaseN.ts` per phase (plus
  addendum-specific extensions to an existing script, when the addendum
  doc frames itself as "small addition to an otherwise-complete phase"
  rather than a rebuild), run via `npm run verify:phaseN` — compiles
  through `tsconfig.verify.json` to `dist-verify/`, then runs with plain
  `node` against `node:sqlite`. Re-run the full suite (every prior
  `verify:phaseN`) after any change, not just the phase touched.
- **Gotcha**: forcing `Math.random` to a constant to guarantee a roll
  succeeds also breaks `engine/id.ts`'s `generateId()` — every id
  generated under a constant mock is identical, which corrupts any array
  holding more than one such entity (duplicate SQLite primary keys on
  persist). Test generation *variety* with real, unmocked ticks/calls
  over many iterations instead; test deterministic *mechanics*
  (approve/reject side effects, resolution logic) against hand-built
  fixtures with distinct ids.
- **Live device testing**: do not test on the device yourself unless the
  user explicitly asks — they can and generally prefer to test changes
  themselves. When asked to get a change onto the device, that means
  getting the latest code running there (dev server up, app
  reloaded/relaunched) — not also clicking through and verifying it.

### Git

Commit and push only when explicitly told to. Never assume approval
carries over to the next change.
