# Project: Space Station — Content Design

This document previously existed only as an "addendum" that referenced a
"previous document" for the foundational material — that base document
was never actually in the delivered set. Parts 1-4 below fill that gap
with what's been approved in chat but never written down anywhere. Part 5
onward is the original addendum content, carried forward, with one
correction (construction images, 5.2) and the expanded morale-events list
(5.3) folded in.

---

# Part 1 — Leadership & crew organization

## 1.1 Org chart

A Station Director (the player) oversees directors/managers across:
commerce, medical, agriculture, engineering, science, entertainment,
environmental systems, docking, visitor experience, security,
transportation, IT, HR, logistics, and AI systems.

Separate "newspaper-only" roles appear in station news but never attend
morning meetings: chief physician, nursing supervisor, emergency response
supervisor, pharmacy manager, behavioral health manager, and other
department-level directors/managers not part of the core morning-meeting
roster.

## 1.2 Crew scale

Total station crew: roughly 3,000-3,500, split across executive admin,
habitation, medical, agriculture, engineering & manufacturing, science &
education, entertainment, environmental systems, docking operations,
tourism & hospitality, security & emergency services, IT & AI operations,
logistics & supply chain, and finance & HR.

Only department heads, leaders, directors, supervisors, engineers, and
coordinators are individually named and tracked (`CrewLeader` in the
Phase 1 data model); everyone else is an aggregate `CrewPool` per ring.
Named leaders are gender-balanced — equal numbers of women and men, equal
responsibilities and abilities. Leadership and secondary-staff names are
drawn from generated pools, not one-off unique names.

Crew are paid every two weeks. A labor-union renegotiation mechanic lets
the player agree to raise pay/benefits beyond inflation, so quality of
life can genuinely improve over time rather than just track (or fall
behind) inflation. This only affects the existing wage/inflation
economics and morale system already specified — it is not a separate
recruitment-effect mechanic.

## 1.3 Morning meeting

Staff bring tasks with a cost/timeframe for the Station Director to
approve or reject, tracked on the station health progress screen, sorted
by task duration.

---

# Part 2 — Rival factions

The player selects a faction to represent at game start. Factions can be
rivals, allies, or (for a few) both across a game.

| Faction | Character |
|---|---|
| Soviet | Playable/rival faction |
| Chinese | Playable/rival faction |
| Earthling/US | Playable/rival faction |
| Lunan | Based on Luna; playable/rival faction |
| European Consortium | Can shift between ally and rival — or start as one and become the other — over the course of a game |
| Megacorp | Owned/run by a capricious multi-trillionaire woman; present in every game; can act as rival, benefactor, or both at once — roughly 8 ways to hinder and 20 ways to help the player, recurring randomly. Holds a monopoly on quark-gluon power pods for small craft, with occasional refusal to sell. |
| Belter/Asteroid Collective | Occasional labor-union issues the player must deal with |
| Martian Colonial Authority | Conflict over asteroid-belt ownership; the player can answer Martian distress calls for goodwill. Drives Hard-mode hindrances (5.4 below) and the mining-craft-seizure event (5.4, and `MiningIncident` in the Phase 1 data model). Name pool below. |
| Luddite Enclave | A reimagined Religious/Utopian faction — eschews technology and higher education, uses goats/horses/draft animals to work its fields |
| Automated/AI Station | Fully automated, no habitat control or food production of its own — a deliberate echo of James P. Hogan's *The Two Faces of Tomorrow*; its lack of human labor would upset trade unions. Sells IT/AI-ops and logistics services to the player (the `ai-logistics-contract` purchase item). |
| Pirates/Smugglers | Sell inferior black-market supplies to the player, and steal supplies from the player to sell elsewhere, reducing player income |
| Space Aliens | Economic/cultural rival only — no combat, no violent alien-enemy trope. Trade for goods/commodities unavailable at home, vacation on Earth and at the player's station, may need supplied breathing-gas tanks (or may not breathe at all), can choose their preferred ring gravity level for comfort, and enjoy pepperoni pizza and Western gunfighter films. |
| Anti-Space Earth Lobby | A large anti-space, anti-science political faction on Earth that can inhibit station funding |

## Martian Colonial Authority name pool

First + last, same combinatorial approach as the leadership pool, kept
separate so Martian characters never overlap with the station's own
staff. 20 × 20 = 400 combinations.

