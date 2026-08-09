// Phase 2 checkpoint: proves the tick engine is alive — game date advances,
// treasury accrues baseline ring expenses (and debt interest once negative),
// and crew leader tenure increments. Runs against node:sqlite via
// nodeSqliteDriver.ts so it can be checked with plain `node`. Not part of
// the app bundle.
import { unlinkSync, existsSync } from 'node:fs';
import { openNodeSqliteDb } from '../data/sqlite/nodeSqliteDriver';
import { createNewGame } from '../engine/newGame';
import { runWeeklyTick } from '../engine/tick';
import { persistSaveGame, loadSaveGame } from '../data/saveGame';
import { STARTING_TREASURY_BY_DIFFICULTY } from '../engine/economy';

const DB_PATH = './scripts/.verify-phase2.sqlite';
const EXPECTED_WEEKLY_RING_EXPENSE = 12_000_000 + 9_000_000 + 10_000_000; // habitation-medical + environment-comms + docking-bay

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

  console.log('--- Creating new game (moderate difficulty) ---');
  let save = createNewGame({
    stationName: 'Ithaca Station',
    stationDirectorName: 'Rivera',
    factionAffiliation: 'lunan',
    difficulty: 'moderate',
    gameStartDate: '2101-01-01',
  });

  assert(save.station.treasury === STARTING_TREASURY_BY_DIFFICULTY.moderate, 'starting treasury matches moderate difficulty');
  assert(save.crewLeaders.length === 10, '3 ring-tied + 7 station-wide department heads were seeded (Phase 5)');
  assert(save.crewLeaders.every((l) => l.tenureWeeks === 0), 'crew leaders start with zero tenure');

  console.log('\n--- Running one weekly tick ---');
  const before = save;
  save = runWeeklyTick(save);

  assert(save.station.currentDate === '2101-01-08', 'game date advanced by exactly one week');
  assert(save.gameClock.gameCurrentDate === '2101-01-08', 'game clock advanced in lockstep with station date');

  const expectedTreasury = before.station.treasury - EXPECTED_WEEKLY_RING_EXPENSE;
  assert(save.station.treasury === expectedTreasury, `treasury decreased by exactly the active rings' weekly operating cost ($${EXPECTED_WEEKLY_RING_EXPENSE.toLocaleString()})`);
  assert(
    save.crewLeaders.every((l) => l.tenureWeeks === 1),
    'every active crew leader tenure incremented by one week'
  );
  assert(save.budgetLedger.length === 1, 'exactly one budget ledger entry was recorded (no debt yet, so no interest entry)');
  assert(save.budgetLedger[0].category === 'ring-operations', 'ledger entry is categorized as ring-operations');
  assert(save.budgetLedger[0].amount === EXPECTED_WEEKLY_RING_EXPENSE, 'ledger entry amount matches the expense applied');

  console.log('\n--- Running ticks until treasury goes negative, to exercise debt interest ---');
  let ticksRun = 1;
  while (save.station.treasury >= 0) {
    save = runWeeklyTick(save);
    ticksRun++;
  }
  console.log(`Treasury went negative after ${ticksRun} total ticks: $${save.station.treasury.toLocaleString()}`);
  const preInterestTreasury = save.station.treasury;
  save = runWeeklyTick(save);
  const debtLedgerEntry = save.budgetLedger.find((e) => e.category === 'debt-interest' && e.date === save.station.currentDate);
  assert(!!debtLedgerEntry, 'a debt-interest ledger entry appears once treasury is negative');
  assert(
    save.station.treasury < preInterestTreasury - EXPECTED_WEEKLY_RING_EXPENSE,
    'treasury drops by more than the baseline ring expense alone once debt interest applies'
  );

  console.log('\n--- Persisting mid-game save and reloading (simulating app restart) ---');
  const db1 = await openNodeSqliteDb(DB_PATH);
  await persistSaveGame(db1, save);
  const db2 = await openNodeSqliteDb(DB_PATH);
  const reloaded = await loadSaveGame(db2);

  assert(reloaded !== null, 'reloaded save is not null');
  if (!reloaded) return;
  assert(reloaded.station.difficulty === 'moderate', 'station difficulty round-trips through SQLite');
  assert(reloaded.station.currentDate === save.station.currentDate, 'ticked game date round-trips');
  assert(reloaded.station.treasury === save.station.treasury, 'ticked treasury round-trips');
  assert(
    reloaded.crewLeaders.every((l) => l.tenureWeeks === save.crewLeaders[0].tenureWeeks),
    'crew leader tenureWeeks round-trips through SQLite'
  );
  assert(reloaded.budgetLedger.length === save.budgetLedger.length, 'all budget ledger entries round-trip');

  console.log('\nAll Phase 2 checks passed.');
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
