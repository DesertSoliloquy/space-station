# Project: Space Station — Mining Operations

## Overview

Mining is the second-largest income source after tourism. It operates
on a simple commerce-loop model: launch a transport, wait for it to
return full, sell the cargo automatically on arrival, repeat. The
Mining Operations tab gives the player a clear picture of the entire
fleet at a glance and lets them manage launches and fuel purchases
without leaving the screen.

---

## 1. Mining Operations tab — display fields

All values update each game-week tick. Layout: a compact status
dashboard at the top, fleet detail list below, action controls at the
bottom.

### Fleet status dashboard

| Field | Notes |
|---|---|
| Total mining transports owned | Integer count of all transports in any state |
| Fuel tanks in station storage | Integer count, displayed next to transport count |
| Docked (ready to launch) | Count of transports currently on station |
| Outbound (empty, en route) | Count heading toward Luna or asteroid belt |
| Inbound (full, returning) | Count heading back to station |
| Completed Commerce Loops | Running lifetime total — never resets |
| Cash on hand | Station treasury, shown here because the player may need to buy fuel |

### Inbound transport detail list

Each inbound transport gets one row:
- Transport ID (e.g. "MT-047")
- Destination it mined (Luna / Belt)
- Estimated cargo value — jittered ±1–3% around the actual value so
  the player sees a realistic estimate, not the exact figure
- Estimated hours until arrival (1 week = 168 hours)
- A small progress bar showing percentage of return journey completed

### Outbound transport detail list

Each outbound transport gets one row:
- Transport ID
- Destination (Luna / Belt)
- Estimated hours until reaching mining district

---

## 2. One Mining Commerce Loop — play sequence

### Step 1 — Player approves launches
Two stepper inputs on the Mining Operations tab:
- "Launch to Luna" — +/- buttons, typed field, minimum 0
- "Launch to Asteroid Belt" — +/- buttons, typed field, minimum 0

Confirm button launches all selected transports simultaneously.
If insufficient fuel tanks in storage: Confirm button is disabled,
with a warning label showing how many fuel tanks are needed. Player
may purchase fuel tanks directly from this tab without navigating
away (see section 4).

### Step 2 — Transit outbound
- Luna: 3 game-weeks outbound
- Asteroid belt: 9 game-weeks outbound (ratio 1:3)
- Each transport ticks down its estimated arrival each game-week

### Step 3 — Mining
Transports mine for 1 game-week (Luna) or 2 game-weeks (belt).
No player action required during this phase.

### Step 4 — Transit inbound
- Luna: 3 game-weeks inbound
- Asteroid belt: 9 game-weeks inbound
- Estimated cargo value displayed with ±1–3% jitter each tick
  (the jitter is cosmetic — actual value was determined at mining
  completion and does not change during transit)

### Step 5 — Arrival and sale
On arrival:
- Cargo is sold automatically at the actual mineral market price
  (not the jittered estimate)
- Station treasury incremented immediately
- Budget ledger entry written: `mining-income`, broken out by mineral
- Transport status resets to "docked"
- Mass balance slightly disturbed (same formula as launch)
- Commerce Loop counter increments by 1 for this transport's ID
- Station log entry generated: "{Transport ID} has returned from
  {destination} with a cargo valued at {actual value}."

### Full timeline (one loop)

| Phase | Luna | Asteroid Belt |
|---|---|---|
| Outbound transit | 3 weeks | 9 weeks |
| Mining | 1 week | 2 weeks |
| Inbound transit | 3 weeks | 9 weeks |
| **Total loop** | **7 weeks** | **20 weeks** |

---

## 3. Launch and arrival physics effects

Each launch and each arrival:
- Energy budget decreases slightly (launch: thruster burn from
  station's docking bay; arrival: docking maneuver energy cost)
  — approximately 0.2% of weekly station energy consumption
- Mass balance slightly disturbed — same trigger as all other mass
  movement events, attitude jets begin correcting within 1–2 ticks
- Radiator efficiency dips briefly in sympathy with mass balance

These effects are cosmetic-level small — no gameplay consequence
beyond the displayed values updating.

---

## 4a. Buying transports — from the Mining Operations tab

Never actually specified until now, despite the inline-purchase
pattern already being established for the old fuel-tank control above.
Two separate purchase controls, same tab, same inline style:

- **Buy Luna mining craft** — $120M each (economics.md section 4),
  stepper input, buy button. A purchased craft starts docked, ready to
  launch on a future tick.
- **Buy Belt mining craft** — $120M each, same pattern. These are a
  different purchasable ship type from Luna craft, not the same ship
  sent to a different place — real art exists for both distinctly.

A transport's destination is fixed at the type level now (a Luna
craft only ever launches to Luna, a Belt craft only to Belt) — the
existing "Launch to Luna" / "Launch to Asteroid Belt" stepper
controls in section 2 now just launch whichever type has docked
craft available, rather than sending a generic craft to either place.