First: Aurelio, Bettina, Casimir, Delphine, Ewan, Fenna, Grigor, Helena,
Ilja, Josefine, Kaito, Liora, Marek, Noor, Otto, Perpetua, Radomir,
Sunniva, Torben, Ulyana

Last: Aldric, Barrington, Corvina, Duval, Eshkol, Falkenrath, Gorecki,
Haldane, Isaksen, Jorstad, Karolyi, Lindenmeier, Moraine, Nowicki,
Osterman, Pellegrin, Ravensworth, Solheim, Tarrant, Voss

---

# Part 3 — Energy & resources

Four energy production sources:

1. **Local photovoltaic array** — untethered, expandable by the player as
   a capital investment (higher upfront cost, low ongoing maintenance),
   with battery swapping. PV efficiency assumed at 74% (future tech).
   Starting fill by difficulty: Easy 60%, Moderate 50%, Hard 40%.
2. **Lagrange-point solar power utility** — purchasable, with battery
   swapping.
3. **Fuel-burning generator.**
4. **Alien quark-gluon-plasma batteries** — expensive but long-lasting,
   sold under the Megacorp monopoly (Part 2). An achievement exists for
   affording one.

Ice mining (Luna/asteroid belt) feeds water via electrolysis, which also
produces hydrogen/oxygen for station life support.

Small craft need propellant: mined-lead ejection (expensive) or water
propellant (cheaper).

Law mandates public financial disclosures from all stations, viewable by
the player for comparison against rivals.

## Production, consumption, and display — added late, previously undefined

The four sources above were only ever a concept list — no production
figures, consumption tracking, purchasable generator fuel, or display
existed anywhere until now.

**Demand:** each active ring consumes a baseline energy amount; small
craft launches and dockings add small cosmetic-level draws (see
`space-station-mining-operations.md` section 3). Total demand is the
sum of all of these each tick.

**Supply:** PV array and Lagrange solar contribute based on their
current fill/capacity; alien quark-gluon batteries contribute a
steady high output once owned; the fuel-burning generator only
activates and contributes when the other three don't cover total
demand — it's the backstop, not an always-on source.

**Generator fuel** is a new purchasable item — separate from
propellant tanks, separate from the retired mining-operations.md fuel
concept. Exact price not yet set; price it in a similar band to
`fuel-canister` from the equipment manifest (economics.md section 21)
unless a better anchor turns up.

**Shortfall handling — mirrors the financial safety net's philosophy,
not a hard failure state:** if total demand exceeds total supply even
with the generator burning fuel (generator fuel exhausted, or supply
still short), don't blackout or hard-fail anything. Instead: an early
warning from the Director of Engineering at the morning meeting once
reserves run low, and if an actual shortfall happens, a mild, visible,
recoverable ring-efficiency penalty (a small hit to output/comfort,
not a game-ending state) until supply catches up. Time never stops for
this either, same principle as the financial safety net.

**Display:** a station energy panel — could live on the Status screen
or its own tab — showing current total production, total consumption,
and the breakdown by source, updating live each tick.

---

# Part 4 — Special systems

## 4.0 Earth/Luna vacation approvals — new, his idea

Crew (and possibly tourists, if it extends naturally) can periodically
request vacation trips to Earth or Luna, surfaced at the morning
meeting the same way any other approvable task is — a real decision,
not automatic. Approving dispatches an Earth transport ($280M,
economics.md section 4) or Luna transport ($95M) for the trip; both
ship types have existed in the pricing table with no gameplay function
until this. Reuses the existing morning-meeting approve/reject
machinery and the existing ship-dispatch/ETA system rather than
needing anything new built underneath it — this is a content addition
on top of established mechanics, not a new system.

## 4.1 Neighbor station catastrophic failure (rare event)

The player chooses whether to fund a refugee evacuation/rescue, with
reputation/tourism/crew-defection consequences either way. Refugee
headcount and expenses are tracked on station status; refugees are
recruitable as crew; Earth government or the disabled station eventually
reimburses costs over time.

---

# Part 5 — Original addendum content

## 5.1 Science & Education patents

A new task/event type under Science & Education: on a time tick, there's
a chance the department rolls a "discovery," which the Science Director
brings to the next morning meeting. If approved (usually a modest
research-continuation cost), it resolves into a patent that pays out
royalty income over time — a recurring small income stream rather than a
one-off lump sum, so a station that's invested in research over many
years builds up a portfolio of quiet background income. Fits into the
existing budget ledger as its own income category.

