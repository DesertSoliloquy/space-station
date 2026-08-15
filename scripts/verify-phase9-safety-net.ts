// Phase 9 addendum checkpoint (space-station-phase9-addendum-safety-net.md):
// the financial safety net (early warning + restricted spending with a
// propellant exception, time never stops, auto-recovery) and the ring-heat
// data bug fix. Runs against node:sqlite via nodeSqliteDriver.ts.
import { unlinkSync, existsSync } from 'node:fs';
import { openNodeSqliteDb } from '../data/sqlite/nodeSqliteDriver';
import { createNewGame } from '../engine/newGame';
import { runWeeklyTick } from '../engine/tick';
import { buyEquipment, buyAiLogistics } from '../engine/purchasing';
import { startRingConstruction } from '../engine/ringConstruction';
import { buySuite } from '../engine/suites';
import { isRestrictedSpending, RESTRICTED_SPENDING_MESSAGE } from '../engine/economy';
import { persistSaveGame, loadSaveGame } from '../data/saveGame';
import type { SaveGame } from '../types';

const DB_PATH = './scripts/.verify-phase9-safety-net.sqlite';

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

  console.log('--- Ring heat data bug fix ---');
  let save: SaveGame = createNewGame({
    stationName: 'Safety Net Test',
    stationDirectorName: 'Okoye',
    factionAffiliation: 'earthling-us',
    difficulty: 'moderate',
    gameStartDate: '2101-01-01',
  });
  assert(save.rings.length === 3, 'a fresh game has exactly the 3 mandatory rings');
  assert(
    save.rings.every((r) => r.heatGenerated > 0),
    'every mandatory ring has a real (non-zero) heatGenerated value, not the old hardcoded 0'
  );
  assert(
    save.rings.every((r) => r.heatRadiated === r.heatGenerated * r.radiatorEfficiency),
    'every mandatory ring\'s heatRadiated matches heatGenerated × radiatorEfficiency, same formula as player-built rings'
  );

  console.log('\n--- Restricted spending: forced negative treasury ---');
  const broke: SaveGame = { ...save, station: { ...save.station, treasury: -1_000_000 } };
  assert(isRestrictedSpending(broke.station.treasury), 'isRestrictedSpending is true once treasury is negative');

  const blockedEquipment = buyEquipment(broke, 'fuel-canister', 0, 1);
  assert(blockedEquipment.error !== null, 'buying ordinary equipment is blocked while restricted');

  const blockedAi = buyAiLogistics(broke, 1);
  assert(blockedAi.error !== null, 'buying AI logistics is blocked while restricted');

  // Slot 2 is one of the 5 open/buildable slots (1, 4, 8 are the mandatory
  // ones per MANDATORY_RING_SLOTS) — using an actually-open slot so this
  // exercises the restricted-spending check, not an unrelated "slot not
  // open" error that would also return non-null and mask the real check.
  const blockedRing = startRingConstruction(broke, 2, 'agriculture');
  assert(blockedRing.error !== null, 'starting ring construction is blocked while restricted');
  assert(blockedRing.error === RESTRICTED_SPENDING_MESSAGE, 'the ring-construction block is specifically the restricted-spending message');

  const blockedSuite = buySuite(broke, 1);
  assert(blockedSuite.error !== null, 'buying an orbital suite is blocked while restricted');

  console.log('\n--- The one explicit exception: propellant remains purchasable while restricted ---');
  const propellantResult = buyEquipment(broke, 'propellant-tank-lead208', 0, 2);
  assert(propellantResult.error === null, 'buying lead-208 propellant succeeds even while restricted');
  const waterPropellantResult = buyEquipment(broke, 'propellant-tank-water', 0, 2);
  assert(waterPropellantResult.error === null, 'buying water propellant succeeds even while restricted');

  console.log('\n--- Auto-recovery: spending unblocks once treasury goes positive again, no separate unlock needed ---');
  const recovered: SaveGame = { ...broke, station: { ...broke.station, treasury: 5_000_000 } };
  assert(!isRestrictedSpending(recovered.station.treasury), 'isRestrictedSpending is false once treasury is positive');
  const unblockedEquipment = buyEquipment(recovered, 'fuel-canister', 0, 1);
  assert(unblockedEquipment.error === null, 'buying ordinary equipment succeeds again once treasury recovers');

  console.log('\n--- Time never stops while restricted ---');
  const dateBefore = broke.station.currentDate;
  const tickedWhileBroke = runWeeklyTick(broke);
  assert(tickedWhileBroke.station.currentDate !== dateBefore, 'the game date still advances on a tick while treasury is deeply negative');

  console.log('\n--- Early warning: fires before treasury actually goes negative ---');
  // Force a save with no income sources active and a treasury deliberately
  // set to a bit under 8 weeks of its own fixed costs, then confirm the
  // very next tick logs a financial-warning entry while still >= 0.
  const almostBroke: SaveGame = {
    ...save,
    ships: [], // no fleet opex/income noise
    orbitalSuites: [], // no suite maintenance/income noise
    station: { ...save.station, treasury: 50_000_000 }, // comfortably under 8 weeks of ~31M/week-ish ring opex alone
  };
  const warnedTick = runWeeklyTick(almostBroke);
  assert(warnedTick.station.treasury >= 0, 'the early-warning scenario treasury is still non-negative after this tick');
  const warningEntry = warnedTick.stationLog.find(
    (e) => e.category === 'financial-warning' && e.date === warnedTick.station.currentDate
  );
  assert(!!warningEntry, 'a financial-warning station log entry appears before treasury actually goes negative');

  console.log('\n--- No false alarm with a healthy treasury ---');
  const healthyTick = runWeeklyTick(save);
  const noWarningEntry = healthyTick.stationLog.find(
    (e) => e.category === 'financial-warning' && e.date === healthyTick.station.currentDate
  );
  assert(!noWarningEntry, 'a fresh game with its full starting treasury gets no financial-warning entry');

  console.log('\n--- Persisting and reloading through SQLite ---');
  const db = await openNodeSqliteDb(DB_PATH);
  await persistSaveGame(db, warnedTick);
  const reloaded = await loadSaveGame(db);
  assert(reloaded !== null, 'reloaded save is not null');
  if (!reloaded) return;
  assert(
    reloaded.stationLog.some((e) => e.category === 'financial-warning'),
    'the financial-warning log entry round-trips through SQLite'
  );
  assert(
    reloaded.rings.every((r) => r.heatGenerated > 0),
    'ring heatGenerated round-trips as a real non-zero value'
  );

  console.log('\nAll Phase 9 safety-net checks passed.');
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
