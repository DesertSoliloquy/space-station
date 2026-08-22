// Phase 7a checkpoint: station log / newspaper content generation,
// guest review dot system, morning-meeting routing for low-dot reviews,
// and the paired towel/Venus story. Runs against node:sqlite via
// nodeSqliteDriver.ts.
import { unlinkSync, existsSync } from 'node:fs';
import { openNodeSqliteDb } from '../data/sqlite/nodeSqliteDriver';
import { createNewGame } from '../engine/newGame';
import { runWeeklyTick } from '../engine/tick';
import {
  TOWEL_REVIEW_PART_1,
  TOWEL_REVIEW_PART_2,
  FIDGEWICK_POCKET_PICKING_ITEMS,
  FIDGEWICK_TOXIC_DISCOVERY_TEXT,
  BEAR_LOCATIONS,
  buildFidgewickShowerIncidentText,
  CELEBRITY_SUITE_REVIEWS,
  GENERAL_TOURIST_REVIEW_FRAGMENTS,
} from '../engine/stationNewsContent';
import { persistSaveGame, loadSaveGame } from '../data/saveGame';
import type { SaveGame, StationLogCategory } from '../types';

const DB_PATH = './scripts/.verify-phase7a.sqlite';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    console.error(`FAIL: ${message}`);
    process.exitCode = 1;
    throw new Error(message);
  }
  console.log(`OK:   ${message}`);
}

