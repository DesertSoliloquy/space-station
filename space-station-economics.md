# Project: Space Station — Game Economics

All figures in year-2100 dollars. The baseline assumption is roughly
10× current luxury pricing for near-Earth orbital tourism, adjusted
for a mature 75-year-old industry by 2100 where demand far exceeds
supply. Mining yields reflect asteroid-belt mineral extraction in an
era where the technology exists but logistics remain expensive.

All dollar amounts are starting values — the inflation system (already
in the data model) drifts these upward over the 100-year game clock.

---

## 1. Ring construction costs

Each ring is built in four phases (20%, 40%, 60%, 100% completion),
with costs paid per phase. A ring cannot operate until 100% complete.
Costs scale with ring type — entertainment and habitation require more
internal fit-out; environmental and docking are more mechanical.

| Ring type | Phase cost (each) | Total build cost | Weekly operating cost |
|---|---|---|---|
| Habitation & medical (mandatory) | $180M | $720M | $8.4M |
| Agriculture | $120M | $480M | $8M |
| Engineering & manufacturing | $200M | $800M | $14M |
| Science & education | $160M | $640M | $10M |
| Entertainment | $220M | $880M | $16M |
| Environment & comms (mandatory) | $140M | $560M | $6.3M |
| Docking bay (mandatory) | $150M | $600M | $7M |
| Tourist & arcade | $250M | $1,000M | $18M |

**Total cost to build all 8 rings:** ~$5,680M (~$5.7B)
**Total weekly operating cost (all 8 rings):** ~$87.7M/week

The 3 mandatory rings' operating costs were cut ~30% from their original
figures ($12M/$9M/$10M) post-launch, per direct player feedback: those 3
rings are always active from game start and can never be avoided, so their
combined cost was a fixed drain no player action could reduce — and since
mining income is fully player-driven (ships don't auto-relaunch after a
delivery — see space-station-mining-operations.md "Step 1"), a lapse in
actively redispatching the fleet meant this fixed cost alone could out-pace
passive income and spiral into unrecoverable debt.

Operating costs cover power, maintenance, consumables, and the ring's
share of station-wide logistics. Crew payroll is separate (see section 3).

---

## 2. Tourism — the primary income engine

### Tourist ring structure
Each tourist ring has 3 levels, with centripetal acceleration
increasing outward from hub:
- Level 1 (innermost): ~0.4g — suitable for guests who prefer light gravity
- Level 2 (middle): ~0.7g — most popular, Earth-like feel
- Level 3 (outermost): ~1.0g — full Earth gravity

Each level has **200 rooms**, giving one tourist ring a capacity of
**600 guests** at full occupancy. The pseudorandom stay-length
generator draws from this distribution:

| Stay length | Probability | Notes |
|---|---|---|
| 1 week | 20% | Weekend/short stay tourist |
| 2–4 weeks | 35% | Standard vacation |
| 1–3 months | 25% | Extended stay, premium guests |
| 3–6 months | 12% | Long-term residents/researchers |
| 6–12 months | 8% | Annual residents, very high value |

### Pricing (per guest per week, all-inclusive)

| Level | Weekly rate | Rationale |
|---|---|---|
| Level 1 (0.4g) | $180,000 | Budget orbital — still extraordinary luxury |
| Level 2 (0.7g) | $240,000 | Standard orbital tourism rate |
| Level 3 (1.0g) | $320,000 | Premium full-gravity suite |

These are all-inclusive (food, water, entertainment access, basic
medical). The hub flying lessons are a separate add-on at $8,000/session.

### Weekly food and water cost per tourist
- Food: $4,200/guest/week (premium orbital catering)
- Water: $800/guest/week (recycled, but resupply cost allocated)
- Medical/consumables: $600/guest/week
- **Total cost per guest: $5,600/week**

### Profit per guest per week (before ring operating cost allocation)

| Level | Revenue | Cost | Gross profit | Margin |
|---|---|---|---|---|
| Level 1 | $180,000 | $5,600 | $174,400 | 97% |
| Level 2 | $240,000 | $5,600 | $234,400 | 98% |
| Level 3 | $320,000 | $5,600 | $314,400 | 98% |

Tourism is deliberately very high-margin. The ring operating cost
($18M/week for one tourist ring) is recovered once occupancy reaches
roughly 60 guests/week at Level 2 rates — easily achievable once the
ring is established and reviews are positive.

### Weekly tourist income at varying occupancy (one ring, Level 2)

| Occupancy | Guests | Weekly revenue | After ring opex |
|---|---|---|---|
| 30% | 180 | $43.2M | $25.2M |
| 60% | 360 | $86.4M | $68.4M |
| 80% | 480 | $115.2M | $97.2M |
| 100% | 600 | $144.0M | $126.0M |