## 5.2 Ring construction rendering — corrected

**This corrects a contradiction found in review.** An earlier pass of
this document said construction progress would use four separate image
states (20/40/60/100%) per ring per type. That was superseded: the
actual, current, correct approach — specified in
`space-station-phase1-data-model.md` section 2.2a — is **one** completed-
ring source image per ring type, rendered at two layers (full-color
"built" and desaturated "unbuilt") and clipped to an elliptical arc by
`constructionProgressPercent`, using an SVG `<clipPath>`. This replaced
the four-image plan because Midjourney reliably renders complete rings
but not partial ones. If you're reading this and building against the
four-image version, stop — the data model doc is the correct one.

## 5.3 Crew morale events

Sixty events, grouped for reference. All are candidates for the same
event/task pipeline as other station happenings — cost/timeframe/approval
where relevant, pure flavor where not.

**Food & dining**
1. A surprise real-coffee shipment turns the mess hall into a weeklong
   social hub
2. A crew member's homemade hot sauce goes viral station-wide and gets
   added to the menu
3. First-ever harvest of strawberries from the ag ring makes the rounds
   as a treat
4. An informal cook-off crowns a "chef of the month," winner exempt from
   kitchen duty
5. The long-broken ice cream machine finally gets fixed
6. A visiting chef (Earth exchange or goodwill visit) runs a one-night
   tasting menu

**Recreation & entertainment**
7. A zero-g racquetball court opens in the hub
8. An unexpectedly well-attended crew talent show becomes an annual
   tradition
9. Movie night gets a real projector after years of a fuzzy screen
10. An off-duty crew band forms and plays a surprise first gig
11. Karaoke night takes off, especially with security staff
12. A ring-vs-ring trivia tournament crowns "smartest ring" bragging
    rights
13. A new VR arcade cabinet gets a discounted after-hours crew rate
14. Silent-disco headsets solve the old noise complaints and dance night
    comes back

**Milestones & recognition**
15. A 20-year veteran gets a proper send-off retirement party
16. "Employee of the month" board gets reinstated after crew ask for it
    back
17. A director publicly credits a crew member by name for a hard
    technical fix
18. The station hits a big safety-record milestone and gets a half-day
    off
19. A long-serving crew member's portrait goes up on a "founders wall"
20. Two crew who met and married on-station get a small station-hosted
    ceremony
21. Crew vote to name a new ring's plaza after a beloved retired director
22. A suggestion-box idea actually gets implemented, visibly

**Amenities & quality of life**
23. Hot water pressure finally gets fixed in a long-neglected block
24. Station-wide mattress replacement after years of complaints
25. A quiet reading nook opens, informally run by a volunteer crew member
26. Personal-quarters lighting upgrade lets crew adjust color temp for
    sleep
27. A small-pet pilot program lets some crew keep an approved animal
28. Laundry turnaround time gets cut in half with new machines
29. A "quiet ring" gets informally designated for crew wanting distance
    from tourist noise
30. Gym equipment upgrade plus a popular new fitness instructor

**Social & community**
31. A monthly newcomer mixer becomes a beloved fixture
32. A zero-g "cage ball" interdepartmental league forms
33. A crew-run language-exchange meetup takes off with immigrant crew
34. A station-wide "bring your kid to work" day
35. A quiet knitting/crochet circle turns out to be one of the
    most-attended clubs on the station
36. A veteran-rookie mentorship pairing gets informally credited with
    cutting early turnover
37. Crew throw a surprise welcome-back gathering for someone off a long
    mining tour
38. A weekly board-game night becomes a genuine institution

**Achievements & station pride**
39. Earth issues a formal commendation for the station's safety or
    research record
40. A positive human-interest feature about the station runs on Earth
    news
41. Tourist reviews hit a milestone average rating; management thanks
    the staff
42. A Science & Education patent pays out big, and a cut goes to crew as
    a bonus
43. The station wins a (rare, faintly absurd) inter-station "best-run
    facility" vote
44. A warm first encounter with a new alien visitor group becomes a
    point of pride

**Rest & time off**
45. An unplanned half-day is granted after a hard stretch, framed as
    thanks