async function main() {
  if (existsSync(DB_PATH)) unlinkSync(DB_PATH);

  console.log('--- Creating new game (easy difficulty, for max starting suite occupancy) ---');
  let save: SaveGame = createNewGame({
    stationName: 'Ithaca Station',
    stationDirectorName: 'Rivera',
    factionAffiliation: 'lunan',
    difficulty: 'easy',
    gameStartDate: '2101-01-01',
  });
  assert(save.station.towelReviewStoryFired === false, 'towel story has not fired at game start');
  assert(save.orbitalSuites.filter((s) => s.occupied).length === 2, 'easy difficulty starts with 2 occupied suites');

  console.log('\n--- Running 100 ticks and checking for content variety ---');
  // 100, not 60: bear sightings alone are ~5.9%/tick (curated + mad-lib
  // combined), so at 60 ticks "never appeared" was a genuine ~3% flake
  // rather than a real bug. 100 ticks keeps that under ~0.2%.
  const seenCategories = new Set<StationLogCategory>();
  for (let i = 0; i < 100; i++) {
    save = runWeeklyTick(save);
    for (const entry of save.stationLog) seenCategories.add(entry.category);
  }
  console.log(`Categories seen after 100 ticks: ${[...seenCategories].sort().join(', ')}`);
  const expectedCoreCategories: StationLogCategory[] = ['crew-morale', 'newspaper-rumor', 'community-board', 'bear-sighting'];
  for (const category of expectedCoreCategories) {
    assert(seenCategories.has(category), `at least one "${category}" entry appeared over 60 ticks`);
  }
  assert(seenCategories.size >= 5, 'a genuine mix of categories appeared (5 or more distinct categories), not just one or two');
  assert(save.stationLog.length > 0, 'the station log has real entries');

  console.log('\n--- Guest reviews: deterministic check (starting suites vacate quickly and never rebook, ---');
  console.log('--- so natural emergence over a fixed tick count is inherently flaky — force it instead) ---');
  let reviewTestSave: SaveGame = createNewGame({
    stationName: 'Review Test Station',
    stationDirectorName: 'Rivera',
    factionAffiliation: 'lunan',
    difficulty: 'easy',
    gameStartDate: '2101-01-01',
  });
  reviewTestSave = {
    ...reviewTestSave,
    orbitalSuites: reviewTestSave.orbitalSuites.map((s) => ({ ...s, occupied: true, weeksRemaining: 5 })),
  };
  const randomForReview = Math.random;
  Math.random = () => 0.2; // < the 0.4 per-occupied-suite review chance, so every occupied suite's roll succeeds
  try {
    reviewTestSave = runWeeklyTick(reviewTestSave);
  } finally {
    Math.random = randomForReview;
  }
  const forcedSuiteReviews = reviewTestSave.touristReviews.filter((r) => r.authorType === 'celebrity-suite-guest');
  assert(forcedSuiteReviews.length > 0, 'an occupied suite generates a guest review when the roll succeeds');
  assert(
    forcedSuiteReviews.every((r) => r.dots >= 0 && r.dots <= 8 && Number.isInteger(r.dots)),
    'every suite review has an integer dot rating between 0 and 8'
  );
  assert(
    save.touristReviews.every((r) => r.dots >= 0 && r.dots <= 8 && Number.isInteger(r.dots)),
    'every review generated across the earlier 60-tick natural run also has a valid dot rating'
  );

  console.log('\n--- Guest reviews: shuffle-bag never repeats until the pool is exhausted ---');
  console.log('--- (space-station-fix-duplicate-reviews.md — plain independent random selection allowed immediate repeats) ---');
  let shuffleTestSave: SaveGame = createNewGame({
    stationName: 'Shuffle Test Station',
    stationDirectorName: 'Okafor',
    factionAffiliation: 'megacorp',
    difficulty: 'easy',
    gameStartDate: '2102-01-01',
  });
  // One suite kept perpetually occupied (celebrity reviews), plus a
  // synthetic active tourist-arcade ring cloned from an existing ring so
  // every required Ring field stays valid (general tourist reviews) — real
  // construction/re-rental would work too but is unnecessary churn for
  // this check.
  shuffleTestSave = {
    ...shuffleTestSave,
    orbitalSuites: shuffleTestSave.orbitalSuites.map((s, i) =>
      i === 0 ? { ...s, occupied: true, weeksRemaining: 999 } : { ...s, occupied: false }
    ),
    rings: [...shuffleTestSave.rings, { ...shuffleTestSave.rings[0], id: 'shuffle-test-tourist-ring', type: 'tourist-arcade', status: 'active' }],
  };

  const celebrityDrawOrder: number[] = [];
  const touristDrawOrder: number[] = [];
  for (let i = 0; i < 600; i++) {
    shuffleTestSave = runWeeklyTick(shuffleTestSave);
    // Keep suite 0 perpetually occupied so its review chance keeps rolling
    // every tick, regardless of what natural re-rental pacing would do.
    shuffleTestSave = {
      ...shuffleTestSave,
      orbitalSuites: shuffleTestSave.orbitalSuites.map((s, idx) =>
        idx === 0 ? { ...s, occupied: true, weeksRemaining: 999 } : s
      ),
    };
  }
  for (const review of shuffleTestSave.touristReviews) {
    if (review.authorType === 'celebrity-suite-guest') {
      const poolIndex = CELEBRITY_SUITE_REVIEWS.findIndex((r) => review.text.includes(r.text));
      if (poolIndex >= 0) celebrityDrawOrder.push(poolIndex);
    } else if (review.authorType === 'human-tourist') {
      const poolIndex = GENERAL_TOURIST_REVIEW_FRAGMENTS.findIndex((r) => r.text === review.text);
      if (poolIndex >= 0) touristDrawOrder.push(poolIndex);
    }
  }

  function assertNoRepeatUntilExhausted(drawOrder: number[], poolSize: number, label: string) {
    assert(drawOrder.length >= poolSize, `${label}: collected at least a full pool's worth of draws (${drawOrder.length} >= ${poolSize})`);
    const firstCycle = drawOrder.slice(0, poolSize);
    assert(new Set(firstCycle).size === poolSize, `${label}: the first ${poolSize} draws contain every pool entry exactly once, no repeats`);
    assert(
      drawOrder.some((v, idx) => idx >= poolSize && drawOrder.slice(0, idx).includes(v)),
      `${label}: a repeat does eventually occur once the pool has cycled (proves it reshuffles rather than blocking repeats forever)`
    );
  }
  assertNoRepeatUntilExhausted(celebrityDrawOrder, CELEBRITY_SUITE_REVIEWS.length, 'Celebrity suite reviews');
  assertNoRepeatUntilExhausted(touristDrawOrder, GENERAL_TOURIST_REVIEW_FRAGMENTS.length, 'General tourist reviews');

  console.log('\n--- No player action was ever required by anything in this phase ---');
  // engine/stationNews.ts (this phase's generator) has no code path that
  // creates a MorningMeetingTask at all — it only ever returns log
  // entries, reviews, and followups. Phase 7b's faction-event generator
  // now runs in the same tick pipeline and legitimately creates real
  // tasks, so this checks that every task present traces to a known
  // source (the old debug generator or a Phase 7b source), not some
  // unexpected task Phase 7a's own content shouldn't be able to produce.
  const knownNonPhase7aSources = new Set([
    'debug',
    'megacorp-help',
    'megacorp-hindrance',
    'pirate-theft',
    'pirate-black-market',
    'belter-friction',
    'martian-mining-interference',
    'martian-research-interference',
    'science-patent',
    // space-station-content-design.md Part 4.0 — vacation requests roll
    // passively each tick, same as the Phase 7b faction events above.
    'vacation-earth',
    'vacation-luna',
  ]);
  const unexpectedTasks = save.morningMeetingTasks.filter((t) => !knownNonPhase7aSources.has(t.source));
  assert(unexpectedTasks.length === 0, "Phase 7a content never created a morning-meeting task itself (only Phase 7b's own sources appear)");

  console.log('\n--- Deterministically forcing the paired towel/Venus story ---');
  let forcedSave: SaveGame = createNewGame({
    stationName: 'Forced Station',
    stationDirectorName: 'Rivera',
    factionAffiliation: 'lunan',
    difficulty: 'easy',
    gameStartDate: '2101-01-01',
  });
  // Starting weeksRemaining is randomized at game creation, so force it to
  // a safe value here — otherwise this test would be flaky whenever the
  // random draw happened to vacate the suite on the very first tick,
  // before the forced roll below gets a chance to use it.
  forcedSave = {
    ...forcedSave,
    orbitalSuites: forcedSave.orbitalSuites.map((s) => ({ ...s, occupied: true, weeksRemaining: 5 })),
  };
  assert(forcedSave.orbitalSuites.some((s) => s.occupied), 'forced-test station has an occupied suite to work with');

  const originalRandom = Math.random;
  // Force every roll to the minimum (0), which satisfies every `< probability`
  // check in the tick — including the ~0.0001 towel-story roll — on the
  // very first forced tick, and Array.prototype-index-0 picks throughout.
  Math.random = () => 0;
  try {
    forcedSave = runWeeklyTick(forcedSave);
  } finally {
    Math.random = originalRandom;
  }
  assert(forcedSave.station.towelReviewStoryFired === true, 'the towel story fired when every roll is forced to succeed');
  const part1 = forcedSave.touristReviews.find((r) => r.text === TOWEL_REVIEW_PART_1);
  assert(!!part1, 'Part 1 (the guest review) was published as a zero-dot celebrity suite review');
  assert(part1!.dots === 0, 'Part 1 is a zero-dot review, per the doc');
  const followup = forcedSave.pendingLogFollowups.find((f) => f.body === TOWEL_REVIEW_PART_2);
  assert(!!followup, 'Part 2 (the station notice) was scheduled as a pending followup');
  const expectedPublishDate = '2101-01-15'; // one week after the forced tick's date (2101-01-08)
  assert(followup!.publishDate === expectedPublishDate, "Part 2's publish date is exactly one game-week after Part 1's tick");

  console.log('\n--- Advancing to the followup date publishes Part 2 verbatim ---');
  forcedSave = runWeeklyTick(forcedSave);
  assert(forcedSave.station.currentDate === expectedPublishDate, 'we are now on the scheduled publish date');
  const part2Entry = forcedSave.stationLog.find((e) => e.body === TOWEL_REVIEW_PART_2);
  assert(!!part2Entry, 'Part 2 was published as a station log entry exactly one week after Part 1');
  assert(part2Entry!.category === 'paired-story', 'Part 2 is categorized as a paired-story entry');
  assert(
    forcedSave.pendingLogFollowups.every((f) => f.body !== TOWEL_REVIEW_PART_2),
    'the followup was removed from the pending queue once published'
  );

  console.log('\n--- The story never fires twice (max once per game) ---');
  const towelReviewCountBefore = forcedSave.touristReviews.filter((r) => r.text === TOWEL_REVIEW_PART_1).length;
  Math.random = () => 0;
  try {
    for (let i = 0; i < 5; i++) forcedSave = runWeeklyTick(forcedSave);
  } finally {
    Math.random = originalRandom;
  }
  const towelReviewCountAfter = forcedSave.touristReviews.filter((r) => r.text === TOWEL_REVIEW_PART_1).length;
  assert(towelReviewCountAfter === towelReviewCountBefore, 'the towel story did not fire again even with every roll forced to succeed');

  console.log('\n--- Fidgewick addendum: pocket-picking + toxic discovery (forced) ---');
  let fidgewickSave: SaveGame = createNewGame({
    stationName: 'Fidgewick Test Station',
    stationDirectorName: 'Rivera',
    factionAffiliation: 'lunan',
    difficulty: 'easy',
    gameStartDate: '2101-01-01',
  });
  assert(fidgewickSave.station.fidgewickToxicDiscoveryFired === false, 'toxic-discovery flag has not fired at game start');
  assert(fidgewickSave.crewLeaders.length > 0, 'a fresh game has crew leaders to pick from');
  const forceLow = Math.random;
  Math.random = () => 0; // forces every roll to succeed and every pool pick to index 0
  try {
    fidgewickSave = runWeeklyTick(fidgewickSave);
  } finally {
    Math.random = forceLow;
  }
  const fidgewickEntries = fidgewickSave.stationLog.filter((e) => e.category === 'fidgewick');
  assert(fidgewickEntries.length >= 2, 'both the pocket-picking sighting and the toxic-discovery beat fired on the forced tick');
  const pocketPickEntry = fidgewickEntries.find((e) => e.body.includes('making off with'));
  assert(!!pocketPickEntry, 'a pocket-picking entry was generated');
  assert(
    pocketPickEntry!.body.includes(FIDGEWICK_POCKET_PICKING_ITEMS[0]) &&
      pocketPickEntry!.body.includes(fidgewickSave.crewLeaders[0].name) &&
      pocketPickEntry!.body.includes(BEAR_LOCATIONS[0]),
    'the pocket-picking entry reads with a real slotted item, crew name, and location (not placeholder text)'
  );
  assert(
    pocketPickEntry!.imageId === 'fidgewick-1' || pocketPickEntry!.imageId === 'fidgewick-3',
    'the pocket-picking entry carries one of Fidgewick\'s general-sighting images'
  );
  const toxicEntry = fidgewickEntries.find((e) => e.body === FIDGEWICK_TOXIC_DISCOVERY_TEXT);
  assert(!!toxicEntry, 'the toxic-discovery narrative beat fired');
  assert(toxicEntry!.imageId === 'fidgewick-1', 'the toxic-discovery entry carries a Fidgewick image');
  assert(fidgewickSave.station.fidgewickToxicDiscoveryFired === true, 'the toxic-discovery flag is now set');

  console.log('\n--- Toxic discovery never fires twice (max once per game) ---');
  const toxicCountBefore = fidgewickSave.stationLog.filter((e) => e.body === FIDGEWICK_TOXIC_DISCOVERY_TEXT).length;
  Math.random = () => 0;
  try {
    for (let i = 0; i < 5; i++) fidgewickSave = runWeeklyTick(fidgewickSave);
  } finally {
    Math.random = forceLow;
  }
  const toxicCountAfter = fidgewickSave.stationLog.filter((e) => e.body === FIDGEWICK_TOXIC_DISCOVERY_TEXT).length;
  assert(toxicCountAfter === toxicCountBefore, 'the toxic-discovery beat did not fire again even with every roll forced to succeed');

  console.log('\n--- Fidgewick addendum: guest-suite shower incident (forced, vacant suite) ---');
  let showerSave: SaveGame = createNewGame({
    stationName: 'Shower Test Station',
    stationDirectorName: 'Rivera',
    factionAffiliation: 'lunan',
    difficulty: 'easy',
    gameStartDate: '2101-01-01',
  });
  showerSave = {
    ...showerSave,
    station: { ...showerSave.station, fidgewickToxicDiscoveryFired: true }, // isolate this test to just the shower beat
    // weeksUntilReRentalRoll must stay > 0, or the forced re-rental roll
    // (also forced to succeed below) re-occupies the suite before the
    // Fidgewick shower-incident check ever sees it as vacant.
    orbitalSuites: showerSave.orbitalSuites.map((s) => ({ ...s, occupied: false, weeksRemaining: null, weeksUntilReRentalRoll: 5 })),
  };
  const forceLow2 = Math.random;
  Math.random = () => 0;
  try {
    showerSave = runWeeklyTick(showerSave);
  } finally {
    Math.random = forceLow2;
  }
  const showerEntry = showerSave.stationLog.find((e) => e.category === 'fidgewick' && e.imageId === 'fidgewick-2');
  assert(!!showerEntry, 'the guest-suite shower incident fired when a suite is vacant');
  const expectedShowerSuite = showerSave.orbitalSuites[0];
  assert(
    showerEntry!.body === buildFidgewickShowerIncidentText(expectedShowerSuite.suiteNumber),
    'the shower incident names the actual vacant suite number'
  );
  assert(showerEntry!.relatedEntityId === expectedShowerSuite.id, "the shower incident's relatedEntityId points at the real suite");

  console.log('\n--- Persisting and reloading through SQLite ---');
  const db = await openNodeSqliteDb(DB_PATH);
  await persistSaveGame(db, save);
  const reloaded = await loadSaveGame(db);
  assert(reloaded !== null, 'reloaded save is not null');
  if (!reloaded) return;
  assert(reloaded.stationLog.length === save.stationLog.length, 'all station log entries round-trip');
  assert(
    reloaded.stationLog.every((e) => typeof e.category === 'string' && e.category.length > 0),
    'every reloaded log entry has a category'
  );
  assert(reloaded.touristReviews.length === save.touristReviews.length, 'all tourist/suite reviews round-trip');
  assert(
    reloaded.touristReviews.every((r) => typeof r.dots === 'number'),
    'dots round-trip as numbers'
  );
  assert(reloaded.station.towelReviewStoryFired === save.station.towelReviewStoryFired, 'towelReviewStoryFired round-trips');
  assert(
    JSON.stringify(reloaded.station.celebrityReviewShuffleQueue) === JSON.stringify(save.station.celebrityReviewShuffleQueue),
    'celebrityReviewShuffleQueue round-trips'
  );
  assert(
    JSON.stringify(reloaded.station.touristReviewShuffleQueue) === JSON.stringify(save.station.touristReviewShuffleQueue),
    'touristReviewShuffleQueue round-trips'
  );

  console.log('\n--- Fidgewick fields round-trip through SQLite ---');
  // Reuses `save`/`reloaded` from the natural 100-tick run above rather than
  // re-persisting a forced-random save: with Math.random pinned to a single
  // value, every generateId() call in that tick collides on the same id,
  // which trips SQLite's primary-key constraint on the second insert.
  const fidgewickLogEntry = save.stationLog.find((e) => e.category === 'fidgewick' && e.imageId !== null);
  if (fidgewickLogEntry) {
    const reloadedFidgewickEntry = reloaded.stationLog.find((e) => e.id === fidgewickLogEntry.id);
    assert(!!reloadedFidgewickEntry, 'the naturally-generated Fidgewick entry round-trips');
    assert(reloadedFidgewickEntry!.imageId === fidgewickLogEntry.imageId, 'imageId round-trips on a real Fidgewick entry');
  } else {
    console.log('(no image-bearing Fidgewick entry appeared in the natural 100-tick run — skipping imageId round-trip check)');
  }
  assert(
    reloaded.station.fidgewickToxicDiscoveryFired === save.station.fidgewickToxicDiscoveryFired,
    'fidgewickToxicDiscoveryFired round-trips'
  );

  console.log('\nAll Phase 7a checks passed.');
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