A fully-occupied tourist ring at Level 2 pricing covers the **entire
station's weekly operating cost** ($87.7M/week for all 8 rings) with
profit to spare. This makes tourism correctly the dominant income
driver — a well-run tourist ring is transformative.

---

## 3. Crew payroll

Total crew ~3,200. Payroll runs every two game-weeks.

| Department | Approx count | Weekly wage per crew | Weekly dept total |
|---|---|---|---|
| Executive administration | 40 | $8,500 | $340,000 |
| Habitation support | 250 | $4,200 | $1,050,000 |
| Medical | 200 | $6,800 | $1,360,000 |
| Agriculture | 300 | $4,000 | $1,200,000 |
| Engineering & manufacturing | 500 | $5,500 | $2,750,000 |
| Science & education | 250 | $6,200 | $1,550,000 |
| Entertainment | 200 | $4,800 | $960,000 |
| Environmental systems | 200 | $5,200 | $1,040,000 |
| Docking operations | 250 | $5,000 | $1,250,000 |
| Tourism & hospitality | 400 | $4,500 | $1,800,000 |
| Security & emergency | 200 | $5,300 | $1,060,000 |
| IT & AI operations | 100 | $7,200 | $720,000 |
| Logistics & supply chain | 250 | $4,600 | $1,150,000 |
| Finance & HR | 60 | $7,000 | $420,000 |
| **Total** | **3,200** | | **$16,650,000/week** |

Named leaders (directors, managers) earn 3–5× the departmental rate.
There are roughly 60 named leaders station-wide, adding approximately
$2.4M/week, bringing **total weekly payroll to ~$19M**.

Biweekly payroll (what the player actually sees): **~$38M per pay period**.

When the real wage trend is "gaining" (above inflation), add 10–25%
to the departmental rate for the affected pool. When "falling," morale
penalties begin within 4 weeks.

---

## 4. Small craft costs and operating expenses

### Purchase prices

| Craft type | Unit cost | Notes |
|---|---|---|
| Local crew transport | $12M | Short-range, frequent use |
| Earth transport | $280M | Atmospheric re-entry capable |
| Luna transport | $95M | Lunar surface capable |
| Rescue craft | $180M | Fast response, med-equipped |
| Outer-planet transport | $650M | Long-duration, shielded |
| Supply shuttle | $45M | High-volume cargo |
| Construction/repair | $38M | EVA-equipped, arm-fitted |
| Mining craft | $120M | Drill/extraction equipped |

### Weekly operating cost per craft (propellant, maintenance, crew allocation)

| Craft type | Weekly opex (active) | Weekly opex (docked) |
|---|---|---|
| Local crew transport | $180,000 | $12,000 |
| Earth transport | $2,800,000 | $85,000 |
| Luna transport | $620,000 | $28,000 |
| Rescue craft | $95,000 | $18,000 |
| Outer-planet transport | $4,200,000 | $140,000 |
| Supply shuttle | $380,000 | $22,000 |
| Construction/repair | $210,000 | $15,000 |
| Mining craft | $480,000 | $32,000 |

---

## 5. Mining income

Mining craft extract minerals from Luna and the asteroid belt. Belt
mining takes longer (higher transit cost) but yields richer ore.
Luna mining is faster but lower yield per trip.

### Base yield per mining craft per trip

| Source | Trip duration (game weeks) | Gross mineral value | Yield multiplier by difficulty |
|---|---|---|---|
| Luna surface | 3 weeks | $8M | Easy 600%, Medium 500%, Hard 400% |
| Asteroid belt | 12 weeks | $48M | Easy 600%, Medium 500%, Hard 400% |

### Net profit per trip after operating costs and craft wear

| Source | Difficulty | Gross value | Trip opex | Net profit | Margin |
|---|---|---|---|---|---|
| Luna | Easy (600%) | $48M | $8.4M | $39.6M | 83% |
| Luna | Medium (500%) | $40M | $8.4M | $31.6M | 79% |
| Luna | Hard (400%) | $32M | $8.4M | $23.6M | 74% |
| Belt | Easy (600%) | $288M | $37.4M | $250.6M | 87% |
| Belt | Medium (500%) | $240M | $37.4M | $202.6M | 84% |
| Belt | Hard (400%) | $192M | $37.4M | $154.6M | 80% |

### Jitter factor
Apply a ±20% random multiplier to gross yield per trip (uniform
random draw, different each trip). This means:
- Easy belt: net profit range roughly $190M–$311M per trip
- Hard belt: net profit range roughly $118M–$193M per trip

Martian craft seizures (the existing event) reduce active mining craft
count and add a 20% yield penalty for 4–8 weeks of caution afterward.

### Mineral breakdown (for the status screen display)

Each trip's gross value is split pseudorandomly across minerals:

