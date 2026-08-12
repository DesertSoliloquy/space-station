// Content pools for Phase 7b faction events — space-station-content-design.md
// Part 2 and section 5.5. "Roughly 8 ways to hinder and 20 ways to help" for
// Megacorp is an explicit rough count, not a hard-coded list (per the phase
// doc) — built as a reasonable variety instead.

export const MEGACORP_HELP_EVENTS: string[] = [
  'Megacorp offers a surprise equipment grant to offset recent station expenses.',
  "Megacorp's PR office sends a goodwill payment after a positive press cycle about the station.",
  "A Megacorp subsidiary settles an old invoice dispute in the station's favor.",
  'Megacorp extends a low-interest credit the station can draw on immediately.',
  'Megacorp sponsors a station research initiative with a no-strings-attached grant.',
  'A quark-gluon pod shipment arrives underpriced due to a Megacorp billing error, in the station\'s favor.',
  "Megacorp's charitable foundation makes a public donation to the station.",
  'Megacorp buys advertising space on the station and pays generously for it.',
  'A Megacorp executive vacations at the station and tips absurdly well.',
  'Megacorp settles a supply contract audit with an unexpected refund.',
  "Megacorp offers a one-time bonus for the station's data used in a marketing campaign.",
  'Megacorp forgives a small outstanding balance as a gesture of goodwill.',
  'A Megacorp logistics error results in a duplicate payment the station gets to keep.',
  "Megacorp's founder personally wires a donation after reading about the station.",
];

export const MEGACORP_HINDRANCE_EVENTS: string[] = [
  'Megacorp refuses to sell quark-gluon power pods this cycle, citing supply constraints — a rush order elsewhere costs extra.',
  "Megacorp raises its quark-gluon pod pricing without warning; catching up on stock costs more than budgeted.",
  'A Megacorp billing dispute freezes a pending shipment until the station pays a reconciliation fee.',
  "Megacorp's monopoly terms require an unexpected compliance fee this cycle.",
  'Megacorp cancels a discount program retroactively, and the difference is due now.',
  "Megacorp's legal office sends a licensing fee demand for equipment already in use.",
  'A Megacorp audit finds a paperwork issue, resolved only by paying a penalty.',
  "Megacorp quietly raises rates on a service contract the station can't easily replace.",
];

export const PIRATE_THEFT_SCENARIOS: string[] = [
  'Smugglers have been spotted casing the cargo storage on Docking. Security recommends a response deployment.',
  'Intercepted chatter suggests a pirate crew is targeting an upcoming supply delivery.',
  'A pirate vessel has been loitering just outside sensor range near the docking bay.',
  'Station security flags unusual activity around the inventory manifests — a possible inside tip-off to pirates.',
  'A pirate skiff was seen probing the station perimeter for weak points overnight.',
];

export const PIRATE_BLACK_MARKET_SCENARIOS: string[] = [
  'A smuggler contact offers a shipment of equipment at a steep discount — no questions asked, quality not guaranteed.',
  'Pirates docked briefly at a neutral waypoint are offering surplus goods well under market price.',
  'A black-market broker offers the station a bulk lot of supplies, likely stolen from another station.',
  'An anonymous contact offers discounted parts through unofficial channels.',
  'A pirate crew looking to offload cargo quickly offers the station a below-market deal.',
];

export const BELTER_FRICTION_SCENARIOS: string[] = [
  'Belter dockworkers threaten to slow cargo handling unless the station pays a solidarity contribution.',
  "The Belter/Asteroid Collective's local union raises a grievance over contract terms and threatens a work slowdown.",
  'Belter crews handling a recent shipment are withholding final delivery pending a labor dispute payment.',
  'A Belter union representative demands back pay adjustments the station had not budgeted for.',
  'Belter contractors threaten to deprioritize the station\'s orders over a labor dispute elsewhere in the system.',
];
