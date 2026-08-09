# Prospector Discoveries — Design Notes

Grubstake a prospector, send them to the outer edge of the solar system, and see what
comes back. Most trips find nothing. A few trips become news. One trip, maybe, becomes
legend.

---

## 1. Grubstake tiers and odds

Three tiers, priced to taste — the odds shown are a starting point, tune freely.

| Tier | Cost (suggestion) | Nothing | Common | Uncommon | Rare | Legendary |
|---|---|---|---|---|---|---|
| **Basic Grubstake** | cheap | 55% | 35% | 8% | 1.8% | 0.2% |
| **Standard Grubstake** | mid | 40% | 38% | 16% | 5% | 1% |
| **Premium Grubstake** | expensive | 25% | 35% | 25% | 12% | 3% |

Notes:
- Money buys a better *shot* at something good, not a guarantee — "nothing" should
  never hit 0% even at Premium, or grubstaking stops feeling like gambling.
- Legendary odds should stay low enough that most playthroughs see zero or one over
  a full game. If it happens every game, it's not legendary anymore.
- Consider a small pity mechanic — after N consecutive "nothing" results, nudge the
  next roll up one tier — so a run of bad luck doesn't feel punishing on top of
  costing money each time.

---

## 2. Common discoveries (most grubstakes end here)

| Name | What it is |
|---|---|
| Just Ice | Ordinary ice deposit — modest one-time bonus to water/ice yield |
| Vein of Hope | Small iron or copper vein — one-time bonus ore delivery |
| Space Junk Jackpot | Salvageable debris, tagged "unidentified manufacturer" — small flat sale |
| Ping from the Past | An old, dead survey beacon — minor reputation/newspaper mention, no material value |
| Nothing But Stars | Empty-handed — the most common outcome by far |

## 3. Uncommon discoveries

| Name | What it is |
|---|---|
| Mother Lode Minor | A rich mineral pocket — well above average ore yield for that trip |
| Grandpa's Rig | An abandoned pre-Belter mining rig — scrap value, or usable as cheap secondhand equipment |
| Silent Watcher | A derelict, decades-old unmanned Earth probe — minor science/patent bump |
| Comet Compost | A comet fragment unusually rich in organics — modest agriculture/life-support bonus |
| Finders Keepers? | Another station's lost mining drone — branching choice: return it for goodwill, or strip it for parts |

## 4. Rare discoveries

| Name | Description |
|---|---|
| **Rival's Ruin** | A wrecked rival-station mining craft, cargo mostly intact. Decent one-time payday; minor relationship friction if the rival is identifiable. |
| **Sputnik's Cousin** | An intact pre-collapse Earth satellite, tumbling quietly for a century. Notable one-time science/patent windfall. |
| **Vein of Kings** | A pocket of unusually pure, rare minerals. Selling it triggers a temporary local market price spike. |
| **The Long Silence** | Human remains and personal effects from a decades-lost expedition. No material reward — a pure narrative moment, with a choice of how (or whether) to memorialize them. |
| **Bottled Voices** | A data core from another station's failed vessel, carrying survivor logs. Branching choice: publish the story respectfully (reputation) or sell it for profit (cash) — not both. |

## 5. Legendary discoveries (rare enough to be memorable)

| Name | Description |
|---|---|
| **The Foundling** | *The alien energy pod.* Organic-looking, bent and twisted, black and clear plastic casing, a blinding gold starburst at its core. Grants 4x the power of a normal alien quark-gluon pod. The trillionaire offers to buy it at an absurd price. Keep the power, or take the money — never both. |
| **Riddle in the Rock** | An intact alien artifact of unknown function. Triggers a research storyline spanning several morning meetings before its purpose (if any) is revealed. |
| **Genesis Stone** | A geological formation suggesting ancient extraterrestrial life predates humanity. Huge one-time science/patent payout, a wave of newspaper coverage, and — depending on Earth's political mood that game — either a funding boost or an anti-science backlash. |
| **Ghost in the Machine** | A non-hostile rogue AI core, found drifting, offering to join station IT/AI operations. A genuine new recruit with whatever labor/trust complications feel right. |
| **The Stowaway** | *(see Section 6 below)* — an alien pet, alive, found aboard a derelict or drifting free. |

---

## 6. Alien pets

A prospector occasionally comes home with more than cargo. Roughly dog-level
intelligence, several distinct species, each with its own quirks. They roam the
station, interact oddly with crew and tourists, and generate ongoing research income
as papers are published about them — for as long as they're alive and undissected.
**No vivisection, ever** — X-ray, imaging, and behavioral study only. That's a hard
rule, not a balance lever.

Customs, immigration, agriculture, and hazardous-species checks are waived entirely
for these — they're a discovery, not a bureaucratic simulation.

### Suggested species (working names — reshuffle freely)

| Species | Look & vibe | Signature quirk |
|---|---|---|
| **Murrik** | Small, six-limbed, fur that shifts color with mood | Goes fully invisible when startled; crew occasionally report "something brushed past me" in the newspaper |
| **Threnn** | Bird-analog, four wings, no visible eyes | Mimics station announcements back at odd hours, occasionally in the department head's own voice |
| **Cavey** | Low, many-legged, burrows into ventilation shafts | Nearly impossible to find when it doesn't want to be found; "sightings" become a recurring newspaper gag |
| **Ozzle** | Tall, thin, bioluminescent patches | Reacts to human music by dimming/brightening in rhythm; popular with tourists |

### Mechanical notes
- Research income accrues slowly over time while the pet is alive on-station — a
  standing small income line, not a one-time payout, tied to "papers published on
  [species]."
- Consider a light interaction layer in the newspaper feed — a pet's quirk generates
  its own flavor-text pool, similar to the parrot-overheard or bear-sighting gags.
- Losing the pet (escape, death of natural causes, whatever) should end the research
  income — gives it a small stake without ever threatening the player with a choice
  to harm it.

### Midjourney generation notes (lessons already learned apply here)
- Push hard for genuinely non-mammalian, non-"cute alien mascot" anatomy — same
  instinct that made the alien energy pod work (biological *and* clearly not of
  Earth) applies here.
- Same black-background, no-drop-shadow, orthographic-side-view approach used for
  equipment art should translate directly.
- Watch for Midjourney's pink/magenta bias if any species has red/warm coloring in
  the prompt — same issue as the medical crosses.
- Watch for it defaulting to "cute plush toy" or "Pixar mascot" style if the prompt
  leans too hard on "pet" — may need to counter-balance with "alien," "unfamiliar
  anatomy," "not mammalian" explicitly in the prompt.
