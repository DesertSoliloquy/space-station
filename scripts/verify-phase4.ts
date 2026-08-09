// Phase 4 checkpoint: proves ring construction — starting construction
// deducts the right cost and refuses invalid/unaffordable requests, weekly
// ticks advance progress and complete the ring after exactly the agreed 26
// weeks, and the new ring (plus its crew pool) round-trips through SQLite.
// Runs against node:sqlite via nodeSqliteDriver.ts. Not part of the app bundle.
import { unlinkSync, existsSync } from 'node:fs';
import { openNodeSqliteDb } from '../data/sqlite/nodeSqliteDriver';
import { createNewGame } from '../engine/newGame';
import { runWeeklyTick } from '../engine/tick';
import { startRingConstruction, getOpenSlots, CONSTRUCTION_DURATION_WEEKS } from '../engine/ringConstruction';
import { RING_TOTAL_BUILD_COST, RING_WEEKLY_OPERATING_COST } from '../engine/economy';
import { persistSaveGame, loadSaveGame } from '../data/saveGame';
import type { SaveGame } from '../types';

const DB_PATH = './scripts/.verify-phase4.sqlite';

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
  let save: SaveGame = createNewGame({
    stationName: 'Ithaca Station',
    stationDirectorName: 'Rivera',
    factionAffiliation: 'lunan',
    difficulty: 'moderate',
    gameStartDate: '2101-01-01',
  });

  const openSlots = getOpenSlots(save.rings);
  assert(
    openSlots.length === 5 && [2, 3, 5, 6, 7].every((s) => openSlots.includes(s)),
    'open slots are exactly 2, 3, 5, 6, 7'
  );

  console.log('\n--- Rejecting invalid construction requests ---');
  const mandatoryAttempt = startRingConstruction(save, 2, 'habitation-medical');
  assert(mandatoryAttempt.error !== null, 'cannot build a mandatory ring type in an open slot');

  const occupiedAttempt = startRingConstruction(save, 1, 'agriculture');
  assert(occupiedAttempt.error !== null, 'cannot build into an already-occupied slot');

  const brokeStation: SaveGame = { ...save, station: { ...save.station, treasury: 1000 } };
  const unaffordableAttempt = startRingConstruction(brokeStation, 2, 'agriculture');
  assert(unaffordableAttempt.error !== null, 'cannot start construction that treasury cannot cover');

  console.log('\n--- Starting agriculture construction in slot 2 ---');
  const treasuryBefore = save.station.treasury;
  const cost = RING_TOTAL_BUILD_COST.agriculture;
  const result = startRingConstruction(save, 2, 'agriculture');
  assert(result.error === null, 'valid construction request succeeds');
  save = result.save;

  assert(save.station.treasury === treasuryBefore - cost, `treasury decreased by exactly the build cost ($${cost.toLocaleString()})`);
  const newRing = save.rings.find((r) => r.slotIndex === 2);
  assert(!!newRing, 'new ring exists at slot 2');
  assert(newRing!.status === 'under-construction', 'new ring starts under-construction');
  assert(newRing!.constructionProgressPercent === 0, 'new ring starts at 0% progress');
  assert(save.crewPools.some((p) => p.ringId === newRing!.id), 'a crew pool was created for the new ring');
  assert(
    save.budgetLedger.some((e) => e.category === 'ring-construction' && e.amount === cost),
    'a ring-construction ledger entry was recorded'
  );

  console.log(`\n--- Running ${CONSTRUCTION_DURATION_WEEKS} ticks to complete construction ---`);
  const treasuryAtConstructionStart = save.station.treasury;
  for (let i = 0; i < CONSTRUCTION_DURATION_WEEKS - 1; i++) {
    save = runWeeklyTick(save);
    const ring = save.rings.find((r) => r.slotIndex === 2)!;
    assert(ring.status === 'under-construction', `ring still under construction after tick ${i + 1}`);
  }
  const treasuryJustBeforeCompletion = save.station.treasury;
  save = runWeeklyTick(save); // final tick — should complete
  const completedRing = save.rings.find((r) => r.slotIndex === 2)!;
  assert(completedRing.status === 'active', `ring completes after exactly ${CONSTRUCTION_DURATION_WEEKS} ticks`);
  assert(completedRing.constructionProgressPercent === 100, 'completed ring is at 100% progress');
  assert(completedRing.completionDate === save.station.currentDate, 'completion date matches the tick it finished on');

  const expenseThisTick = treasuryJustBeforeCompletion - save.station.treasury;
  assert(
    expenseThisTick >= RING_WEEKLY_OPERATING_COST.agriculture,
    'the newly-active ring immediately starts costing its weekly operating expense'
  );

  console.log('\n--- Persisting and reloading through SQLite ---');
  const db = await openNodeSqliteDb(DB_PATH);
  await persistSaveGame(db, save);
  const reloaded = await loadSaveGame(db);
  assert(reloaded !== null, 'reloaded save is not null');
  if (!reloaded) return;

  const reloadedRing = reloaded.rings.find((r) => r.slotIndex === 2);
  assert(!!reloadedRing, 'the new ring round-trips through SQLite');
  assert(reloadedRing!.status === 'active', 'ring status round-trips as active');
  assert(reloadedRing!.levels.length === 3, 'ring levels (Coriolis data) round-trip');
  assert(
    reloaded.crewPools.some((p) => p.ringId === reloadedRing!.id),
    'the new ring crew pool round-trips'
  );
  assert(reloaded.rings.length === 4, 'station now has 4 rings total (3 mandatory + 1 built)');

  console.log('\nAll Phase 4 checks passed.');
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