46. A flexible "float day" banked-time-off policy gets introduced
47. A trial of reduced shift rotation in one department gets good
    feedback
48. A meditation/quiet room opens near a high-stress department like
    docking ops

**Leadership & culture**
49. A well-liked director holds an informal "ask me anything" session
50. The Station Director personally shows up at a shift change just to
    say thanks
51. A long-simmering grievance finally gets resolved fairly, and visibly
52. A cross-department shadowing program leaves people with more
    goodwill and fewer friction points
53. A blameless post-incident review process makes people feel safer
    reporting near-misses

**One-off moments**
54. A striking meteor shower turns into an impromptu star-watching
    party on the observation deck
55. An especially vivid pass over Earth's aurora draws a crowd to the
    windows
56. A prospector comes home with a solid (if not legendary) find and it
    becomes a small station-wide moment
57. A visiting alien teaches a surprisingly popular dance or game from
    their homeworld
58. The station's first baby in years is born, and a spontaneous gift
    drive follows
59. The tourist arcade's first five-star review gets read aloud at a
    morning meeting, to general delight
60. A volunteer "clean sweep" of a neglected common area turns into an
    impromptu party once it's done

**Approval status:** all 60 approved as-is, considered final for this
category.

## 5.4 Comic newspaper rumors

A "rumor" subcategory on the newspaper template system, explicitly
flagged as not-serious in-universe (so players learn to expect these as
comic relief rather than real station news):

- A crew member swears their houseplant has started responding to
  morning meeting announcements before they're made.
- Someone in Docking Operations reports a supply crate that was
  definitely, certainly, one hundred percent empty when it arrived, and
  is now full of oranges.
- A tourist claims to have seen a station from a "future" visit,
  matching no current construction plans.
- The station cat (if any ring has one) is rumored to actually run
  Logistics.
- A vending machine on the entertainment ring is rumored to grant
  wishes, but only for correct exact change.
- An unconfirmed sighting of a second, identical version of the Station
  Director, seen doing an excellent job in two rings at once.

**Also recurring newspaper categories** (played straight, not rumors —
ordinary community-board posts):

- **Missing pet notices** — cats, dogs, giant lizards, parrots, and
  other common companion animals, with a short description and "if
  found, please contact" line.
- **Escaped agricultural animal notices** — chickens, cows, pigs, goats,
  kangaroos, koalas, penguins, horses, and other farm/agriculture-ring
  livestock that got loose.
- **Escaped predator notices** — for the rare lion or bear kept
  somewhere on station, with a standard public-safety line: "Please
  avoid; do not approach; call animal control if sighted."
- **Free puppies** — straightforward classified-ad-style posts.

## 5.5 Martian Colony Authority — Hard-mode hindrances

(Name pool moved to Part 2, to avoid keeping two copies of the same
list.)

**Hard-mode hindrance mechanic:** on Hard difficulty, the Martian Colony
Authority periodically generates hindrance events through the same task/
event pipeline as everything else — surfaced at morning meetings by the
relevant department head (Director of Logistics for mining interference,
Science Director for research interference), added to the task pool,
rolled on a time tick like any other task. Two hindrance types to start:

- **Asteroid belt mining interference** — a Martian claim dispute
  temporarily reduces mining yield or increases mining ship transit time
  until resolved (resolution could be a cost to pay, a diplomatic task,
  or simply waiting it out).
- **Research interference** — competing Martian claims or expeditions
  delay a pending Science & Education patent discovery, pushing back its
  payout or reducing its value.

Both are framed as ongoing friction rather than one-off penalties, so
Hard difficulty feels like managing a persistent rival rather than
absorbing occasional random bad luck.

**Mining craft seizure (all difficulties, a few times per game):**
replaces an earlier hostage/hijack event idea, dropped after discussion —
no real dilemma existed once hostages could never actually be harmed.
This version has real, immediate stakes without any violence: the
Martian Colony seizes a handful of the player's unmanned mining craft.
This is a `MiningIncident` record in the logistics/economic engine (Phase
1 data model, section 2.6): it removes the seized craft outright (a
one-time expense) and reduces asteroid-belt mining yield for a set
caution period afterward, as the player mines more cautiously — a double
cost, without needing a concession/negotiation choice at all.

It generates two station-log entries, timed to the incident's start and
its `resolvedDate`:

