import type { GameDate } from './common';

// space-station-phase7a-newspaper.md — category distinguishes crew morale,
// newspaper rumor, community board post, club/hobby notice, one-time
// special event, facility/incident notice, bear sighting, parrot line,
// paired story, and guest review, so the Station News screen can filter
// or style entries per source.
export type StationLogCategory =
  | 'crew-morale'
  | 'newspaper-rumor'
  | 'community-board'
  | 'club-notice'
  | 'special-event'
  | 'facility-incident'
  | 'bear-sighting'
  | 'parrot'
  | 'paired-story'
  | 'guest-review-suite'
  | 'guest-review-tourist'
  | 'mining'
  | 'suite-vacancy'
  | 'suite-re-rental'
  | 'faction-event'
  | 'fidgewick'
  // space-station-phase8-prospecting-aliens.md — the grubstake tier-roll
  // flavor result (mineral/equipment find, narrative moment, etc.), and the
  // "new alien species found" moment specifically, kept as its own category
  // so it reads distinctly from an ordinary prospecting trip.
  | 'prospecting'
  | 'alien-discovery'
  // space-station-phase9-addendum-safety-net.md — the Commerce officer's
  // early debt-spiral warning (treasury below ~8 weeks of fixed costs),
  // informational only, not a task requiring approve/reject.
  | 'financial-warning'
  // space-station-content-design.md Part 3 — the Director of Engineering's
  // early warning once the station is leaning on the backup generator and
  // fuel reserves are running low, same informational-only pattern as
  // financial-warning.
  | 'energy-warning'
  // space-station-content-design.md Part 4.0 — a vacationing crew leader's
  // transport departing/returning.
  | 'vacation'
  // space-station-fix-expand-sell-screen.md — a station-inventory item
  // sold after morning-meeting approval.
  | 'equipment-sale'
  // space-station-fix-security-piracy.md — owned security equipment
  // repelled a pirate theft attempt before it reached the player,
  // informational only, same pattern as financial-warning/energy-warning.
  | 'pirates-repelled'
  // space-station-fix-resource-consumption-farming.md — early warning
  // (reserves running low) or the actual shortage report (reserves hit
  // zero, tourists/crew lost), same informational-only pattern as
  // financial-warning/energy-warning.
  | 'food-warning';

// space-station-phase7a-addendum-fidgewick.md — a slug into the relevant
// art module (e.g. app/fidgewickArt.ts) identifying an illustration to
// show alongside this entry, for the small set of content that has real
// finished art. Null for the vast majority of entries, which are text-only.
// space-station-phase8-prospecting-aliens.md adds the 10 alien-species ids
// (app/alienArt.ts), keyed by the same '01'-'10' ids as engine/alienSpecies.ts.
export type StationLogImageId =
  | 'fidgewick-1'
  | 'fidgewick-2'
  | 'fidgewick-3'
  | 'alien-01'
  | 'alien-02'
  | 'alien-03'
  | 'alien-04'
  | 'alien-05'
  | 'alien-06'
  | 'alien-07'
  | 'alien-08'
  | 'alien-09'
  | 'alien-10';

export interface StationLogEntry {
  id: string;
  date: GameDate;
  category: StationLogCategory;
  headline: string;
  body: string;
  relatedEntityId: string | null; // optionally a ring/location/ship reference
  imageId: StationLogImageId | null;
}

// space-station-content-design.md 5.9 — a small pool of entries publish a
// second, follow-up entry exactly one game-week after the first. Queued
// here rather than baked into StationLogEntry so the tick engine can
// simply check "is anything due to publish this week" without scanning
// the whole log.
export interface PendingLogFollowup {
  id: string;
  publishDate: GameDate;
  category: StationLogCategory;
  headline: string;
  body: string;
  relatedEntityId: string | null;
}
