// Station news / log content-generation engine — space-station-phase7a-newspaper.md.
// Pure content generation and display data; nothing here ever requires a
// player decision (that's Phase 7b's territory). Per-category roll
// probabilities below are pacing choices, not specified anywhere in the
// design docs (which only say "low probability" for bear sightings and
// "~0.3 per game lifetime" for the paired towel story) — picked so a
// player advancing the debug "1 week" button a few dozen times sees a
// genuine mix of content, and easy to retune later.
import type {
  SaveGame,
  StationLogEntry,
  StationLogImageId,
  PendingLogFollowup,
  StationLogCategory,
  TouristReview,
  OrbitalSuite,
  Ring,
  RingType,
  SuiteNumber,
} from '../types';
import { generateId } from './id';
import { addWeeks } from './gameDate';
import {
  CREW_MORALE_EVENTS,
  NEWSPAPER_RUMORS,
  MISSING_PET_ANIMALS,
  ESCAPED_AG_ANIMALS,
  ESCAPED_PREDATORS,
  CLUB_NOTICES,
  rollClubDayTime,
  SPECIAL_EVENTS,
  buildToiletBackupNotice,
  SUN_DECK_PICKPOCKET_NOTICE,
  BEAR_SIGHTINGS_CURATED,
  rollBearMadLib,
  PARROT_LINES,
  TOWEL_REVIEW_PART_1,
  TOWEL_REVIEW_PART_2,
  CELEBRITY_SUITE_REVIEWS,
  CELEBRITY_TITLE_POOL,
  CELEBRITY_FIRST_NAMES,
  CELEBRITY_LAST_NAMES,
  CELEBRITY_PROFESSIONS_BY_SUITE,
  GENERAL_TOURIST_REVIEW_FRAGMENTS,
  BEAR_LOCATIONS,
  FIDGEWICK_POCKET_PICKING_ITEMS,
  FIDGEWICK_TOXIC_DISCOVERY_TEXT,
  buildFidgewickShowerIncidentText,
} from './stationNewsContent';

function pick<T>(pool: T[]): T {
  return pool[Math.floor(Math.random() * pool.length)];
}