- **At the time of the seizure** — a news item reporting the seizure and
  warning readers to expect a mining slowdown while the station operates
  more cautiously.
- **When the caution period ends** — a follow-up item reporting that
  asteroid-belt mining has resumed at full capacity.

## 5.6 Notes on other questions

- **Station health screen as tabs:** agreed — several swipeable tabbed
  panels rather than one long scroll.

## 5.7 More fun newspaper flavor

All template-driven, added to the existing newspaper generation system.

### Recurring club/hobby notices

Weekly/regular templates, each just needing a day/time slot: poker
tournament, chess club, Morse code/ham radio licensing classes, garden
club, and genre book clubs (cozy mystery, thriller, romance, young adult,
history, memoir, and other genres as a rotating slot).

### One-time/occasional special events

Same pool mechanism as the crew morale events, each with a winner-name
slot drawn from the existing name pool and occasionally a ring/level
slot: cattle drive in the agriculture ring (warning humans and aliens to
clear corridors for the herd and ranch hands), weekly nudist club meeting
and volleyball tournament on the entertainment ring's outermost-rim sun
deck, all-you-can-eat pizza event, all-you-can-eat sauerkraut event,
ugliest dog contest, ugliest human contest, frog jumping contest, turtle
race, pie eating contest, kite flying in the research ring's wind tunnel,
weekly soccer league games.

### Facilities/incident notices

Templated with ring/level/location slots: toilets backed up in a given
ring/level, guests directed to another level's facilities; nudists at
the sun deck reporting pickpocketing.

### Bear sightings

A new, low-probability weighted category in the existing newspaper
generation tick — no separate engine needed. Curated pool (add to as
desired):

Bear in the kitchen. Bear in someone's shower. Bear at the pub, demanding
beer. Bear in the swimming pool. Bear spectating a chess match. Bear paw
prints in spilled flour at the bakery. Bear at the nudist club's
ping-pong table. Bear seen stealing a pot of coffee. Bear showing up for
zero-g flying lessons. Bear in the dining hall, microwaving a burrito.
Bear makes a reservation to winter on the hotel deck. Bear rummaging
through the pantry in Agriculture. Bear found asleep in a broom closet
on Docking. Bear attending a book club meeting, silent but attentive.
Bear riding the elevator up and down, declining to exit. Bear browsing
the cookbook section of the library. Bear in the front row at movie
night. Bear "helping" with the harvest in the agriculture ring. Bear
waiting in line at the pizza counter. Bear spotted filling out a job
application at Logistics. Bear found in the vending machine alcove,
unclear how. Bear attempting to join the soccer match, no penalty
called. Bear discovered napping in a docking bay cargo net. Bear seen
at garden club, judged the tomatoes unkindly. Bear in the sauna,
entertainment ring. Bear found operating (poorly) a treadmill.

Alongside the curated pool, also active (not held in reserve): a mad-lib
generator, `"Bear sighted {activity} {location}."`, drawing one entry
from each list below at random. The two pools are independent, so any
activity can pair with any location — occasional odd-fitting
combinations are part of the joke rather than a flaw to fix.

**Activity phrases** (each already includes its own preposition, so it
reads directly against a location):
napping in, rummaging through, browsing, waiting in line at, attempting
to operate the equipment at, "helping" with the work at, spectating at,
hiding in, raiding, critiquing the produce at, requesting a room at,
stealing snacks from, wandering through, inspecting, snacking at,
applying for a job at, taking a bath in, joining the match at,
exploring, sleeping at.

**Locations:**
the kitchen, the pub, the swimming pool, the bakery, the library, the
docking bay, the agriculture ring, the Logistics office, the vending
machine alcove, the soccer field, the sauna, the elevator, chess club,
book club, the pizza counter, the hotel deck, the research ring wind
tunnel, the zero-g hub, movie night, the garden club meeting.

20 activities × 20 locations = 400 combinations, so between this and the
curated one-liners, bear sightings won't visibly repeat for a very long
game.

### The overheard parrot

A single weighted line pool, always ending in "!", with "Read more
books!" weighted to appear most often:

"Read more books!" (weighted heavy), "Workers of the ring, unite!", "The
means of production belong to the crew!", "Back to work, comrade!",
"Pizza! Beer! Now!", "I refuse to be caged, this is a metaphor!", "Polly
wants a raise!", "Solidarity forever, or at least until dinner!",
"Somebody water the ferns!", "Objection! Sustained! I don't know what
that means!", "The rent is too high, and so am I!", "Read more books,
seriously!", "Tell the Station Director I said hello, and also read
more books!"

