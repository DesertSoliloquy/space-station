# Project: Space Station Remake — Phase 1: Data Model & Architecture

This is the foundation phase. Nothing here is final — it's the skeleton everything
else (crew logic, budgets, events, rival AI) will attach to. Getting the shape of
this right now saves a lot of rework later, so take your time with it.

---

## 1. High-level architecture

Three layers, kept deliberately separate:

- **Data layer** — SQLite database on-device (via `expo-sqlite`). This is the
  source of truth. Every entity below maps to a table (or a small group of
  tables).
- **State layer** — an in-memory store (Zustand) that holds the "live" game
  state while the app is running. It's hydrated from SQLite on load, and
  periodically flushed back to SQLite (e.g., after every game-week tick, or
  on any player action that changes state).
- **UI layer** — the screens (React Native components) that read from the
  state layer and dispatch actions. Screens never talk to SQLite directly.

A fourth piece sits alongside these: the **simulation engine** — a plain
TypeScript module (no React) that owns the tick logic: aging crew, accruing
budgets, rolling for events, updating faction standing, etc. It reads and
writes the state layer but has no UI dependencies, which makes it testable on
its own.

```
UI (screens) → State store (Zustand) → SQLite (expo-sqlite)
                     ↑
              Simulation engine (tick logic, events, economy)
```

---

## 2. Core entities

### 2.1 Station (root state)

The single top-level object representing the player's station.

| Field | Type | Notes |
|---|---|---|
| id | string | usually just one row per save file |
| name | string | player-chosen station name |
| stationDirectorName | string | player-entered at game start; displayed throughout as "Station Director {stationDirectorName}" |
| foundedDate | game-date | in-game start date |
| currentDate | game-date | advances with the tick |
| factionAffiliation | enum | which of the "home" factions the player represents, if relevant |
| treasury | currency | can go negative (debt allowed) |
| debtInterestRate | number | applied while treasury is negative |
| inflationIndex | number | multiplier applied to prices, drifts upward slowly |
| reputationGlobal | number | rough aggregate "how well-regarded is this station" |
| hubFlyingLessonsUnlocked | boolean | gates the tourist activity once built |
| massBalance | number (0.00–1.00) | reflects rotational precession from internal mass shifts (logistics, construction); attitude jets correct it back toward, but never exactly to, 1.00 over a few ticks each time it's disturbed |
| totalAngularMomentum | number (kg·m²/s) | cosmetic display — rises as construction material is delivered, small craft dock/undock, and mass otherwise moves onto/off the station |
| orbitalAltitude | number | cosmetic + economic — lower orbit is cheaper to resupply from Earth's surface |
| orbitalPeriod | number | cosmetic, derived from altitude |
| orbitalDecayRate | number | small, drives an occasional reboost-fuel cost tied to altitude |

#### 2.1a Station thermal system (cosmetic display only)

A flavor system that does not affect gameplay — it exists purely so the
health screens "look like" a physically grounded station. No crew-health or
system consequences are attached to any of these numbers; they're read-only
display values.

- Every ring and the spindle each track `heatGenerated` and `heatRadiated`
  (joules/tick) plus a shared `radiatorEfficiency` percentage.
- `radiatorEfficiency` is not separately simulated — it simply reads the
  station's `massBalance` value. A station near 1.00 has radiators sitting
  near-perpendicular to their ideal orientation; as balance drifts toward
  0, efficiency drops proportionally. Since attitude jets pull `massBalance`
  back toward (not exactly to) 1.00 over a few ticks after any disturbance,
  radiator efficiency naturally follows the same gentle drift-and-recover
  pattern, with net excess heat staying close to zero almost all the time.
- Net excess heat (generated minus radiated) is shown per ring and for the
  spindle, in joules and/or as a percentage of that unit's heat generated.