| Mineral | Typical share of gross | Notes |
|---|---|---|
| Iron | 30% | High volume, lower price |
| Aluminum | 20% | Structural use, steady demand |
| Nickel | 15% | |
| Copper | 10% | |
| Zinc | 8% | |
| Silver | 7% | |
| Gold | 5% | Low volume, high value |
| Rare earths | 5% | Highest value per kg |

---

## 6. Secondary income streams

### Science patents
- Trigger frequency: roughly 1 discovery per 8–16 game-weeks per
  active science ring
- Research continuation cost (to approve): $2M–$8M (rolled at trigger)
- Royalty income: $800K–$4M/week for 20–80 weeks after patent granted
- Cumulative patent portfolio income for a well-run station over 50
  years: $200M–$800M total — meaningful but not dominant

### Manufacturing contracts
- Available when engineering ring is active
- Contract value: $15M–$80M per contract, delivered over 4–16 weeks
- Profit margin after materials and crew allocation: 35–55%
- Frequency: 1–3 active contracts at a time

### Lab leasing
- Science ring leases space to external researchers
- $800K–$2.4M/week per lease
- 2–6 active leases typical

### Hub flying lessons
- $8,000/session, 6 sessions/day at capacity
- Weekly revenue at full capacity: $336,000
- Operating cost (instructor crew time, equipment): $42,000/week
- Net: ~$294,000/week — small but free money once unlocked

---

## 7. Starting conditions by difficulty

### Starting treasury

| Difficulty | Starting treasury | Notes |
|---|---|---|
| Easy | $2,800M ($2.8B) | Enough to finish both mandatory rings and start two more |
| Moderate | $1,800M ($1.8B) | Enough for mandatory rings plus one more |
| Hard | $1,000M ($1.0B) | Enough for mandatory rings only, tight from day one |

### Starting assets (all difficulties)

All games start with:
- Environment/comms ring: 100% complete, operational
- Docking bay ring: 100% complete, operational
- 2 local transport craft
- 2 supply shuttles
- 1 rescue craft
- 1 construction/repair craft
- 2 mining craft (Luna-capable)
- 90 days of food/water/supplies stockpile
- Crew at minimum viable count for mandatory rings (~400 total)

### Starting PV array fill
- Easy: 60% of max (30,000 m², ~30.2 MW)
- Moderate: 50% (25,000 m², ~25.2 MW)
- Hard: 40% (20,000 m², ~20.1 MW)

### Debt interest rate
- Easy: 4% annually on negative treasury balance
- Moderate: 6% annually
- Hard: 9% annually

---

## 8. Defining a successful game

### Minimum success criteria (all difficulties)
- All 8 rings built and operational
- Station treasury positive (not in debt)
- Station morale average ≥ 0.65 (out of 1.0)
- Mass balance ≥ 0.70
- At least one tourist ring at ≥ 50% occupancy

### Full success criteria (bonus scoring)
Points are awarded for:
- Each ring built and operational
- Treasury milestones ($1B, $5B, $10B, $25B)
- Tourist ring occupancy levels
- Number of active mining craft
- Patent portfolio size
- Crew morale average
- Mass balance (closer to 1.0 = more points)
- Milestone achievements unlocked
- Years survived without going into debt

### Easy game success path
Build tourist ring early (weeks 20–40), get to 50% occupancy, run
2–4 Luna mining craft. By week 60 the station should be self-funding.
Belt mining unlocked by week 80 makes the endgame comfortable.

### Moderate game success path
Mandatory rings first, then a choice: tourist ring for fast income,
or engineering ring for manufacturing contracts as a slower safer path.
Mining crucial by week 40. Must manage debt carefully until week 60.

### Hard game success path
Starts in near-crisis — mandatory rings operational but almost no
capital for expansion. Must prioritize mining craft immediately to
generate cash, delay tourist ring build as long as tolerable, and
manage the Martian Colony interference events carefully. Every
morning-meeting task approval matters.

---

## 9. Weekly cash flow summary (steady-state, all 8 rings, moderate difficulty)

| Item | Weekly amount |
|---|---|
| Tourism (2 rings, 70% occupancy, blended rate) | +$168M |
| Mining (4 belt craft cycling, avg. per week) | +$67M |
| Manufacturing contracts | +$12M |
| Lab leasing + patents | +$8M |
| Hub flying lessons | +$0.3M |
| **Total income** | **+$255M** |
| Ring operating costs (all 8) | -$87.7M |
| Crew payroll | -$19M |
| Supply chain and logistics | -$18M |
| Small craft operating costs | -$12M |
| **Total expenses** | **-$136.7M** |
| **Net weekly profit** | **+$118.3M** |

A well-run moderate-difficulty station at steady state is highly
profitable — roughly $6.1B/year. Getting there from the starting
$1.8B treasury takes careful play for 40–60 game-weeks.

