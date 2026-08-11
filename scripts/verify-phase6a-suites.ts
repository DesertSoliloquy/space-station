// Phase 6a addendum checkpoint: orbital private suites — purchase
// mechanic, starting occupancy by difficulty, weekly maintenance/rental
// economics. Runs against node:sqlite via nodeSqliteDriver.ts.
import { unlinkSync, existsSync } from 'node:fs';
import { openNodeSqliteDb } from '../data/sqlite/nodeSqliteDriver';
import { createNewGame } from '../engine/newGame';
import { runWeeklyTick } from '../engine/tick';
import { buySuite, SUITE_PURCHASE_COST, SUITE_WEEKLY_MAINTENANCE, SUITE_WEEKLY_RENTAL_RATE } from '../engine/suites';
import { persistSaveGame, loadSaveGame } from '../data/saveGame';
import type { SaveGame } from '../types';

const DB_PATH = './scripts/.verify-phase6a-suites.sqlite';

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

  console.log('--- Starting occupancy by difficulty (economics.md section 19) ---');
  const easy = createNewGame({
    stationName: 'Easy Station',
    stationDirectorName: 'Rivera',
    factionAffiliation: 'lunan',
    difficulty: 'easy',
    gameStartDate: '2101-01-01',
  });
  assert(easy.orbitalSuites.length === 2, 'easy difficulty starts with 2 of 4 suites owned+occupied');
  assert(easy.orbitalSuites.every((s) => s.occupied), 'all starting easy suites are occupied');
  assert(
    easy.orbitalSuites.every((s) => s.weeksRemaining !== null && s.weeksRemaining > 0),
    'starting occupied suites have a real weeksRemaining, not null/zero'
  );

  const moderate = createNewGame({
    stationName: 'Moderate Station',
    stationDirectorName: 'Rivera',
    factionAffiliation: 'lunan',
    difficulty: 'moderate',
    gameStartDate: '2101-01-01',
  });
  assert(moderate.orbitalSuites.length === 1, 'moderate difficulty starts with 1 of 4 suites owned+occupied');

  const hard = createNewGame({
    stationName: 'Hard Station',
    stationDirectorName: 'Rivera',
    factionAffiliation: 'lunan',
    difficulty: 'hard',
    gameStartDate: '2101-01-01',
  });
  assert(hard.orbitalSuites.length === 0, 'hard difficulty starts with 0 of 4 suites owned — no passive suite income');

  console.log('\n--- Purchase mechanic ---');
  let save: SaveGame = moderate;
  const treasuryBefore = save.station.treasury;
  const buyResult = buySuite(save, 2);
  assert(buyResult.error === null, 'buying an unowned suite succeeds');
  save = buyResult.save;
  assert(save.station.treasury === treasuryBefore - SUITE_PURCHASE_COST, 'treasury dropped by exactly $420M');
  assert(save.orbitalSuites.length === 2, 'station now owns 2 suites total');
  const newSuite = save.orbitalSuites.find((s) => s.suiteNumber === 2)!;
  assert(!newSuite.occupied, 'a freshly purchased suite starts vacant, not pre-occupied');
  const ledgerEntry = save.budgetLedger.find((e) => e.category === 'suite-purchase');
  assert(!!ledgerEntry && ledgerEntry.amount === SUITE_PURCHASE_COST, 'a suite-purchase ledger entry was recorded for the full cost');

  console.log('\n--- Duplicate purchase blocked ---');
  const dupeResult = buySuite(save, 2);
  assert(dupeResult.error !== null, 'buying an already-owned suite is blocked');
  assert(dupeResult.error!.includes('already owned'), 'the block message explains why');

  console.log('\n--- Affordability blocking ---');
  const broke: SaveGame = { ...save, station: { ...save.station, treasury: 100 } };
  const unaffordable = buySuite(broke, 3);
  assert(unaffordable.error !== null, 'buying an unaffordable suite is blocked');
  assert(unaffordable.save.orbitalSuites.length === 2, 'no suite was added on a blocked purchase');

  console.log('\n--- Max 4 suites ---');
  // `save` already owns suites 1 (moderate's starting occupant) and 2
  // (bought above); only 3 and 4 remain to reach the 4-suite cap.
  let maxed = save;
  for (const n of [3, 4] as const) {
    const result = buySuite({ ...maxed, station: { ...maxed.station, treasury: 10_000_000_000 } }, n);
    assert(result.error === null, `buying suite ${n} succeeds while under the cap`);
    maxed = result.save;
  }
  assert(maxed.orbitalSuites.length === 4, 'all 4 suites are now owned');
  const overCap = buySuite({ ...maxed, station: { ...maxed.station, treasury: 10_000_000_000 } }, 1);
  assert(overCap.error !== null, 'buying an already-owned suite number is blocked once all 4 are owned (max 4, one per variant)');

  console.log('\n--- Weekly maintenance and rental income tick correctly ---');
  // weeksRemaining is a random draw (40% chance of exactly 1), so force it
  // well above 1 here — otherwise this tick could coincide with the guest
  // departing, which correctly yields no rental income for that week (see
  // the vacancy test below) but would make *this* assertion flaky.
  const tickSave: SaveGame = {
    ...moderate,
    orbitalSuites: moderate.orbitalSuites.map((s) => ({ ...s, weeksRemaining: 5 })),
  };
  const occupiedSuite = tickSave.orbitalSuites[0];
  const expectedRentalWhileOccupied = SUITE_WEEKLY_RENTAL_RATE[occupiedSuite.suiteNumber];
  const afterTick = runWeeklyTick(tickSave);
  const maintenanceEntry = afterTick.budgetLedger.find((e) => e.category === 'suite-maintenance');
  assert(!!maintenanceEntry, 'a suite-maintenance ledger entry was recorded');
  assert(maintenanceEntry!.amount === SUITE_WEEKLY_MAINTENANCE, 'maintenance amount matches $1.8M for the 1 owned suite');
  const rentalEntry = afterTick.budgetLedger.find((e) => e.category === 'suite-rental-income');
  assert(!!rentalEntry, 'a suite-rental-income ledger entry was recorded for the occupied suite');
  assert(rentalEntry!.amount === expectedRentalWhileOccupied, 'rental income matches the occupied suite\'s weekly rate');
  assert(rentalEntry!.direction === 'income', 'rental income is recorded as income, not expense');

  console.log('\n--- Occupancy counts down and the suite vacates on schedule ---');
  let occTest = moderate;
  const initialWeeks = occTest.orbitalSuites[0].weeksRemaining!;
  for (let i = 0; i < initialWeeks; i++) occTest = runWeeklyTick(occTest);
  const vacated = occTest.orbitalSuites[0];
  assert(vacated.occupied === false, `suite vacates after exactly ${initialWeeks} week(s)`);
  assert(vacated.weeksRemaining === null, 'weeksRemaining is cleared on vacancy');
  const rentalAfterVacate = occTest.budgetLedger
    .filter((e) => e.category === 'suite-rental-income' && e.date === occTest.station.currentDate)
    .length;
  assert(rentalAfterVacate === 0, 'no rental income is recorded the week the suite is vacant');

  console.log('\n--- Re-rental: vacancy log entry, wait timer, then a new guest (space-station-phase7a-addendum-suite-rerental.md) ---');
  const vacancyLogEntry = occTest.stationLog.find((e) => e.category === 'suite-vacancy');
  assert(!!vacancyLogEntry, 'a suite-vacancy log entry was recorded when the guest left');
  assert(vacancyLogEntry!.headline === 'Director of Visitor Experience', 'the vacancy notice comes from the Director of Visitor Experience');
  assert(
    vacated.weeksUntilReRentalRoll !== null && vacated.weeksUntilReRentalRoll >= 0 && vacated.weeksUntilReRentalRoll <= 2,
    'the vacant suite starts a short (0-2 week) re-rental wait timer'
  );

  const originalRandom = Math.random;
  // Force every roll to 0: satisfies `< RE_RENTAL_CHANCE` immediately once
  // eligible, and zeroes out any wait-timer countdown as fast as possible.
  // Math.random=0 also forces rollGuestStayWeeks() to the shortest (1-week)
  // stay, so a suite that gets re-rented would immediately start counting
  // back down to vacant on the very next forced tick — stop checking the
  // instant it flips back to occupied, rather than running a fixed number
  // of ticks that could run right past that moment. It would *also* force
  // the unrelated ~0.0001-chance paired towel story to fire the instant
  // this suite is occupied again (since Math.random()=0 satisfies any
  // `< probability` check), immediately vacating it in the same tick — so
  // disable that story for this isolated re-rental check.
  Math.random = () => 0;
  let reRentedSave: SaveGame = { ...occTest, station: { ...occTest.station, towelReviewStoryFired: true } };
  try {
    for (let i = 0; i < 3 && !reRentedSave.orbitalSuites[0].occupied; i++) {
      reRentedSave = runWeeklyTick(reRentedSave);
    }
  } finally {
    Math.random = originalRandom;
  }
  const reRentedSuite = reRentedSave.orbitalSuites[0];
  assert(reRentedSuite.occupied === true, 'the vacant suite gets a new guest within a few forced-successful ticks');
  assert(reRentedSuite.weeksRemaining !== null && reRentedSuite.weeksRemaining > 0, 're-rental draws a fresh weeksRemaining stay length');
  assert(reRentedSuite.weeksUntilReRentalRoll === null, 'the re-rental wait timer is cleared once occupied again');
  const reRentalLogEntry = reRentedSave.stationLog.find((e) => e.category === 'suite-re-rental');
  assert(!!reRentalLogEntry, 'a suite-re-rental log entry was recorded');
  assert(reRentalLogEntry!.headline === 'Director of Visitor Experience', 'the re-rental notice comes from the Director of Visitor Experience');

  console.log('\n--- A failed re-rental roll retries the following week rather than staying vacant forever ---');
  let stuckSave = occTest;
  const randomForFail = Math.random;
  // 0.99 always fails the 0.875 re-rental chance. The natural wait timer
  // set when the suite vacated (1 or 2 weeks) is at most 2, so 2 ticks is
  // always enough to exhaust it and reach (and fail) the first roll.
  Math.random = () => 0.99;
  try {
    for (let i = 0; i < 2; i++) stuckSave = runWeeklyTick(stuckSave);
  } finally {
    Math.random = randomForFail;
  }
  const stillVacant = stuckSave.orbitalSuites[0];
  assert(stillVacant.occupied === false, 'a suite past its wait timer that keeps failing the roll stays vacant, not stuck mid-timer');
  assert(stillVacant.weeksUntilReRentalRoll === 0, 'a suite eligible for re-rental stays eligible (0) after a failed roll, ready to retry next week');

  console.log('\n--- Persisting and reloading through SQLite ---');
  const db = await openNodeSqliteDb(DB_PATH);
  await persistSaveGame(db, maxed);
  const reloaded = await loadSaveGame(db);
  assert(reloaded !== null, 'reloaded save is not null');
  if (!reloaded) return;
  assert(reloaded.orbitalSuites.length === maxed.orbitalSuites.length, 'all owned suites round-trip through SQLite');
  const reloadedSuite = reloaded.orbitalSuites.find((s) => s.suiteNumber === 2)!;
  assert(reloadedSuite.occupied === false, 'occupied flag round-trips');

  console.log('\nAll Phase 6a suites addendum checks passed.');
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
