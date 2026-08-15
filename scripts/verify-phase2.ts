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
import { STARTING_TREASURY_BY_DIFFICULTY, RING_WEEKLY_OPERATING_COST } from '../engine/economy';

const DB_PATH = './scripts/.verify-phase2.sqlite';
// Computed from the same source the engine uses, rather than duplicated
// literals, so a future rebalance of these figures can't silently desync
// this check from the actual constants.
const EXPECTED_WEEKLY_RING_EXPENSE =
  RING_WEEKLY_OPERATING_COST['habitation-medical'] +
  RING_WEEKLY_OPERATING_COST['environment-comms'] +
  RING_WEEKLY_OPERATING_COST['docking-bay'];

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

  // Phase 6b seeds a starting mining fleet, so a tick's treasury delta is no
  // longer just the ring expense — ship opex (and, occasionally, mining
  // income from an already-inbound ship) are part of the baseline now too.
  // Check the general invariant (treasury delta matches the ledger's net)
  // rather than a hardcoded ring-only number.
  const tickEntries = save.budgetLedger;
  const expenseTotal = tickEntries.filter((e) => e.direction === 'expense').reduce((s, e) => s + e.amount, 0);
  const incomeTotal = tickEntries.filter((e) => e.direction === 'income').reduce((s, e) => s + e.amount, 0);
  assert(
    Math.abs(save.station.treasury - (before.station.treasury - expenseTotal + incomeTotal)) < 0.01,
    'treasury change after one tick matches the net of that tick\'s recorded ledger entries'
  );
  assert(
    save.crewLeaders.every((l) => l.tenureWeeks === 1),
    'every active crew leader tenure incremented by one week'
  );
  const ringEntry = tickEntries.find((e) => e.category === 'ring-operations');
  assert(!!ringEntry, 'a ring-operations ledger entry was recorded');
  assert(ringEntry!.amount === EXPECTED_WEEKLY_RING_EXPENSE, 'ring-operations ledger entry matches the active rings\' weekly operating cost');
  const shipEntry = tickEntries.find((e) => e.category === 'ship-operations');
  assert(!!shipEntry, 'a ship-operations ledger entry was recorded now that a starting mining fleet exists (Phase 6b)');

  console.log('\n--- Running ticks until treasury goes negative, to exercise debt interest ---');
  let ticksRun = 1;
  while (save.station.treasury >= 0) {
    save = runWeeklyTick(save);
    ticksRun++;
  }
  console.log(`Treasury went negative after ${ticksRun} total ticks: $${save.station.treasury.toLocaleString()}`);
  const preInterestTreasury = save.station.treasury;
  const ledgerLengthBeforeInterestTick = save.budgetLedger.length;
  save = runWeeklyTick(save);
  const interestTickEntries = save.budgetLedger.slice(ledgerLengthBeforeInterestTick);
  const debtLedgerEntry = interestTickEntries.find((e) => e.category === 'debt-interest');
  assert(!!debtLedgerEntry, 'a debt-interest ledger entry appears once treasury is negative');
  assert(debtLedgerEntry!.amount > 0, 'debt interest amount is positive once treasury is negative');
  const interestExpenseTotal = interestTickEntries.filter((e) => e.direction === 'expense').reduce((s, e) => s + e.amount, 0);
  const interestIncomeTotal = interestTickEntries.filter((e) => e.direction === 'income').reduce((s, e) => s + e.amount, 0);
  assert(
    Math.abs(save.station.treasury - (preInterestTreasury - interestExpenseTotal + interestIncomeTotal)) < 0.01,
    'treasury matches the net of the debt-interest tick\'s recorded ledger entries'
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