---

## 10. Food and agriculture economics

### Two sources of food

Food comes from two sources, in priority order:

1. **Agriculture ring production** — grown on station, cheaper than
   purchasing, four harvests per year (every 13 game-weeks). Harvest
   yield is always positive but varies by difficulty:
   - Easy: 100% of expected yield per harvest
   - Moderate: 85% of expected yield (weather/crop variation)
   - Hard: 70% of expected yield
   One agriculture ring at full staffing feeds approximately 1,800
   crew or tourists per week. A second ring doubles this.

2. **Purchased food sets** — bought from supply shuttles when on-station
   production is insufficient or as a stockpile buffer. Each food set
   covers one week of consumption for one crew member or tourist, and
   includes water in the purchase price. Food and water never spoil, so
   stockpiling is always safe.

### Purchase price per food-and-water set
- **Purchased set:** $6,800/week per crew or tourist
- **Grown on station:** ~$1,200/week equivalent cost (labor + power +
  supplies allocated to agriculture ring)
- **Savings per person per week from growing:** ~$5,600

This makes the agriculture ring one of the best long-term investments
in the game — at 3,200 crew plus tourists, growing your own food saves
roughly $18M/week compared to purchasing everything.

### Food purchase screen
- Shows: current stockpile (in weeks of supply), expected harvest
  schedule and yield, current weekly demand (crew + tourist headcount),
  cash on hand, cost per set, quantity selector, extended cost
- Buying in bulk is encouraged — no spoilage, and supply shortfalls
  hurt morale immediately
- Multiple variant images for food-water set (3 variants, as per naming
  convention doc)

---

## 11. Medical supplies economics

### Coverage
Medical supplies cover both crew and tourists. Crew medical is
included in their pay package (no separate charge to the player per
crew member), but the physical supplies must still be purchased.
Tourist medical is already factored into the $600/week/tourist figure.

### Purchase price per medical set
- One medical set covers 50 crew or tourists for one week
- Cost per set: **$280,000**
- At 3,200 crew + 600 tourists (one tourist ring): 76 sets/week needed
- Weekly medical supply cost: ~$21.3M

### Medical purchase screen
- Shows: sets currently in storage, sets needed per week (based on
  current headcount), cash on hand, cost per set, extended cost
- Quantity input: suggest a **stepper control** (+/- buttons with a
  typed number field) rather than a scroll bar — more precise for
  large quantities, easier to use on a touchscreen, and avoids
  accidentally scrolling past the desired amount
- Debt is allowed: cash on hand may go negative to cover critical
  medical supply purchases
- Multiple variant images for medical set (2 variants)

---

## 12. Major scientific discovery

### Probability and value
- Trigger probability: **0.8 per game-year** (~1.5% per game-week)
  when a science ring is active and staffed
- Each discovery requires a research continuation approval at morning
  meeting (cost: $5M–$20M, rolled at trigger)
- Patent value: **$180M–$620M** in royalty income, paid out over
  20–60 weeks after the patent is granted
- Multiple active patents stack — a station that consistently approves
  research can build a meaningful royalty portfolio over decades

### Distinguished from the existing patent system
The existing system (section 6 above) covers routine research
contracts worth $800K–$4M/week. This major discovery is a separate,
rarer event — a single breakthrough worth hundreds of millions — that
fires at 0.8/year rather than every few weeks. Both systems run
independently.

---

## 13. AI logistics purchase screen

### What AI logistics does
Purchasing weeks of AI logistics provides a bundle of benefits:
- Lowers purchase price on all supply commodities: **8% discount**
- Lowers ring construction cost: **1–3% per two weeks** of active
  AI logistics coverage (rolled randomly in that range each tick)
- Increases mining yield: **+12%** to gross mineral value per trip
- It is always financially worth purchasing — the savings exceed the
  cost within 2–3 weeks on a fully-operational station

### Pricing
- **1 week of AI logistics:** $4.2M
- **4 weeks:** $15M (slight bulk discount)
- **12 weeks:** $42M (best value)

### IT server hardware (separate from AI logistics)
- Purchased on the same screen, separate tab
- Each hardware set reduces ongoing IT/AI operations expense by
  $180,000/week
- Cost per set: $3.8M
- Payback period: ~21 weeks — always worth it eventually
- Diminishing returns after 6 sets (server capacity saturated)

---

## 14. Sell screen — obsolete and worn equipment

The sell screen lists items the station no longer needs, each with a
suggested sell price and a Sell button. There is always a buyer
(the game abstracts the buyer as "supply market"). Items depreciate
from their purchase price based on age and condition.

