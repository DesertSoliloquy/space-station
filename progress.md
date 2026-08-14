# Project Progress Tracker

Space Station — a station-management sim (Expo/React Native/TypeScript,
Android-first, SDK 57). Read `space-station-roadmap.md` for the full
phase map and `AGENTS.md` for durable cross-phase conventions
(architecture, image-asset rules, testing gotchas, git discipline) —
this file tracks *where things currently stand*, not how to work.

## Current Goal
Nothing in progress right now. All work handed over so far is complete,
verified, committed, and pushed. Waiting on the next phase file (Phase 9)
or further addenda/bug reports from the user.

## Status & Milestones
- [x] Phase 0 — Environment setup
- [x] Phase 1 — Data foundation (3-layer architecture: SQLite → Zustand → UI, plus pure `engine/`)
- [x] Phase 2 — Core simulation loop (weekly tick)
- [x] Phase 3 — Start screen and Station Status screen
- [x] Phase 4 — Ring construction and management
- [x] Phase 5 — Crew and the morning meeting
- [x] Phase 6 — Economy and purchasing (6a equipment/labor, 6b mining/market, addenda for suites/propellant)
- [x] Phase 7 — Events, factions, and the newspaper (7a newspaper/station log + suite re-rental + Fidgewick addenda, 7b faction events/patents/refugees/disclosures)
- [x] Phase 8 — Prospecting and alien discoveries (grubstaking, alien species roster)
- [x] Post-Phase-8 UI fixes — image aspect-ratio/cropping bug (ring, suite, equipment, station-log thumbnails) found and fixed twice (portrait, then a landscape-orientation regression in the zoom modal); added tap-to-zoom for all purchasable-item images
- [x] `AGENTS.md` updated with durable cross-phase conventions
- [ ] Phase 9 — Polish and Android release build (not started; next phase file not yet handed over)
- [ ] Phase 10 — iOS (deferred until a Mac is available)

## Key Decisions
- Full conventions live in `AGENTS.md` (architecture, image-asset aspect-ratio rule, testing gotchas, numbers/doc discipline, git discipline) — not duplicated here.
- User has asked to be the one testing live-device changes going forward; Claude should not test on-device unless explicitly asked, only get the latest code running there when asked to.
- Commits are scoped deliberately (e.g. `AGENTS.md` and `prospector-discoveries.md` committed separately from code changes) rather than batched broadly.

## Open Threads / Next Actions
- Waiting on the user to hand over the Phase 9 spec file (polish + Android release build) — per roadmap convention, don't start it before the file is provided.
- No known open bugs or pending fixes as of the last commit (`dd07a77`).