## 4b. Propellant purchasing — from the Mining Operations tab

Reuses the same inline pattern once more, this time for the real
resource that gates launches: water and lead-208 propellant tanks,
per the destination-locked rule (Luna needs 2 water tanks per launch,
Belt needs 2 lead-208 tanks) from the Phase 6b addendum. Two stock
counts and two buy controls, same tab.

## 4c. RETIRED — old generic fuel tank purchasing

**This section is retired.** It predates the propellant-tank system
(water/lead-208, destination-locked to Luna/Belt respectively) added
later in the project, which is what actually gates mining launches
now — see the Phase 6b addendum on destination-locked propellant.
Left below for history only; don't build against it.

The player can buy fuel tanks directly within the Mining Operations
tab without navigating to the main purchase screen. A compact inline
purchase control appears at the bottom of the tab:

- Fuel tanks in storage: {count}
- Cost per tank: {price}
- Stepper: +/- with typed field
- Extended cost label (updates live)
- Buy button (debt allowed for fuel — mining is critical logistics)

Fuel tank price inflates with the station's `inflationIndex` over time.
Starting price (year 2100): **$2.4M per tank**.

**Carried forward, still true:** the inline-purchase-control pattern
(buy directly from the Mining Operations tab, no navigating away) is
worth reusing for the real propellant-tank purchase control — just
swap what it's buying.

---

## 5. Transport wear and retirement

Each transport has an `id_integer` in the SQLite database and a
`commerceLoopsCompleted` counter. When a transport's loop count
reaches the wear threshold, it is flagged as "worn" and offered on
the sell screen at its depreciated value.

| Difficulty | Wear threshold (loops) | Max transports |
|---|---|---|
| Easy | 400 | Unlimited |
| Moderate | 360 | 500 |
| Hard | 330 | 400 |

**On sale:** the transport's database row is marked
`status: 'sold'` rather than deleted — preserving the historical
record for the lifetime Commerce Loop counter and any station log
entries that reference its ID. The ID is never reused for a new
transport. A new transport purchased after the sale gets the next
available integer ID.

---

## 6. Starting fleet by difficulty

All games start with transports in all three states so mining income
arrives quickly and the player can see the system working immediately.