- Each ring's status tab (see section 6, responsive layout / tab structure)
  displays its own three thermal numbers alongside its other stats — purely
  as an added layer of "the player can see how well-modeled this is,"
  matching the spirit of the tabbed Station Health screen mockup.

#### 2.1c Rotation & orbital mechanics (cosmetic display only)

Also purely for looks — no gameplay effect beyond the one noted economic tie
below.

- **Total angular momentum** (`totalAngularMomentum`, on Station) — one big
  conserved-feeling number for the whole station. Ticks up whenever mass is
  added (construction material delivered, a ship docks) or shifts outward,
  and down when mass leaves (undocking, material consumed) or shifts
  inward — same trigger events already driving `massBalance`, so this reads
  off the same mass-movement logic rather than needing separate simulation.
- **Per-ring edge speed** — each ring's linear rim speed relative to the
  background stars, derived from its existing `gravityLevel`/radius the same
  way gravity itself is derived — a rim ring will show a visibly higher
  edge speed than a ring near the hub.
- **Per-level Coriolis deflection** — see the new `levels` field on Ring
  below; each level inside a ring (different distance from the ring's own
  central walkway/floor) gets its own small deflection figure, since
  Coriolis effect scales with both rotation speed and the object's radial
  position.
- **Orbital altitude/period tie-in** — lower orbit is cheaper to resupply
  directly from Earth's surface; Luna and asteroid-belt resupply cost less
  than raw distance would suggest, since that mass doesn't need to travel
  quickly. This plugs into the existing `SupplyContract`/logistics cost
  model (section 4) as an origin-based cost multiplier, rather than a new
  system.
- **Attitude-jet spin correction** — see the new fields on Spindle below:
  Newtons required to fully correct the current disturbance, Newtons
  currently being applied, and the remainder, plus a ticks-to-correction
  countdown so the player can see the correction happening rather than just
  watching `massBalance` jump.

### 2.1b Spindle

