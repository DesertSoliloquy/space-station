# Project: Space Station — Build Roadmap

Read this file first, before any phase file. It's the map of the whole
project. Each phase after this one arrives as its own separate file,
handed over only once the previous phase is reviewed and approved. Don't
start work on a phase whose file hasn't been provided yet, even if this
roadmap describes what it will eventually contain.

Platform: Android first. iOS is its own phase, deferred until a Mac is
available (Apple requires Apple hardware, or a rented Mac in the cloud,
to build and sign iOS apps — there is no way around this).

---

## How this works, in plain terms

Each phase file will contain two things:

1. **Instructions for Claude Code** — the technical spec for what to
   build in that phase.
2. **Instructions for the person** — plain-language steps: what to type,
   what button to tap, what you should see happen, and what to check for.

At the end of every phase, work stops. Claude Code will not move on to
the next phase on its own — it waits for explicit approval. Inside each
phase, there will also be smaller checklist items along the way, not
just one pause at the very end, so a problem gets caught close to where
it happened rather than after a huge pile of new work sits on top of it.

"Testing" at each checkpoint means: install the current build on your
Android phone, do the specific steps listed for that checkpoint, and
confirm it behaves the way the checklist says it should — before saying
yes to moving forward.

---

## Phase 0 — Environment setup (the "does my computer work" phase)

Goal: get a blank, working app running on your own Android device,
before any game-specific code exists at all. This phase exists purely
to prove the whole toolchain works, so that if something breaks later,
you know it's the game code and not your computer setup.

What this involves, in plain terms:
- Installing Node.js (the software that runs the tools that build the
  app) — a one-time install, like installing any other program.
- Installing Expo (the framework this app is built with) — this
  happens automatically as part of setting up the project, not a
  separate thing you install yourself.
- Connecting your Android phone to your computer, or using Expo's
  companion app to preview the build wirelessly (Claude Code will tell
  you which, and walk you through it step by step when we get there).
- Seeing a blank screen with placeholder text on your actual phone —
  that's the whole goal of this phase. Nothing else.

Checkpoint: you see that blank screen on your phone. If you do, your
computer and phone are both ready, and everything after this point is
just adding real content to something that's already proven to work.

---

## Phase 1 — Data foundation

Goal: the underlying "filing cabinet" for the whole game — every piece
of information the game needs to track (the station, rings, crew, ships,
factions, budget, and everything else in `space-station-phase1-data-model.md`)
gets a real, working home in the app, with no visible gameplay yet.

No screens to test by tapping around in this phase — the checkpoint here
is Claude Code showing that a save file can be created and reloaded
correctly, which is more of a "look at this printout and confirm it
matches the design doc" review than a hands-on test.

---

## Phase 2 — Core simulation loop

Goal: the game clock starts ticking. Budgets accrue, time advances,
crew age — the engine described in section 4 of the data model doc
starts actually running, even before there's a polished screen to watch
it happen on.

Checkpoint: a very bare-bones debug view showing numbers changing over
time, proving the simulation is alive.

---

## Phase 3 — Start screen and Station Status screen

Goal: the first real, playable-looking screens — the ones we just spent
this whole conversation designing. The finished start-screen art gets
wired in here, along with the Station Status dashboard.

Checkpoint: you can open the app, type (or skip) a name, and land on a
Status screen showing real numbers pulled from Phase 1's data.

---

## Phase 4 — Ring construction and management

Goal: building rings, watching construction progress, and each ring's
own status tab (thermal display, physics stats, and so on).

## Phase 5 — Crew and the morning meeting

Goal: the leadership org chart, crew pools, and the morning-meeting
task-approval mechanic.

## Phase 6 — Economy and purchasing

Goal: equipment purchase screens, the Mining Operations tab, fuel, and
market fluctuation.

## Phase 7 — Events, factions, and the newspaper

Goal: random events, faction interactions, and the station log/
newspaper (bear sightings, the parrot, tourist reviews, and the rest).

## Phase 8 — Prospecting and alien discoveries

Goal: grubstaking prospectors, the discovery-rarity system, the alien
pet journal mechanic, and Fidgewick's ongoing mischief content.

## Phase 9 — Polish and Android release build

Goal: final performance pass, app icon, and producing an actual
installable Android build (not just a development preview) — the
first point where you'd have something you could hand to someone else
to install.

## Phase 10 — iOS (deferred)

Not started until a Mac (owned or rented) is available. Will reuse
almost everything from Phases 0-9, since this is one shared codebase —
this phase is mostly about the iOS-specific packaging and testing, not
rebuilding the game a second time.

---

## What you don't need to worry about yet

Dependency installation, disk-space housekeeping, and the exact testing
steps for each checkpoint will all be spelled out in full, plain-language
detail inside each phase file as it arrives — nothing about that is
being decided or explained yet in this roadmap. This file is only the
map; the turn-by-turn directions come one phase at a time.