### Sell price formula
`sell price = purchase price × condition_factor × age_factor`
- condition_factor: 0.15 (worn out) to 0.85 (lightly used)
- age_factor: 1.0 (new) declining to 0.4 after 30 game-years

### Sellable item pool

| Item | Notes | Approx sell price range |
|---|---|---|
| Docking bay pod (complete unit) | Hydraulics + electronics as a unit | $80M–$320M |
| Broken mining craft | Salvage value | $8M–$35M |
| Worn transport craft (Earth/Luna, same category) | Still flyable elsewhere | $40M–$180M |
| Obsolete local crew transport | Replaced by newer model | $3M–$9M |
| Entire entertainment module | Venue fit-out, ring-level | $120M–$380M |
| Depleted alien power pods | Exotic material value | $2M–$8M |
| Batteries no longer holding charge | Recycling value | $180K–$600K |
| Worn living quarters module | Habitat salvage | $45M–$140M |
| Doughnut making machine | Beloved but broken | $12,000–$45,000 |
| Brick pizza oven (no longer heats) | Collector's item, claim: "used in space" | $28,000–$95,000 |
| Refrigeration module (non-functional) | Parts value | $85,000–$240,000 |
| Worn farming equipment set | Parts/scrap | $400K–$1.2M |
| Surplus IT server hardware | Still functional, just older | $800K–$2.4M |
| Outdated security equipment | Non-critical systems | $200K–$900K |
| Surplus repair parts containers | Overstock from bulk purchase | $1.2M–$3.8M |
| Old construction materials (surplus) | Leftover from completed ring | $2M–$8M |