**Note added with the Luna/Belt craft-type split (see section 4a):**
the "Docked" row below predates that split and doesn't say how many
of the docked craft are Luna-type versus Belt-type. A roughly even
split is reasonable (e.g. Easy's 6 docked → 3 Luna, 3 Belt), but
Claude Code should confirm this rather than assume if it matters for
save-compatibility with any already-built saves.

| State | Easy | Moderate | Hard |
|---|---|---|---|
| Docked | 6 | 4 | 2 |
| Outbound (Luna) | 3 | 2 | 1 |
| Outbound (Belt) | 2 | 1 | 0 |
| Inbound (Luna) | 3 | 2 | 1 |
| Inbound (Belt) | 2 | 1 | 0 |
| **Total** | **16** | **10** | **4** |

Inbound transports on Easy and Moderate start at random points along
their return journey, so the player sees income arriving within the
first few game-weeks rather than waiting a full commerce loop.

---

## 7. Morning meeting briefing

The Transportation Director (or Director of Logistics) gives a brief
mining status report at every morning meeting — information only,
no approval required:

Template: "Station Director, we currently have {docked} mining
transports docked, {outbound} outbound, and {inbound} returning.
Inbound cargo is estimated at {estimated total inbound value}."

If any transports are worn and eligible for sale, the Director adds:
"{count} transport(s) have reached retirement threshold and may be
listed for sale."

If fuel tanks are low (fewer than docked transports × 2), the
Director flags this: "Fuel reserves are low — we have {tank count}
tanks for {docked count} docked transports."

---

## 8. Suggested additions and cosmetics

### Transport ID naming
Rather than purely numeric IDs, give each transport a human-readable
callsign in addition to its `id_integer`. The callsign is drawn from
a pool of mining-themed names and Greek mythology women — particularly
from Homer's Odyssey, which is thematically perfect for vessels that
travel long routes and return laden:

**Mining-themed callsigns:**
Ironclad, Prospector, Deep Seam, Dustrunner, Ore Hound, Regolith,
Payload, Gravel Queen, Belter's Pride, Vesta Run, Long Haul,
Silent Yield, Ceres Bound, Nickel Jack, Crater Dancer, Null G,
Black Dust, Stony Iron, Mass Driver, Perihelion

**From Homer's Odyssey — women of the voyage:**
Circe, Calypso, Penelope, Nausicaa, Athena, Anticlea, Arete,
Eurycleia, Melantho, Iphthime, Charybdis, Leucothea

**Greek goddesses and mythology:**
Demeter, Persephone, Artemis, Hera, Aphrodite, Hestia, Hecate,
Selene, Eos, Iris, Nemesis, Nike, Tyche, Eris, Nyx, Gaia,
Rhea, Themis, Mnemosyne, Thetis, Amphitrite, Galatea, Medusa,
Ariadne, Phaedra, Medea, Cassandra, Andromache, Hecuba, Helen,
Clytemnestra, Electra, Antigone, Ismene, Atalanta, Psyche, Echo,
Daphne, Io, Europa, Semele, Alcmene, Danae, Arachne, Niobe

Display format: "MT-047 Calypso" — the integer ID for the database,
the callsign for human reading. Players will develop attachment to
specific transports, especially ones that have completed many loops.
Calypso kept Odysseus for seven years; it seems right that a mining
transport bearing her name should be one of the longest-serving in
the fleet.

### Lifetime earnings display
On the transport detail screen (tapped from the fleet list), show:
- Commerce loops completed
- Lifetime mineral value delivered
- Date of first launch
- Current condition (%)

A transport that has delivered $40B in minerals over 380 loops is a
beloved workhorse that the player will mourn when it wears out.

### Mining incident station log flavor
Each arrival generates a short station log entry drawn from a template
pool. A few examples:

"MT-047 Dustrunner has returned from the asteroid belt. The crew
reports unusually rich nickel deposits. Cargo value: {value}."

"MT-023 Gravel Queen docked this morning after a Luna run. Third
loop this month. Cargo value: {value}."

"MT-091 Vesta Run has completed her 300th Commerce Loop. The crew
will be celebrated at the evening mess. Cargo value: {value}."

"MT-012 Long Haul returned from the belt. The crew is requesting
two weeks' leave. Cargo value: {value}. Request: pending."

### Visual fleet map
A simple diagram (not a detailed simulation) showing the station at
center, with dots representing each transport at its current position
along its route arc — Luna arc on one side, belt arc on the other.
Tapping a dot shows that transport's detail card. This is cosmetic
and read-only but makes the mining operation feel alive.

### Martian interference visual flag
When a Martian Colonial Authority mining craft seizure event is
active, affected transports show a small orange warning badge on
their fleet list row, and the yield reduction percentage is shown
clearly on the inbound estimate.

---

## 9. SQLite additions

New fields on the `ships` table for mining transports. (`weeksUntilArrival`
is not repeated here — it's now defined once on the general Ship entity in
`space-station-phase1-data-model.md` section 2.4, since every in-transit
ship type benefits from a visible ETA, not just mining craft.)

| Field | Type | Notes |
|---|---|---|
| id_integer | integer | Permanent unique ID, never reused |
| callsign | string | Human-readable name from pool |
| commerceLoopsCompleted | integer | Increments each full loop |
| lifetimeValueDelivered | currency | Running total of cargo sold |
| firstLaunchDate | game-date | |
| status | enum | docked, outbound-luna, outbound-belt, mining-luna, mining-belt, inbound-luna, inbound-belt, worn, sold |
| estimatedCargoValue | currency | Set at mining completion, displayed with jitter |
| actualCargoValue | currency | True value, credited on arrival |
| fuelConsumedTotal | integer | Fuel tanks used lifetime |

---

## 10. Build plan note

Mining Operations should be built in Phase 6 alongside the other
purchase and operational screens. The commerce loop logic lives in
`/engine/mining.ts` (already planned in Phase 2). The Mining
Operations tab is a new screen in `/app/mining/` that reads from
the ship store slice and displays the fleet in real time.
