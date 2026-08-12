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
  | 'fidgewick';

// space-station-phase7a-addendum-fidgewick.md — a slug into the relevant
// art module (e.g. app/fidgewickArt.ts) identifying an illustration to
// show alongside this entry, for the small set of content that has real
// finished art. Null for the vast majority of entries, which are text-only.
export type StationLogImageId = 'fidgewick-1' | 'fidgewick-2' | 'fidgewick-3';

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