function shuffledIndices(length: number): number[] {
  const indices = Array.from({ length }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices;
}

/** Shuffle-bag draw: hands out every pool item exactly once, in a random
 * order, before any repeat — refilling and reshuffling once the queue is
 * exhausted. space-station-fix-duplicate-reviews.md: plain independent
 * random selection (pick(), above) technically allows immediate repeats,
 * which defeats a review pool's whole purpose of showing varied content.
 * `queue` is persisted (Station.celebrityReviewShuffleQueue /
 * touristReviewShuffleQueue) so the draw order survives across ticks. */
function drawFromShuffleBag<T>(pool: T[], queue: number[]): { item: T; nextQueue: number[] } {
  const bag = queue.length > 0 ? queue : shuffledIndices(pool.length);
  const [index, ...rest] = bag;
  return { item: pool[index], nextQueue: rest };
}

function rollChance(probability: number): boolean {
  return Math.random() < probability;
}

function makeLogEntry(
  date: string,
  category: StationLogCategory,
  headline: string,
  body: string,
  relatedEntityId: string | null = null,
  imageId: StationLogEntry['imageId'] = null
): StationLogEntry {
  return { id: generateId(), date, category, headline, body, relatedEntityId, imageId };
}

// space-station-content-design.md 5.10 — the 8-value filled gradient,
// deep blue through pale green, plus the empty-slot gray.
export const DOT_GRADIENT_COLORS: string[] = [
  '#1a3aff', '#1a6aff', '#1aaaff', '#1affee', '#1affbb', '#1aff88', '#6aff55', '#aaff22',
];
export const EMPTY_DOT_COLOR = '#3a4256';

function activeRingOfType(rings: Ring[], type: RingType): Ring | null {
  return rings.find((r) => r.type === type && r.status === 'active') ?? null;
}

function generateCelebrityGuestLine(suiteNumber: SuiteNumber): string {
  const title = pick(CELEBRITY_TITLE_POOL);
  const first = pick(CELEBRITY_FIRST_NAMES);
  const last = pick(CELEBRITY_LAST_NAMES);
  const profession = pick(CELEBRITY_PROFESSIONS_BY_SUITE[suiteNumber]);
  return `${title} ${first} ${last} (${profession})`;
}

// Pacing constants — see module comment.
const CREW_MORALE_CHANCE = 0.12;
const NEWSPAPER_RUMOR_CHANCE = 0.1;
const COMMUNITY_BOARD_CHANCE = 0.15;
const CLUB_NOTICE_CHANCE = 0.1;
const SPECIAL_EVENT_CHANCE = 0.08;
const FACILITY_INCIDENT_CHANCE = 0.08;
const BEAR_CURATED_CHANCE = 0.03;
const BEAR_MADLIB_CHANCE = 0.03;
const PARROT_CHANCE = 0.06;
// Guest stays are weighted short (40% exactly 1 week — see
// rollGuestStayWeeks), so this needs to be high enough that a typical
// stay still has a good chance of producing at least one review.
const SUITE_REVIEW_CHANCE_PER_OCCUPIED_SUITE = 0.4;
const GENERAL_TOURIST_REVIEW_CHANCE = 0.08;
// ~0.3/game lifetime, spread across the ticks a suite happens to be
// occupied — see module comment.
const TOWEL_STORY_CHANCE_PER_ELIGIBLE_TICK = 0.0001;

// space-station-phase7a-addendum-fidgewick.md — "low-to-moderate
// probability per tick, similar cadence to [bear sightings and the
// parrot]" (those roll at 0.03/0.03/0.06). The toxic-discovery beat is a
// single narrative moment (station.fidgewickToxicDiscoveryFired), so it
// uses the same very-low per-tick chance as the towel story rather than
// a moderate one. The shower incident is gated on an unoccupied owned
// suite existing, so its chance can afford to sit closer to the other
// recurring templates.
const FIDGEWICK_POCKET_PICKING_CHANCE = 0.04;
const FIDGEWICK_TOXIC_DISCOVERY_CHANCE_PER_ELIGIBLE_TICK = 0.0001;
const FIDGEWICK_SHOWER_INCIDENT_CHANCE = 0.03;

function pickFidgewickSightingImage(): StationLogImageId {
  return Math.random() < 0.5 ? 'fidgewick-1' : 'fidgewick-3';
}

export interface StationNewsTickResult {
  logEntries: StationLogEntry[];
  newPendingFollowups: PendingLogFollowup[];
  publishedFollowupIds: string[];
  touristReviews: TouristReview[];
  towelStoryFired: boolean;
  vacatedSuiteId: string | null;
  fidgewickToxicDiscoveryFired: boolean;
  celebrityReviewShuffleQueue: number[];
  touristReviewShuffleQueue: number[];
}

export function generateStationNewsForTick(save: SaveGame, nextDate: string): StationNewsTickResult {
  const logEntries: StationLogEntry[] = [];
  const newPendingFollowups: PendingLogFollowup[] = [];
  const touristReviews: TouristReview[] = [];
  let celebrityReviewShuffleQueue = save.station.celebrityReviewShuffleQueue;
  let touristReviewShuffleQueue = save.station.touristReviewShuffleQueue;
  let towelStoryFired = false;
  let vacatedSuiteId: string | null = null;
  let fidgewickToxicDiscoveryFired = false;

  // --- Crew morale events (5.3) ---
  if (rollChance(CREW_MORALE_CHANCE)) {
    logEntries.push(makeLogEntry(nextDate, 'crew-morale', 'Crew morale', pick(CREW_MORALE_EVENTS)));
  }

  // --- Comic newspaper rumors (5.4) ---
  if (rollChance(NEWSPAPER_RUMOR_CHANCE)) {
    logEntries.push(makeLogEntry(nextDate, 'newspaper-rumor', 'Rumor mill', pick(NEWSPAPER_RUMORS)));
  }

  // --- Community board posts (5.4) ---
  if (rollChance(COMMUNITY_BOARD_CHANCE)) {
    const subtype = Math.floor(Math.random() * 4);
    if (subtype === 0) {
      const animal = pick(MISSING_PET_ANIMALS);
      logEntries.push(
        makeLogEntry(
          nextDate,
          'community-board',
          'Missing pet',
          `Missing: one ${animal}, answers to a name only its owner remembers. If found, please contact the owner via station comms.`
        )
      );
    } else if (subtype === 1) {
      const animal = pick(ESCAPED_AG_ANIMALS);
      logEntries.push(
        makeLogEntry(
          nextDate,
          'community-board',
          'Escaped livestock',
          `One ${animal} has escaped its pen in the agriculture ring. Please do not approach or feed; contact Agriculture staff if sighted.`
        )
      );
    } else if (subtype === 2) {
      const animal = pick(ESCAPED_PREDATORS);
      logEntries.push(
        makeLogEntry(
          nextDate,
          'community-board',
          'Escaped animal — public safety notice',
          `A ${animal} kept elsewhere on station has escaped its enclosure. Please avoid; do not approach; call animal control if sighted.`
        )
      );
    } else {
      logEntries.push(
        makeLogEntry(nextDate, 'community-board', 'Free puppies', 'Free puppies, several available, first come first served. Inquire via station comms.')
      );
    }
  }

  // --- Club/hobby notices (5.7) ---
  if (rollChance(CLUB_NOTICE_CHANCE)) {
    const club = pick(CLUB_NOTICES);
    logEntries.push(makeLogEntry(nextDate, 'club-notice', club, `${club} meets ${rollClubDayTime()}. All welcome.`));
  }

  // --- One-time/occasional special events (5.7) ---
  if (rollChance(SPECIAL_EVENT_CHANCE)) {
    const eligible = SPECIAL_EVENTS.filter(
      (e) => e.requiredRingType === null || activeRingOfType(save.rings, e.requiredRingType) !== null
    );
    if (eligible.length > 0) {
      const event = pick(eligible);
      const text = event.needsWinner ? event.template.replace('{winner}', generateWinnerName()) : event.template;
      logEntries.push(makeLogEntry(nextDate, 'special-event', 'Station events', text));
    }
  }

  // --- Facilities/incident notices (5.7) ---
  if (rollChance(FACILITY_INCIDENT_CHANCE)) {
    const entertainmentRing = activeRingOfType(save.rings, 'entertainment');
    const activeRings = save.rings.filter((r) => r.status === 'active');
    const rollSunDeck = entertainmentRing && Math.random() < 0.5;
    if (rollSunDeck) {
      logEntries.push(
        makeLogEntry(nextDate, 'facility-incident', 'Facilities notice', SUN_DECK_PICKPOCKET_NOTICE, entertainmentRing!.id)
      );
    } else if (activeRings.length > 0) {
      const ring = pick(activeRings);
      const level = 1 + Math.floor(Math.random() * Math.max(1, ring.levels.length));
      logEntries.push(
        makeLogEntry(nextDate, 'facility-incident', 'Facilities notice', buildToiletBackupNotice(ring.name, level), ring.id)
      );
    }
  }

  // --- Bear sightings — curated pool and mad-lib generator, independent (5.7) ---
  if (rollChance(BEAR_CURATED_CHANCE)) {
    logEntries.push(makeLogEntry(nextDate, 'bear-sighting', 'Bear sighting', pick(BEAR_SIGHTINGS_CURATED)));
  }
  if (rollChance(BEAR_MADLIB_CHANCE)) {
    logEntries.push(makeLogEntry(nextDate, 'bear-sighting', 'Bear sighting', rollBearMadLib()));
  }

  // --- The overheard parrot (5.7) ---
  if (rollChance(PARROT_CHANCE)) {
    const line = rollWeightedParrotLine();
    logEntries.push(makeLogEntry(nextDate, 'parrot', 'Overheard on the entertainment ring', `A parrot was overheard saying: "${line}"`));
  }

  // --- Fidgewick: pocket-picking (space-station-phase7a-addendum-fidgewick.md) ---
  // Established station resident from turn one, not a Phase 8 discovery —
  // caught making off with a named crew member's item near a named location.
  if (save.crewLeaders.length > 0 && rollChance(FIDGEWICK_POCKET_PICKING_CHANCE)) {
    const crewMember = pick(save.crewLeaders);
    const item = pick(FIDGEWICK_POCKET_PICKING_ITEMS);
    const location = pick(BEAR_LOCATIONS);
    logEntries.push(
      makeLogEntry(
        nextDate,
        'fidgewick',
        'Fidgewick strikes again',
        `Fidgewick was spotted making off with ${item} belonging to ${crewMember.name}, last seen near ${location}.`,
        null,
        pickFidgewickSightingImage()
      )
    );
  }

  // --- Fidgewick: "discovered toxic to humans" (addendum) — fires at most once per game ---
  if (
    !save.station.fidgewickToxicDiscoveryFired &&
    rollChance(FIDGEWICK_TOXIC_DISCOVERY_CHANCE_PER_ELIGIBLE_TICK)
  ) {
    logEntries.push(
      makeLogEntry(nextDate, 'fidgewick', 'Medical notice: Fidgewick', FIDGEWICK_TOXIC_DISCOVERY_TEXT, null, 'fidgewick-1')
    );
    fidgewickToxicDiscoveryFired = true;
  }

  // --- Fidgewick: guest-suite shower incident (addendum) — plausible when a
  // suite is sitting vacant, per the suite re-rental addendum's vacancy state ---
  const vacantSuites = save.orbitalSuites.filter((s) => !s.occupied);
  if (vacantSuites.length > 0 && rollChance(FIDGEWICK_SHOWER_INCIDENT_CHANCE)) {
    const suite = pick(vacantSuites);
    logEntries.push(
      makeLogEntry(
        nextDate,
        'fidgewick',
        'Housekeeping notice',
        buildFidgewickShowerIncidentText(suite.suiteNumber),
        suite.id,
        'fidgewick-2'
      )
    );
  }

  // --- Guest reviews: occupied orbital suites (5.10) ---
  const occupiedSuites = save.orbitalSuites.filter((s) => s.occupied);
  for (const suite of occupiedSuites) {
    if (!rollChance(SUITE_REVIEW_CHANCE_PER_OCCUPIED_SUITE)) continue;
    const draw = drawFromShuffleBag(CELEBRITY_SUITE_REVIEWS, celebrityReviewShuffleQueue);
    const review = draw.item;
    celebrityReviewShuffleQueue = draw.nextQueue;
    const guestLine = generateCelebrityGuestLine(suite.suiteNumber);
    touristReviews.push({
      id: generateId(),
      date: nextDate,
      sentiment: dotsToSentiment(review.dots),
      authorType: 'celebrity-suite-guest',
      text: `${guestLine}, Orbital Suite ${suite.suiteNumber}: "${review.text}"`,
      ringReferenced: null,
      dots: review.dots,
    });
  }

  // --- General tourist reviews if the tourist-arcade ring is built (5.10) ---
  const touristRing = activeRingOfType(save.rings, 'tourist-arcade');
  if (touristRing && rollChance(GENERAL_TOURIST_REVIEW_CHANCE)) {
    const draw = drawFromShuffleBag(GENERAL_TOURIST_REVIEW_FRAGMENTS, touristReviewShuffleQueue);
    const fragment = draw.item;
    touristReviewShuffleQueue = draw.nextQueue;
    touristReviews.push({
      id: generateId(),
      date: nextDate,
      sentiment: dotsToSentiment(fragment.dots),
      authorType: 'human-tourist',
      text: fragment.text,
      ringReferenced: touristRing.id,
      dots: fragment.dots,
    });
  }

  // --- Paired towel/Venus story (5.9) — fires at most once per game ---
  if (!save.station.towelReviewStoryFired && occupiedSuites.length > 0 && rollChance(TOWEL_STORY_CHANCE_PER_ELIGIBLE_TICK)) {
    const suite = pick(occupiedSuites);
    touristReviews.push({
      id: generateId(),
      date: nextDate,
      sentiment: 'complaint',
      authorType: 'celebrity-suite-guest',
      text: TOWEL_REVIEW_PART_1,
      ringReferenced: null,
      dots: 0,
    });
    newPendingFollowups.push({
      id: generateId(),
      publishDate: addWeeks(nextDate, 1),
      category: 'paired-story',
      headline: 'Station notice',
      body: TOWEL_REVIEW_PART_2,
      relatedEntityId: suite.id,
    });
    towelStoryFired = true;
    vacatedSuiteId = suite.id;
  }

  // --- Publish any followups scheduled for exactly this date (5.9) ---
  const publishedFollowupIds: string[] = [];
  for (const followup of save.pendingLogFollowups) {
    if (followup.publishDate !== nextDate) continue;
    logEntries.push(makeLogEntry(nextDate, followup.category, followup.headline, followup.body, followup.relatedEntityId));
    publishedFollowupIds.push(followup.id);
  }

  return {
    logEntries,
    newPendingFollowups,
    publishedFollowupIds,
    touristReviews,
    towelStoryFired,
    vacatedSuiteId,
    fidgewickToxicDiscoveryFired,
    celebrityReviewShuffleQueue,
    touristReviewShuffleQueue,
  };
}

function generateWinnerName(): string {
  const first = pick(CELEBRITY_FIRST_NAMES);
  const last = pick(CELEBRITY_LAST_NAMES);
  return `${first} ${last}`;
}

function rollWeightedParrotLine(): string {
  const totalWeight = PARROT_LINES.reduce((sum, l) => sum + l.weight, 0);
  let roll = Math.random() * totalWeight;
  for (const line of PARROT_LINES) {
    roll -= line.weight;
    if (roll <= 0) return line.text;
  }
  return PARROT_LINES[PARROT_LINES.length - 1].text;
}

function dotsToSentiment(dots: number): TouristReview['sentiment'] {
  if (dots >= 6) return 'positive';
  if (dots >= 3) return 'neutral';
  return 'complaint';
}

/** Applies a generated tick's suite-review side effects to the suite list
 * — currently just vacating the suite involved in the towel story, per
 * "No gameplay consequences attach to this event. The suite is simply
 * marked vacant afterward." */
export function applyTowelStoryVacancy(suites: OrbitalSuite[], vacatedSuiteId: string | null): OrbitalSuite[] {
  if (!vacatedSuiteId) return suites;
  return suites.map((s) => (s.id === vacatedSuiteId ? { ...s, occupied: false, weeksRemaining: null } : s));
}
