# Project: Space Station — Phase 6a Equipment Pricing Reference

Drop this file in the project folder alongside the others. It's a
one-stop index for every equipment purchase price Phase 6a needs —
some already existed in `space-station-economics.md` under
topic-based section names that don't obviously match the manifest
item slugs; those are indexed here rather than repeated. The rest were
genuinely missing and are priced here for the first time, calibrated
against the existing sell-formula and ship-price scale in that same
document rather than picked in isolation.

---

## Already priced — see economics.md directly

| Manifest slug(s) | Price | Where |
|---|---|---|
| `food-supplies-package`, `water-ice-supply-package`, `food-water` | $6,800/person/week | Section 10 |
| `medical-equipment`, `medical-supplies-set` | $280,000/set (covers 50 people/week) | Section 11 |
| `ai-logistics-contract` | $4.2M/week (or $15M/4wk, $42M/12wk) | Section 13 |
| `it-server-hardware`, `it-server-set` | $3.8M/set | Section 13 |
| `orbital-suite` | $420M | Section 19 |

Note found along the way, worth a small fix later: section 10 says
food set art has "4 variants," but the finalized `food-water` set has
3. Not urgent, just flagging it so it doesn't cause confusion if
someone reads that line later.

---

## Newly priced — genuinely missing, added here

| Manifest slug | Price | How it was calibrated |
|---|---|---|
| `fuel-canister` | $1,200,000 | Judgment call, mid-tier consumable equipment |
| `propellant-tank-water` | $900,000 | Cheaper propellant option, per the design doc's own framing |
| `propellant-tank-lead208` | $2,800,000 | ~3x the water tank, matching the doc's "expensive vs. cheap" framing |
| `battery-pack` | $3,800,000 | Back-calculated from the sell screen's "batteries no longer holding charge" ($180K-$600K at low condition factor) |
| `alien-energy-pod` | $22,000,000 | Back-calculated from "depleted alien power pods" sell range ($2M-$8M) |
| `security-access-panel` | $900,000 | Back-calculated from "outdated security equipment" sell range ($200K-$900K) |
| `security-scanner` | $1,100,000 | Same anchor, priced slightly above access-panel |
| `security-turret` | $2,800,000 | Same anchor, priced higher as the clearly premium security item |
| `farming-equipment` | $2,000,000 | Back-calculated from "worn farming equipment set" sell range ($400K-$1.2M) |
| `regolith-shielding-shipment` | $2,400,000 | Judgment call, similar tier to mid-range equipment |
| `repair-parts-package` | $3,200,000 | Loosely anchored to "surplus repair parts containers" sell range, discounted down since that listing represents bulk/multiple containers, not one package |
| `construction-materials-package` | $7,000,000 | Loosely anchored to "old construction materials" sell range, same bulk-vs-single-package caveat as above |
| `small-craft-bay` | $38,000,000 | Matched to the existing "Construction/repair" small craft price in section 4, as comparable station infrastructure |

The "back-calculated" ones are the more confident numbers — they're
derived from figures already in the document, not invented from
scratch. The "judgment call" ones are reasonable first-draft numbers
at the right scale, worth revisiting once you can actually feel the
economy running in Phase 6a testing.