The doughnut machine and pizza oven are comic entries — low dollar
value but good for the station log ("Someone finally sold the oven.
It fetched $34,000 and reportedly the buyer wept.").

Staff meeting approval is required before selling (per earlier design
decision), and the sale generates a station log entry.

---

## 15. Entertainment acts (booking screen)

### Economics
- Acts are booked via the purchase screen's own tab
- Act cost: **$180,000–$1,400,000** depending on act type and
  performer reputation (pulled from a pool)
- Tourist attendance: **70–90%** of current tourist population
  (pseudorandom draw each booking)
- Ticket price per tourist: **$8,000–$22,000** per show
  (varies by act type and performer tier)
- Net profit: always positive — the act always earns more than it costs

### Example economics (300 tourists, 80% attendance, mid-tier act)
- Attendance: 240 tourists
- Ticket price: $14,000
- Gross revenue: $3.36M
- Act cost: $680,000
- Net profit: **$2.68M** per show

### Act pool (with performer name pool drawn from the leadership name pool)

| # | Act type | Cost tier | Ticket price tier |
|---|---|---|---|
| 01 | Bluegrass Music Band | Low | Mid |
| 02 | Folk Singer Band | Low | Mid |
| 03 | Blues Music Band | Low | Mid |
| 04 | Jazz Players Band | Mid | Mid |
| 05 | Stage Magician / Mentalist | Mid | Mid |
| 06 | Knife Throwing Carnival Act | Low | Low |
| 07 | Contortionist | Low | Low |
| 08 | Acoustic Singer-Songwriter | Low | Mid |
| 09 | Mariachi Band | Low | Mid |
| 10 | Stand-Up Comedian | Mid | Mid |
| 11 | Improv Troupe | Mid | Mid |
| 12 | Acrobat / Circus Performer | Mid | High |
| 13 | Steel Drum Band | Low | Mid |
| 14 | Pianist / Keyboardist | Mid | High |
| 15 | Zero-g Dance Troupe | High | High |
| 16 | Classical String Quartet | Mid | High |
| 17 | Holographic Light Show | High | High |
| 18 | Storyteller / Spoken Word | Low | Low |
| 19 | Alien Cultural Performance | High | Very High |
| 20 | Comedy Magic Show | Mid | Mid |

Act #19 (Alien Cultural Performance) is only available if an alien
station exists in the current game. It commands the highest ticket
prices and near-100% tourist attendance.

Performer names are drawn from the same first/last name pool as
station leaders, so "Amara Nakamura and her Jazz Quartet" or
"Wolfgang Petrov: Stand-Up Comedian" feel like real people.

---

## 16. Economic setbacks

All setbacks are rare. Easy game: none. Moderate: probability 0.05
per year for any single setback. Hard: probability 0.10 per year.
Only one TypeScript file handles all setback types (event-driven,
same pipeline as the existing event system).

| # | Event | Moderate effect | Hard effect |
|---|---|---|---|
| 1 | Decompression in agriculture ring | -5% food yield for 13 weeks | -15% food yield for 13 weeks |
| 2 | Decompression in tourist arcade ring | 1–2% tourists displaced; refund their fee if no room available | 2–3% tourists displaced; refund their fee if no room available |
| 3 | Docking bay malfunction | Minor mining income delay (1–2 week reduction); player offered option to immediately purchase a spare docking bay pod to avoid the loss | Same, but delay is 2–3 weeks |
| 4 | Supply shuttle delay (pirates/smugglers) | One supply category arrives 2 weeks late; slight price increase | Two categories delayed; larger price increase |
| 5 | Power conduit failure | One ring operates at 80% efficiency for 3–5 weeks during repair | Two rings affected; 60% efficiency |
| 6 | Crop blight in agriculture ring | -10% harvest yield for one quarter | -25% harvest yield for one quarter |
| 7 | Black market supplies discovered | One recent supply purchase found to be substandard; partial refund from smuggler seizure | No refund; full replacement cost |
| 8 | IT systems outage | Logistics costs +8% for 2 weeks | Logistics costs +15% for 3 weeks |
| 9 | Entertainment ring equipment failure | One entertainment venue offline for 3 weeks; slight tourist morale dip | Two venues offline; larger morale dip |
| 10 | Unexpected medical emergency (crew) | One-time medical supply cost: $4M–$8M | $8M–$16M |

---

## 17. Morning meeting purchase integration

The morning meeting and the purchase screen share the same underlying
cost-estimate logic. The department head at the meeting tells the
player exactly what is needed, what it will cost, and the current cash
on hand — then the player approves or defers. If approved at the
meeting, the purchase is executed immediately without requiring the
player to navigate to the purchase screen separately.

One `.tsx` component handles both contexts:
- **Meeting mode:** renders as a modal card within the morning meeting
  screen, showing item, quantity, unit cost, extended cost, cash on
  hand, and Approve/Defer buttons
- **Purchase screen mode:** renders as the full buy tab for that
  commodity, with the same data plus the stockpile/demand display

This avoids duplicating logic and ensures the cost estimate shown at
the meeting always matches what the purchase screen would show.

---

## 18. Successful game — updated criteria

Building on section 8, the following additions reflect your notes:

- Full crew occupancy (all rings staffed to required headcount)
- Full tourist occupancy (all tourist ring rooms occupied) — or as
  close as tourism demand allows
- Food stockpile ≥ 4 weeks of current demand
- Medical supplies stockpile ≥ 4 weeks of current demand
- Water reserves ≥ 4 weeks of current demand
- No supply category in critical shortage (< 1 week remaining)
- Treasury positive or within manageable debt (< 10% of weekly income)

---

## 19. Orbital private suites — detached floating luxury habitats

Private orbital suites are small self-contained ring habitats that float
near the station at a safe distance, tethered loosely. They are not
attached to the spindle and do not occupy any of the 8 ring slots.
The ultra-wealthy rent them for exclusive private stays.

### Purchase cost per suite
- Each orbital suite costs **$420M** to purchase and deploy.
- Maximum of 4 suites deployable per station (one per suite variant).
- Weekly maintenance cost per suite: **$1.8M** (whether occupied or not).

### Rental pricing by suite (based on interior luxury level)

| Suite | Interior character | Weekly rate |
|---|---|---|
| Suite 4 | Chandelier dining, casino, top-tier finishes | $8M/week |
| Suite 1 | Private pool, amber lounge, dramatic views | $6M/week |
| Suite 2 | Central hub feature, neon entertainment system | $5M/week |
| Suite 3 | Rich but slightly more utilitarian luxury | $4M/week |

Payback period per suite (at average 60% occupancy):
- Suite 4: ~15 weeks
- Suite 3: ~24 weeks
All suites are profitable long-term investments once deployed.

### Guest stay length
Pseudorandom draw, weighted toward shorter stays — these guests are busy:
- 1 week: 40%
- 2–3 weeks: 35%
- 1 month: 18%
- 2–3 months: 7%

### Starting occupancy by difficulty

| Difficulty | Suites occupied at game start | Notes |
|---|---|---|
| Easy | 2 of 4 | Both generating rental income from turn one |
| Moderate | 1 of 4 | |
| Hard | 0 of 4 | No passive suite income at game start |

Weeks-remaining for each starting occupied guest is drawn from the same
pseudorandom guest-stay-length weighting above, not a separate table.

### Celebrity guest system (station log mad-lib)

Template: `"{title} {first} {last} ({profession}) has checked in to
Orbital Suite {number} for {duration}. Staff are reminded to maintain
discretion."`

Guest prestige is matched to suite tier — the engine picks a profession
from the appropriate prestige band and assigns the suite accordingly:

**Suite 4 prestige band:** former head of state (undisclosed nation),
retired Supreme Court Justice, heir to the Voss-Whitmore mining fortune,
Academy Award–winning film director, galactic-class sommelier

**Suite 1–2 prestige band:** three-time world chess champion,
renowned asteroid geologist, bestselling novelist of the *Blood and
Silk* series, Olympic zero-g gymnastics gold medalist, Martian colony
liaison (unofficial), celebrated neurosurgeon

**Suite 3 prestige band:** beloved soap opera villain (seventeen
consecutive years), the inventor of synthetic pepperoni, notorious art
forger (acquitted), the solar system's most expensive divorce attorney

**Title pool:** Dr., Dame, Sir, The Honorable, Professor, Chef,
Admiral (retired), His Excellency, Maestro, Coach

**First name pool:** Valentina, Rodrigo, Oksana, Percival, Bettina,
Kwame, Isadora, Thaddeus, Luminița, Beaumont, Xiulan, Octavia,
Desmond, Fatimah, Barnabas

**Last name pool:** Voss-Whitmore, Delacroix-Singh, Okonkwo, Flambeau,
Tretiak, Abernathy, Goldschmidt, Nkemdirim, Szymańska, Carruthers,
Beausoleil, Nakashima-Park, Throckmorton, Mbeki-Laurent, Finsterwald

### Reviews
Celebrity guests generate their own review pool, distinct from regular
tourist reviews. Tone is imperious, particular, and occasionally
backhanded:

- "Venus in the upper left quadrant of the bedroom ceiling was too
  bright, disturbing my sleep. Station Director refused to either
  rotate my suite, or move the planet. One star! I would give zero
  if Google would let me!"
- "Before I got here, I demanded that the bath towels in my suite
  match the bed sheets and blankets, color Fresh Lemon #fffa6b, but
  when I arrived they were Stale Lemon #fffc69! I was shocked and
  mortified. There is no excuse for such a blatant and I must say
  hostile mistake! It took six days to boost the correct color towels
  into orbit, one entire day to match my suite's orbit, and four hours
  before the bell hop finally knocked at my hatch with the right
  towels, sheets, and blankets! Zero stars! Stay at the AI Station:
  it never makes mistakes!"
- "The Milky Way view was acceptable. The sommelier recommended a
  Martian vintage I found pedestrian. Three stars."
- "Adequate. I have stayed in worse orbital facilities. The chandelier
  flickered twice."
- "The staff maintained appropriate discretion. The synthetic pepperoni
  was surprisingly authentic. Five stars."
- "I did not appreciate the bear sighting notice slipped under my door.
  Nevertheless, the pool was exceptional."
- "I requested the station stop rotating. They declined. Deducting
  one star."
- "The zero-gravity hub flying lesson was not included in my suite fee.
  I found this surprising and said so."
- "The mattress was adequate. I have slept on better mattresses
  in lower orbit."
- "Someone in an adjacent suite was playing a steel drum band at what
  I can only describe as an unreasonable hour."
- "The station's rotation speed is slightly faster than I prefer.
  No one seemed interested in my opinion on this."
- "My breakfast arrived eleven minutes late. I timed it."
- "The view of Earth is lovely but it does keep moving."
- "I asked for still water. They brought sparkling. I did not
  complain at the time but I am complaining now."
- "The other guests in the tourist ring were visible through my
  window. I did not care for this."
- "The bear, if it was indeed a bear, had no business being in
  the corridor outside my suite at 3am. Four stars."
- "Perfectly pleasant. I would return if the coffee were hotter,
  the music quieter, and the staff less cheerful."
- "My late husband always said one should never stay anywhere
  one cannot complain about. This makes that difficult. Five stars."
- "I was assured this was the finest suite on the station. I
  have no way to verify this and it bothers me slightly."
- "The towels were folded into the shape of a small spacecraft.
  I appreciate the effort but prefer a simple rectangle."
- "Exceptional in every regard. I have already told seventeen
  people not to come here so I can keep it to myself."

### Station log entries
When a celebrity checks in or out, the station log generates a brief
entry using the mad-lib template. Check-out entries may include a
one-line review quote. The naming convention doc lists the four suite
image slugs as `orbital-suite_1` through `orbital-suite_4`, with
manifest entry `"orbital-suite": 4`.

---

## 20. Orbital suite — purchase screen and economic integration

### Purchase screen tab

The orbital suite gets its own tab on the purchase screen, swiped to
alongside the other commodity tabs. Unlike supply purchases (which are
bought in quantity sets), orbital suites are purchased one at a time
as capital assets — up to 4 total.

**Tab display:**
- Four suite cards shown side by side (or scrollable on narrow screens),
  each showing: suite image (landscape variant), suite number, interior
  character description, weekly rental rate, weekly maintenance cost,
  estimated payback period at 60% occupancy, current status (not owned /
  owned-vacant / owned-occupied / owned-under-maintenance)
- Purchase button per suite — disabled if already owned or if treasury
  insufficient (debt not allowed for suite purchase; must have cash on hand)
- Once purchased, the button changes to a "Deploy" button if not yet
  active, then shows occupancy status once deployed
- Cash on hand displayed prominently at top of tab

**Stepper control:** not used here — suites are bought one at a time,
not in quantity. A single Confirm button per suite with a cost
confirmation dialog is more appropriate.

### Morning meeting integration

The Director of Visitor Experience raises orbital suite topics at
morning meetings in these situations:

- A suite needs maintenance (condition has degraded): presents repair
  cost and estimated downtime, player approves or defers
- A suite has been vacant for more than 8 weeks: suggests a promotional
  rate reduction (5–15%) to attract bookings, player approves or declines
- A celebrity guest is departing and left a review: read aloud in the
  meeting with appropriate gravity ("Station Director, Dame Oksana
  Throckmorton has departed Orbital Suite 4. She left the following
  remarks...")
- A new celebrity booking has arrived: announces the guest, suite, and
  duration, allowing the player to feel appropriately pleased

### Economic integration — budget ledger categories

Orbital suite transactions use these budget ledger categories:
- `suite-purchase` — one-time capital expense when bought
- `suite-maintenance` — weekly recurring cost per owned suite
- `suite-rental-income` — weekly income per occupied suite
- `suite-repair` — occasional repair costs approved at morning meeting

### Station health screen

Orbital suites appear on the Economy tab of the station health screen:

| Field | Notes |
|---|---|
| Suites owned | 0–4 |
| Suites currently occupied | count + guest name (if celebrity) |
| Weekly suite income | sum of all occupied suite rates |
| Weekly suite maintenance | sum of all owned suite maintenance costs |
| Net weekly suite contribution | income minus maintenance |

### Station inventory

Each owned suite is also a `StationInventoryItem` — it can age,
degrade in condition, and eventually be listed on the sell screen if
the player decides to offload it. Sell value follows the standard
formula (purchase cost × condition × age factor), so a well-maintained
suite retains most of its $420M value while a neglected one may fetch
only $80–$120M.

### Naming convention and manifest

Suite images follow the ring naming convention (landscape + portrait,
rotation for portrait):

```
orbital-suite_1_landscape.png / orbital-suite_1_portrait.png
orbital-suite_2_landscape.png / orbital-suite_2_portrait.png
orbital-suite_3_landscape.png / orbital-suite_3_portrait.png
orbital-suite_4_landscape.png / orbital-suite_4_portrait.png
```

Manifest entry: `"orbital-suite": 4`

Suite images go in `/assets/suites/` — a new folder alongside
`/assets/rings/` and `/assets/equipment/`, since suites are neither
rings nor equipment.

### Build plan note

The orbital suite system should be built in Phase 6 alongside the
other purchase screen tabs. It shares the same morning meeting
integration code path as the other purchase types, but uses a single
confirm-button pattern rather than a stepper control, and its asset
cards are larger (showing interior detail at a glance) than the
commodity item cards.

---

## 21. Equipment pricing index and remaining items

Purchase prices for equipment items live throughout this document
under topic-based section headers, not grouped by manifest slug. This
section is a lookup index, plus prices for the items that weren't
priced anywhere else.

### Index — already priced elsewhere in this document

| Manifest slug(s) | Price | Section |
|---|---|---|
| `food-supplies-package`, `water-ice-supply-package`, `food-water` | $6,800/person/week | 10 |
| `medical-supplies-set` (formerly split between this and the now-retired `medical-equipment`) | $280,000/set | 11 |
| `ai-logistics-contract` | $4.2M/week (or $15M/4wk, $42M/12wk) | 13 |
| `it-server-set` (the `it-server-hardware` equipment-tab item is retired) | $3.8M/set | 13 |
| `orbital-suite` | $420M | 19 |

### Newly priced here

| Manifest slug | Price |
|---|---|
| `fuel-canister` | $1,200,000 |
| `propellant-tank-water` | $900,000 |
| `propellant-tank-lead208` | $2,800,000 |
| `battery-pack` | $3,800,000 |
| `alien-energy-pod` | $22,000,000 |
| `security-access-panel` | $900,000 |
| `security-scanner` | $1,100,000 |
| `security-turret` | $2,800,000 |
| `farming-equipment` | $2,000,000 |
| `regolith-shielding-shipment` | $2,400,000 |
| `repair-parts-package` | $3,200,000 |
| `construction-materials-package` | $7,000,000 |
| `small-craft-bay` | $38,000,000 |

The battery pack, alien energy pod, security items, and farming
equipment prices were back-calculated from the depreciated sell-price
ranges already listed in section 14 (working the sell formula
backwards), so they're reasonably well anchored rather than picked in
isolation. The rest are considered reasonable first-draft numbers at
the right scale, worth revisiting once the economy is actually running
in Phase 6a testing.