The central hub structure — not a ring, but tracked similarly for the
thermal display and as the anchor point for hub-based systems (flying
lessons, docking access to the ring's docking bay, attitude jets).

| Field | Type | Notes |
|---|---|---|
| id | string | usually one row, since there's one spindle per station |
| heatGenerated | number (joules/tick) | cosmetic thermal display |
| heatRadiated | number (joules/tick) | cosmetic thermal display |
| radiatorEfficiency | number (0.00–1.00) | cosmetic thermal display — reads `massBalance`, same as rings |
| newtonsRequired | number | cosmetic — attitude-jet thrust needed to fully correct the current precession disturbance |
| newtonsApplied | number | cosmetic — thrust currently being applied |
| newtonsRemainder | number | cosmetic — required minus applied, paired with a ticks-to-correction countdown |

### 2.2 Ring

Each of the up to 8 ring slots around the spindle.

| Field | Type | Notes |
|---|---|---|
| id | string | |
| name | string | player-given; the game refers to the ring by this name everywhere once set |
| slotIndex | 1–8 | physical position on the spindle |
| type | enum | habitation/medical, agriculture, engineering/manufacturing, science/education, entertainment, environment/comms, docking bay, tourist/arcade |
| status | enum | unbuilt, under construction, active, damaged, decommissioned |
| tier/level | integer | rings can be upgraded, not just built once |
| gravityLevel | number | derived from slot's distance from hub; relevant for alien comfort matching |
| constructionStartDate / completionDate | game-date | |
| maintenanceDebt | number | accumulates with age/wear, feeds the "aging station" mechanic |
| capacityWorkers | integer | how many crew slots (aggregate) this ring supports |
| capacityGuests | integer | tourists/aliens housed, for the tourist/entertainment/hab rings |
| assignedLeaderId | ref → CrewLeader | the named department head running this ring |
| assignedWorkerCount | integer | how many of the anonymous crew pool are staffed here |
| requiredWorkerCount | integer | changes based on ring type/tier/current demand |
| moraleLocal | number | ring-level morale, separate from station-wide morale |
| radiationShielding | number | current effective shielding value, built up via regolith/dirt supply, decays over time without resupply |
| radiationExposureRisk | integer | rises as shielding falls below the ring's safe threshold; feeds into crew health/accident odds near the outer rim, worse for rings farther from the hub |
| constructionProgressPercent | number (0–100) | drives the single-image radial reveal rendering (see below); only meaningful while status is "under construction" |
| agricultureRingType | enum | null for non-agriculture rings; for agriculture rings: solid, glass-landscape, glass-hub-spoke — determines food yield modifier, maintenance modifier, image variant pool, and morale effect |
| heatGenerated | number (joules/tick) | cosmetic thermal display — from this ring's crew, guests, and machinery load |
| heatRadiated | number (joules/tick) | cosmetic thermal display — this ring's share of radiator output |
| radiatorEfficiency | number (0.00–1.00) | cosmetic thermal display — reads from the station's mass-balance value (see 2.1b); same number station-wide, shown per ring for the status-tab display |
| edgeSpeed | number | cosmetic — linear rim speed relative to background stars, derived from the same radius that drives `gravityLevel` |
| levels | Level[] | cosmetic — one entry per internal floor/level, each with its own `radiusFromHub` and derived `coriolisDeflection`, since the effect scales with radial position within the ring |

#### 2.2a Ring construction rendering (single-image radial reveal)

Rather than generating separate art per completion milestone, each ring type
has **one** completed-ring source image. At render time the app draws two
layers of that same image — a full-color "built" layer and a
desaturated/darkened "unbuilt" layer — and clips the built layer to an
elliptical arc matching `constructionProgressPercent`, using an SVG
`<clipPath>` (via `react-native-svg`) so the boundary follows the ring's
actual elliptical silhouette rather than a straight wipe. No extra art is
needed for this — the unbuilt look comes purely from desaturation/darkening
of the same source image. This replaces the earlier plan for separate
20/40/60/100% per-ring art assets; Midjourney reliably renders complete
rings but not partial ones, so leaning on one strong completed image plus
code-driven progress rendering is both simpler and more robust.

Three rings are mandatory (docking bay, environment/comms, habitation-medical)
— Phase 1 needs a flag or validation rule that blocks removing/decommissioning
those three below some minimum tier. Their slot positions are fixed rather
than player-chosen: docking bay occupies slot 1 (one end of the spindle),
environment/comms occupies slot 8 (the opposite end), and habitation-medical
occupies slot 4. The remaining five slots (2, 3, 5, 6, 7) are open for the
player to build any other ring type, in any order.

### 2.3 Crew — two tiers

Given the scale (low thousands of crew), we don't model each worker
individually. Two separate structures:

**CrewLeader** (named individuals — department heads, directors, supervisors,
engineers, coordinators):

| Field | Type | Notes |
|---|---|---|
| id | string | |
| name | string | generated or player-editable |
| role | enum | matches ring types, plus station-wide roles (e.g., station commander) |
| skillLevel | number | affects how efficiently their assigned pool performs |
| age | integer | ages with the clock; retirement/death risk scales with age |
| status | enum | active, on vacation, retired, deceased, reassigned |
| assignedRingId | ref → Ring | nullable if unassigned/station-wide |
| morale | number | leaders have individual morale, which affects their pool's morale |
| traits | string[] | optional flavor (e.g., "efficient," "beloved," "corner-cutter") |

**CrewPool** (the anonymous bulk crew, aggregated per ring):

| Field | Type | Notes |
|---|---|---|
| ringId | ref → Ring | one pool per ring |
| count | integer | current headcount |
| averageSkill | number | drifts based on hiring/training/attrition |
| moraleAverage | number | influenced by leader morale, amenities, pay |
| vacancyCount | integer | required minus assigned, drives hiring prompts |
| wageIndex | number | this pool's current pay level; compared against `inflationIndex` (see Station) to determine whether crew are gaining, holding, or losing real quality of life |
| realWageTrend | enum | gaining, holding, falling — derived by comparing `wageIndex` growth to `inflationIndex` growth over recent ticks; feeds `moraleAverage` |

**CrewSourceEvent** (log of hires/births/deaths, not a live entity but a
record type):

| Field | Type | Notes |
|---|---|---|
| type | enum | immigration-hire, birth, death, retirement, accident, departure-by-choice |
| date | game-date | |
| count | integer | usually 1, but accidents can affect several at once |
| ringId | ref → Ring | nullable |
| note | string | short flavor text for the station log |

The "children choosing not to become crew" idea belongs here too — a birth
event later resolves (probabilistically, based on station morale/prospects)
into either a future crew addition or a "departure for Earth" notice.

### 2.4 Ship

| Field | Type | Notes |
|---|---|---|
| id | string | |
| type | enum | local transport, Earth transport, Luna transport, rescue, outer-planet transport, supply shuttle, construction/repair, mining |
| status | enum | docked, in transit, deployed, under repair, lost |
| location | string/enum | which ring's docking bay, or a route identifier if in transit |
| weeksUntilArrival | integer | nullable — ticks down each game-week while `status` is "in transit" or "deployed"; null when docked. Originally specified only for mining transports in `space-station-mining-operations.md` section 9; promoted to the general Ship entity here since any in-transit ship benefits from a visible ETA, not just mining craft. Set at departure from the route's fixed trip-duration figure (Luna 3 weeks, asteroid belt 12 weeks, etc.) |
| assignedCrewLeaderId | ref → CrewLeader | pilots are drawn from crew, not tracked as separate ship-crew entities in Phase 1 |
| condition | number | wear, affects breakdown risk |
| cargo | object | for mining/supply ships — what they're currently carrying |

### 2.5 Faction

Covers rivals, allies, and swing factions.

| Field | Type | Notes |
|---|---|---|
| id | string | |
| name | enum | Soviet, Chinese, Earthling/US, European Consortium, Megacorp (the trillionaire), Lunan, Belter Collective, Martian Colonial Authority, Luddite Enclave, Automated AI Station, Pirates/Smugglers, Space Aliens, Anti-Space Earth Lobby |
| standing | number | e.g., -100 (hostile) to +100 (allied); drives which event pool triggers |
| relationshipState | enum | rival, neutral, ally, mixed (for Megacorp/Consortium's dual nature) |
| lastInteractionDate | game-date | |
| tradeOffersActive | object[] | current standing trade deals, if any |
| specialFlags | object | faction-specific state — e.g., Megacorp's "next event is helpful/harmful" roll history, Alien gravity/gas preferences, Luddite Enclave's refusal-of-tech list |

Factions are static in count (defined at game start) but their `standing`
and `relationshipState` are what actually drive gameplay — this is where the
"ally becomes rival" and "capricious benefactor" behaviors live.

### 2.6 Economy

| Sub-entity | Fields | Notes |
|---|---|---|
| BudgetLedgerEntry | date, category, amount, direction (income/expense), ringId (nullable) | every transaction, queryable for the budget screens |
| MineralMarket | mineralType, currentPrice, priceHistory[] | gold, silver, copper, nickel, zinc, aluminum, iron, rare earths; drifts via random walk |
| SupplyContract | source (legitimate/black-market), goodType, quality, priceModifier | black-market entries can have a hidden "defect risk" field |
| MiningIncident | id, triggerDate, sourceFactionId (→ Martian Colonial Authority), craftLost (count), craftValueLost (currency), cautionPeriodWeeks, yieldReductionPercent, resolvedDate | logistics/economic engine record for the Martian mining-craft-seizure hindrance: fires a few times per game, immediately removes `craftLost` unmanned mining ships (a one-time expense) and applies `yieldReductionPercent` to asteroid-belt mining yield for `cautionPeriodWeeks`, after which it resolves and yield returns to normal; drives the two station-log entries described in the content design document (section 4, Martian Colony hindrances) |

**StationInventoryItem** — tracks every physical asset on the station
that has a condition, can age, and can eventually be sold:

| Field | Type | Notes |
|---|---|---|
| id | string | |
| category | enum | ship, ring-module, equipment, consumable-durable |
| itemType | string | matches the equipment slug from the asset manifest (e.g. `docking-bay-pod`, `mining-craft`, `pizza-oven`) |
| acquiredDate | game-date | used to compute age_factor for sell price |
| condition | number (0.0–1.0) | degrades over time and with use; drives the condition_factor in sell price formula |
| purchaseCost | currency | original cost; sell price = purchaseCost × condition × age_factor |
| currentSellValue | currency | computed field, recalculated each tick |
| isListed | boolean | whether it's currently on the sell screen |
| notes | string | optional flavor text for the station log when sold |

The sell price formula: `sellValue = purchaseCost × conditionFactor × ageFactor`
where `conditionFactor` ranges 0.15 (worn out) to 0.85 (lightly used)
and `ageFactor` starts at 1.0 and declines to 0.4 after 30 game-years.

Comic items (doughnut machine, pizza oven, non-functional refrigeration
module) are pre-seeded in the inventory at game start as flavor —
low dollar value, but they generate wry station-log entries when sold.

### 2.7 Event

The generic event/dilemma record.

| Field | Type | Notes |
|---|---|---|
| id | string | |
| triggerDate | game-date | |
| category | enum | meteor, distress-call, political, faction, crew-accident, market, milestone, tourist |
| sourceFactionId | ref → Faction | nullable |
| description | string | |
| choices | Choice[] | each choice has its own cost/benefit/consequence payload |
| resolved | boolean | |
| resolutionChoiceId | string | which choice the player picked |
| resultSummary | string | feeds the station log |

### 2.8 Milestone / Achievement

| Field | Type | Notes |
|---|---|---|
| id | string | |
| title | string | |
| flavorText | string | |
| unlockedDate | game-date | null until achieved |
| triggerCondition | reference | evaluated by the simulation engine, not stored as logic here |

### 2.9 StationLog entry (the newspaper)

| Field | Type | Notes |
|---|---|---|
| id | string | |
| date | game-date | |
| headline | string | |
| body | string | short paragraph, written in the wry/dramatic in-universe tone |
| relatedEntityId | string | optional — links back to the crew member, event, or faction involved |

### 2.10 TouristReview

| Field | Type | Notes |
|---|---|---|
| id | string | |
| date | game-date | |
| sentiment | enum | positive, neutral, complaint, suggestion |
| authorType | enum | human tourist, alien visitor, other |
| text | string | short, generated from current ring/morale/amenity state |
| ringReferenced | ref → Ring | nullable |

### 2.11 GameClock

| Field | Type | Notes |
|---|---|---|
| realMinutesPerGameWeek | number | default 20, could be a settings option |
| gameStartDate | date | |
| gameCurrentDate | date | |
| gameEndDate | date | start + 100 years, though the game likely doesn't hard-stop here |

---

## 3. Proposed SQLite table groupings

To avoid a 20-table sprawl, several of the smaller entities above can share
tables:

- `station` (single row)
- `rings`
- `crew_leaders`
- `crew_pools` (one row per ring)
- `crew_source_events` (log table)
- `ships`
- `factions`
- `budget_ledger` (log table)
- `mineral_market`
- `supply_contracts`
- `mining_incidents`
- `events` (includes resolved dilemmas; choices stored as JSON blob within the row rather than a separate table, since they're only read alongside the parent event)
- `milestones`
- `station_log` (log table)
- `tourist_reviews` (log table)
- `game_clock` (single row)

Log-style tables (`crew_source_events`, `budget_ledger`, `station_log`,
`tourist_reviews`) will grow large over a long game — Phase 1 should include
a simple pruning/archiving rule (e.g., keep full detail for the last N game
weeks, then collapse older entries into summarized monthly totals) so save
files don't balloon indefinitely.

---

## 4. Proposed project structure (Expo/React Native + TypeScript)

```
/app                    → screens (Expo Router or React Navigation)
  /station               station overview screen
  /rings                 ring management screens
  /crew                  crew leader + pool screens
  /fleet                 ship management
  /budget                budget/income screens
  /market                mineral market screen
  /log                   station log/newspaper screen
  /reviews                tourist reviews screen
  /factions               faction relationship screens
/engine                 → simulation engine (no React)
  tick.ts                 top-level weekly tick orchestrator
  crew.ts                 aging, hiring, morale, accidents
  economy.ts               budget, inflation, market drift
  events.ts                event generation + resolution
  factions.ts               standing changes, faction-specific behaviors
/store                  → Zustand store(s), one slice per entity group
/data                   → SQLite access layer (repositories per table)
/render                 → ring construction reveal (SVG clip-path logic, desaturation)
/types                  → shared TypeScript types/interfaces for every entity above
```

`/render` depends on `react-native-svg` for the elliptical `<clipPath>` used
by the ring construction reveal described in section 2.2a — worth adding to
the project during initial setup rather than bolting it on later.

---

## 5. What Phase 1 deliverable actually is

By the end of this phase, before moving to Phase 2 (the core tick loop), the
concrete output would be:

1. Finalized TypeScript interfaces for every entity above.
2. SQLite schema (`CREATE TABLE` statements) matching those interfaces.
3. A basic repository layer (read/write functions) for each table.
4. A Zustand store skeleton that can load a save file into memory and write
   it back out, with no game logic yet — just plumbing.
5. A minimal "new game" initializer that creates a station with default
   rings (the three mandatory ones, in their fixed slots), an empty crew
   pool, and the full faction list at neutral standing.

No gameplay yet at the end of Phase 1 — just a station that can be created,
saved, and reloaded. Phase 2 is where the tick loop starts actually changing
this data over time.

---

## 6. Responsive layout requirement

Flagged as a standing build requirement across every screen, not just
Phase 1: all text must wrap correctly on narrow devices (small phones,
e-readers) and in both portrait and landscape orientation.

React Native handles this well by default — `<Text>` wraps automatically
inside a flexible container, and there's no manual line-breaking to manage
as long as layouts use Flexbox (`flex`, `flexWrap`, `flexShrink`) rather
than fixed pixel widths. Two things worth building in from the start rather
than retrofitting later:

- Use `useWindowDimensions()` (or `Dimensions` + an orientation-change
  listener) to adjust layout — e.g., the health-screen metric-card grid
  could drop from 2 columns to 1 on very narrow widths, or from 2 to 3 on
  wide landscape/tablet screens — rather than hard-coding a column count.
- Avoid fixed-width containers for anything holding body text (task
  descriptions, newspaper entries, event dialogue); let width come from
  the parent flex container so text reflows naturally when the device
  rotates or the screen is smaller than expected.

Worth adding as a line item to every screen's build checklist: "verified
readable in portrait and landscape, down to narrow-device width."

---

## 7. Open questions for you

A few things worth deciding before I start writing code, since they affect
the schema:

- **Save slots** — one save file, or multiple (e.g., 3 save slots)?
- **Difficulty/starting conditions** — any variation at game start (e.g.,
  starting treasury, which faction the player is aligned with), or does
  every game start identically?
- **Crew leader naming** — should leader names be procedurally generated, or
  would you want a curated name list/pool to draw from?

These don't block starting Phase 1 — I can default to reasonable answers
(one save slot, one standard start, procedurally generated names) and you
can override any of them later.
