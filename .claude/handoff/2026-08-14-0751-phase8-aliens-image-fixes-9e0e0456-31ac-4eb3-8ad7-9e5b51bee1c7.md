# Handoff — 9e0e0456-31ac-4eb3-8ad7-9e5b51bee1c7
2026-08-14 07:51 · space-station / main

## Context

**Goal.** Multi-part session: implement the Phase 7a Fidgewick addendum, build
out Phase 8 (grubstaking + alien species discoveries) end-to-end, fix a
recurring image aspect-ratio/cropping bug across several screens, and
establish durable session-continuity docs (AGENTS.md conventions, progress.md
tracker).

**Done.**
- Phase 7a Fidgewick addendum: pocket-picking/toxic-discovery/shower-incident
  content pools, `StationLogImageId` mechanism, wired into
  `engine/stationNews.ts` + `engine/tick.ts`, verified via extended
  `scripts/verify-phase7a.ts`, live device tested. Commit `4a655bd`.
- Phase 8 (prospecting + alien discoveries): `engine/prospecting.ts`
  (grubstake tiers/odds/outcome resolution), `engine/alienSpecies.ts`
  (10-species roster, clade weighting, research income, natural-loss-only
  ending — no player action can ever end income by harming a creature), new
  `alien_discoveries` DB table/repo, `StationLogCategory`/`ImageId`
  extensions, `PurchaseScreen` "Prospecting" section, `scripts/verify-phase8.ts`
  (2500-trial automated test — caught and fixed a real log-category-tagging
  bug), extensive live-device verification including a device-logcat-based
  diagnosis proving the alien-discovery mechanic fires correctly (it was
  genuine bad luck, not a bug, when it didn't show up quickly by hand). Commit
  `f9315eb`.
- Image aspect-ratio bug (reported by user on ring thumbnails, then found to
  affect suite/equipment/AI-logistics/station-news images too): root cause
  was fixed pixel container heights combined with cover/slice crop modes
  mismatched against the real 2688x1792 source-image aspect ratio. Fixed
  with a shared `app/imageAspectRatio.ts` constant; the ring view grows to
  the full ratio (user-approved), other cards use a bounded height +
  `resizeMode="contain"` instead (growing every card broke usability); added
  tap-to-zoom (`ImageZoomModal`) for all purchasable-item images, both "set"
  and single-variant. A follow-up landscape-orientation regression in the
  zoom modal (sized by window width only, overflowing a wide-short landscape
  screen) was found and fixed to bound by both window width and height.
  User confirmed both portrait and landscape working. Commit `b323131`.
- `prospector-discoveries.md`'s pre-existing uncommitted diff (Section 6
  retirement + Section 7 alien roster, which Phase 8 was actually built
  against) committed separately at user's request. Commit `184261d`.
- `AGENTS.md` populated with durable cross-phase conventions (architecture,
  numbers/doc discipline, image-asset rules, testing gotchas, git
  discipline) — the user asked to review it for duplication, it turned out
  to be a near-empty 4-line Expo-version pointer, so real content was added
  instead. Commit `dd07a77`.
- `progress.md` created as the living status tracker per a new
  user-standing-instruction (read at every session start; update
  immediately on task completion, key decisions, or next-step changes).
  Commit `d5d004d`.
- All commits pushed to `origin/main`. Working tree was clean as of the last
  push (aside from whatever this handoff-doc write itself touches).

**In progress / next.** Nothing in progress. Next expected work is **Phase 9
— Polish and Android release build** per `space-station-roadmap.md` — not
started, spec file not yet handed over by the user. Per project convention,
don't start a phase before its file is provided.

**Key files & paths.**
- `engine/prospecting.ts`, `engine/alienSpecies.ts`, `engine/stationNews.ts`,
  `engine/stationNewsContent.ts`, `engine/tick.ts`, `engine/taskSideEffects.ts`
  — Phase 8 + Fidgewick engine logic.
- `app/PurchaseScreen.tsx`, `app/StationNewsScreen.tsx`,
  `app/StationRender.tsx`, `app/imageAspectRatio.ts`, `app/alienArt.ts`,
  `app/fidgewickArt.ts` — UI + image-asset fixes.
- `data/schema.ts`, `data/repositories/alienDiscoveryRepo.ts`,
  `data/saveGame.ts` — `alien_discoveries` persistence.
- `types/alienDiscovery.ts`, `types/stationLog.ts`, `types/morningMeeting.ts`
  — new/extended types.
- `scripts/verify-phase7a.ts`, `scripts/verify-phase8.ts` — automated
  regression tests (`npm run verify:phaseN`).
- `AGENTS.md`, `progress.md` — session-continuity docs, read at session
  start.
- `space-station-roadmap.md` — the phase map; `space-station-phase8-
  prospecting-aliens.md`, `prospector-discoveries.md` — Phase 8 source specs.

**Decisions & gotchas.**
- Full cross-phase conventions now live in `AGENTS.md` — read it, don't
  re-derive them.
- Every "landscape" image asset is a fixed 2688x1792; any container using a
  crop-to-fill resize mode must match that ratio or it crops down to a
  sliver — see `app/imageAspectRatio.ts` and `AGENTS.md`'s "Image assets"
  section for which fix (bounded+contain vs. full-ratio zoom) applies where.
- Forcing `Math.random` to a constant in tests also breaks
  `engine/id.ts`'s `generateId()` (every id under a constant mock is
  identical → duplicate SQLite primary keys). Test generation *variety*
  with real, unmocked calls; test deterministic *mechanics* with hand-built
  fixtures with distinct ids.
- The user wants to test live-device changes themselves going forward —
  don't test on-device unless explicitly asked; when asked to "update the
  device," that means getting the latest code running there (dev server +
  reload), not also clicking through and verifying it.
- Commits are scoped narrowly and deliberately (e.g. `AGENTS.md` and
  `prospector-discoveries.md` committed separately from code changes) —
  don't batch broad `git add -A` commits, and always check `git status`
  first since unrelated pre-existing uncommitted diffs (like
  `prospector-discoveries.md` was) can be sitting in the tree.

**How to verify.** `npm run typecheck`, then the full regression suite:
`npm run verify:phase1` through `verify:phase8` (exact names in
`package.json`) — all should exit 0.
