// Phase 7a checkpoint: station log / newspaper content generation,
// guest review dot system, morning-meeting routing for low-dot reviews,
// and the paired towel/Venus story. Runs against node:sqlite via
// nodeSqliteDriver.ts.
import { unlinkSync, existsSync } from 'node:fs';
import { openNodeSqliteDb } from '../data/sqlite/nodeSqliteDriver';
import { createNewGame } from '../engine/newGame';
import { runWeeklyTick } from '../engine/tick';
import { TOWEL_REVIEW_PART_1, TOWEL_REVIEW_PART_2 } from '../engine/stationNewsContent';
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
  Math.random = () => 0.2; // < the 0.4 per-occupied-suite review chance, and picks pool index 0 everywhere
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

  console.log('\nAll Phase 7a checks passed.');
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