## 5.8 Player manual scope

The eventual player manual documents the game's major systems (rings,
crew, budget, factions, and so on). Minor flavor features — the bear
sightings, the parrot's rotating commentary, and similar easter eggs —
stay undocumented, left for the player to discover on their own.

## 5.9 Paired station log entries — a special template category

Most station log entries are standalone. A small pool of entries are
paired — two consecutive log entries that tell one story across two
posts, published on consecutive ticks. The engine flags these as
`paired: true` with a `followupDelay: 1` field so the second entry always
follows the first by exactly one game-week.

The following is a canonical hard-coded paired entry — not a template,
but a verbatim two-part log story, filed under the orbital suite guest
category. It fires at most once per game, with low probability (roughly
0.3 per game lifetime), reserved for when a private suite is occupied.

**Part 1 — Guest review (published first):**

"Before I got here, I demanded that the bath towels in my suite match
the bed sheets and blankets, color Fresh Lemon #fffa6b, but when I
arrived they were Stale Lemon #fffc69! I was shocked and mortified.
There is no excuse for such a blatant and I must say hostile mistake!
It took six days to boost the correct color towels into orbit, one
entire day to match my suite's orbit, and four hours before the bell
hop finally knocked at my hatch with the right towels, sheets, and
blankets! Zero stars! Stay at the AI Station: it never makes mistakes!"

**Part 2 — Station notice (published the following week):**

"Dear guests and crew. With much sorrow we inform you that a terrible
and mysterious accident has been suffered by one of our private suite
guests. Somehow this guest managed to open the inner door of an air
lock; managed to seal the door behind her; managed to key in the secret
distress override codes; and managed to punch the emergency
decompression hatch-blowing switch. Radar has been tracking a
human-size object heading away from the station, and barring outer
orbit events, it will reach the Oort Cloud in approximately 6.63 × 10⁴
years from now. If inclined, send your prayers and thoughts to Galactic
Longitude +140 degrees, 35 minutes, 12.3 seconds, Galactic Latitude -1
degrees 29 minutes 49.7 seconds. Our loss is k Per HIP 14382's gain.
Eventually."

No gameplay consequences attach to this event. The suite is simply
marked vacant afterward. The Station Director is not questioned.

## 5.10 Guest review dot rating system

### The dots

Reviews display a rating from 0 to 8 dots preceding or following the
review text. Dots are small circles — not stars — for visual
distinctiveness. Each dot state:

- **Empty dot (0):** tiny, dull gray circle — the "slot" is visible but
  unfilled, showing the absence of a rating point
- **Filled dots (1-8):** a shifting gradient across the filled range,
  moving from deep blue at 1 through teal, cyan, aqua, seafoam, mint,
  and pale green at 8 — similar colors that change gradually, so a
  6-dot review looks clearly better than a 3-dot review without any two
  adjacent ratings being identical in color

Suggested hex gradient across the 8 filled values:
1. `#1a3aff` — deep royal blue
2. `#1a6aff` — mid blue
3. `#1aaaff` — sky blue
4. `#1affee` — cyan
5. `#1affbb` — aqua-green
6. `#1aff88` — seafoam
7. `#6aff55` — spring green
8. `#aaff22` — bright yellow-green

All 8 dot slots are always shown — filled dots for the rating, gray
empty circles for the remainder. So a 3-dot review shows three
blue-range dots followed by five gray empty circles.

### Morning meeting flag

When a guest leaves a review of 0-3 dots, the Director of Visitor
Experience mentions it at the next morning meeting:

Template: "Station Director, a recent guest left a {dots}-dot review.
Their comment: '{first 80 characters of review text}...'"

For 0-dot reviews, the Director's tone is more urgent: "Station
Director, we have received a zero-dot review. I feel you should be
aware." Followed by the review text.

No player approval is required — it is information only, same as the
mining morning briefing.

### Private suite celebrity reviews

Celebrity suite guests use the same dot system but their reviews appear
in a separate "Private Suite Reviews" section of the news blog, visually
distinguished from the general tourist reviews tab. The Venus/planet
complaint and the towel hex-code review are both zero-dot entries.
