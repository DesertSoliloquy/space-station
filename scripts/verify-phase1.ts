// Phase 1 checkpoint: proves a save file can be created and reloaded
// correctly (space-station-roadmap.md, Phase 1 checkpoint). Runs against
// Node's built-in node:sqlite via nodeSqliteDriver.ts, so it can be checked
// with plain `node` — no Expo/native runtime needed. Not part of the app
// bundle.
import { unlinkSync, existsSync } from 'node:fs';
import { openNodeSqliteDb } from '../data/sqlite/nodeSqliteDriver';
import { createNewGame } from '../engine/newGame';
import { persistSaveGame, loadSaveGame } from '../data/saveGame';
import { MANDATORY_RING_SLOTS } from '../types';
import type { Difficulty } from '../types';
import { canDecommissionRing } from '../engine/ringRules';
import { getInventoryQuantity } from '../engine/inventory';

const DB_PATH = './scripts/.verify-phase1.sqlite';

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

  console.log('--- Creating new game in memory ---');
  const newGame = createNewGame({
    stationName: 'Ithaca Station',
    stationDirectorName: 'Rivera',
    factionAffiliation: 'lunan',
    difficulty: 'moderate',
    gameStartDate: '2101-01-01',
  });

  console.log('--- Opening fresh SQLite DB and persisting new game ---');
  const db1 = await openNodeSqliteDb(DB_PATH);
  await persistSaveGame(db1, newGame);

  console.log('--- Reopening DB (simulating app restart) and reloading save ---');
  const db2 = await openNodeSqliteDb(DB_PATH);
  const reloaded = await loadSaveGame(db2);

  assert(reloaded !== null, 'reloaded save is not null');
  if (!reloaded) return;

  assert(reloaded.station.name === newGame.station.name, 'station name round-trips');
  assert(
    reloaded.station.stationDirectorName === newGame.station.stationDirectorName,
    'station director name round-trips'
  );
  assert(reloaded.station.factionAffiliation === 'lunan', 'faction affiliation round-trips');
  assert(reloaded.station.treasury === newGame.station.treasury, 'treasury round-trips');
  assert(reloaded.spindle.radiatorEfficiency === 1, 'spindle round-trips');
  assert(reloaded.gameClock.gameStartDate === '2101-01-01', 'game clock round-trips');
  assert(reloaded.rings.length === 3, 'three mandatory rings were created');

  for (const [type, slotIndex] of Object.entries(MANDATORY_RING_SLOTS)) {
    const ring = reloaded.rings.find((r) => r.type === type);
    assert(!!ring, `mandatory ring "${type}" exists`);
    assert(ring!.slotIndex === slotIndex, `mandatory ring "${type}" is in slot ${slotIndex}`);
    assert(!canDecommissionRing(ring!), `mandatory ring "${type}" is protected from decommissioning at tier 1`);
  }

  assert(reloaded.crewPools.length === 3, 'one crew pool exists per ring');
  assert(
    reloaded.crewPools.every((p) => p.count > 0),
    'crew pools for the 3 already-active mandatory rings start staffed (Phase 5)'
  );
  assert(reloaded.factions.length === 13, 'all 13 factions were seeded');
  assert(
    reloaded.factions.find((f) => f.name === 'lunan')?.relationshipState === 'ally',
    'player faction starts as ally'
  );
  const comicItemTypes = ['doughnut-machine', 'pizza-oven', 'nonfunctional-refrigeration-module'];
  assert(
    comicItemTypes.every((t) => reloaded.stationInventory.some((i) => i.itemType === t)),
    'comic flavor inventory items were seeded'
  );
  // space-station-fix-display-starting-values-difficulty.md — food/water,
  // fuel canisters, and generator fuel now also start above zero.
  assert(
    ['food-water', 'fuel-canister', 'generator-fuel'].every((t) =>
      reloaded.stationInventory.some((i) => i.itemType === t && i.quantity > 0)
    ),
    'starting consumables (food-water, fuel-canister, generator-fuel) are seeded above zero'
  );

  console.log('\n--- space-station-fix-display-starting-values-difficulty.md: starting consumables scale by difficulty ---');
  const byDifficulty: Record<Difficulty, ReturnType<typeof createNewGame>> = {
    easy: createNewGame({
      stationName: 'Easy',
      stationDirectorName: 'Test',
      factionAffiliation: 'lunan',
      difficulty: 'easy',
      gameStartDate: '2101-01-01',
    }),
    moderate: createNewGame({
      stationName: 'Moderate',
      stationDirectorName: 'Test',
      factionAffiliation: 'lunan',
      difficulty: 'moderate',
      gameStartDate: '2101-01-01',
    }),
    hard: createNewGame({
      stationName: 'Hard',
      stationDirectorName: 'Test',
      factionAffiliation: 'lunan',
      difficulty: 'hard',
      gameStartDate: '2101-01-01',
    }),
  };
  for (const itemType of ['food-water', 'fuel-canister', 'generator-fuel']) {
    const easyQty = getInventoryQuantity(byDifficulty.easy.stationInventory, itemType);
    const moderateQty = getInventoryQuantity(byDifficulty.moderate.stationInventory, itemType);
    const hardQty = getInventoryQuantity(byDifficulty.hard.stationInventory, itemType);
    assert(easyQty > 0 && moderateQty > 0 && hardQty > 0, `${itemType} starts above zero on every difficulty`);
    assert(easyQty > moderateQty && moderateQty > hardQty, `${itemType} scales easy > moderate > hard`);
  }

  console.log('\n--- space-station-fix-display-starting-values-difficulty.md: difficulty selection reaches createNewGame ---');
  assert(byDifficulty.easy.station.difficulty === 'easy', 'easy difficulty is recorded on the station');
  assert(byDifficulty.hard.station.difficulty === 'hard', 'hard difficulty is recorded on the station');
  assert(
    byDifficulty.easy.station.treasury > byDifficulty.moderate.station.treasury &&
      byDifficulty.moderate.station.treasury > byDifficulty.hard.station.treasury,
    'starting treasury still scales by the selected difficulty (unaffected by the new consumables)'
  );

  console.log('\n--- space-station-fix-display-starting-values-difficulty.md: station-wide physics starts real, not undefined ---');
  assert(newGame.spindle.heatGenerated === 0 && newGame.spindle.heatRadiated === 0, 'spindle heat is a real (zero) number pre-tick, not undefined/NaN');
  assert(newGame.station.totalAngularMomentum === 0, 'angular momentum is a real (zero) number pre-tick, not undefined/NaN');
  assert(
    Number.isFinite(newGame.spindle.heatGenerated) && Number.isFinite(newGame.station.totalAngularMomentum),
    'station-wide physics fields are finite numbers'
  );

  console.log('\n--- Round-trip verified: sample of reloaded station ---');
  console.log(JSON.stringify(reloaded.station, null, 2));

  console.log('\nAll Phase 1 checks passed.');
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
