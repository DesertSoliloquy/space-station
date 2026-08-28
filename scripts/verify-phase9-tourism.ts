// Phase 9 tourism checkpoint: occupancy, revenue, and heat effects for
// tourist-arcade rings (space-station-economics.md section 2 — fully
// speced but never actually built until now). Runs against node:sqlite
// via nodeSqliteDriver.ts.
import { unlinkSync, existsSync } from 'node:fs';
import { openNodeSqliteDb } from '../data/sqlite/nodeSqliteDriver';
import { createNewGame } from '../engine/newGame';
import { runWeeklyTick } from '../engine/tick';
import { deriveHeatGenerated } from '../engine/ringPhysics';
import { deriveRingEnergyDemand } from '../engine/energy';
import { getTotalTouristsOnStation, TOURIST_ROOMS_PER_LEVEL } from '../engine/tourism';
import { persistSaveGame, loadSaveGame } from '../data/saveGame';
import type { SaveGame } from '../types';

const DB_PATH = './scripts/.verify-phase9-tourism.sqlite';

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

  console.log('--- New game: no tourist-arcade ring yet ---');
  let save: SaveGame = createNewGame({
    stationName: 'Tourism Test',
    stationDirectorName: 'Adeyemi',
    factionAffiliation: 'earthling-us',
    difficulty: 'moderate',
    gameStartDate: '2101-01-01',
  });
  assert(getTotalTouristsOnStation(save.rings) === 0, 'a fresh game has zero tourists (no tourist-arcade ring exists)');
  assert(
    save.rings.every((r) => r.levels.length === 3),
    'every mandatory ring has its 3 levels populated (was hardcoded to [] before this fix — an empty array would vacuously pass the guestCount-0 check below)'
  );
  assert(
    save.rings.every((r) => r.levels.every((l) => l.guestCount === 0)),
    'every mandatory ring\'s levels start at guestCount 0 (tourism never applies to non-tourist-arcade rings)'
  );

  console.log('\n--- Injecting a completed tourist-arcade ring (real 26-week construction is out of scope here) ---');
  const baseRing = save.rings[0];
  const touristRing = {
    ...baseRing,
    id: 'tourism-test-ring',
    type: 'tourist-arcade' as const,
    status: 'active' as const,
    slotIndex: 2,
    capacityGuests: 600,
    levels: baseRing.levels.map((l) => ({ ...l, id: `${l.id}-tourist`, guestCount: 0 })),
  };
  const baseHeat = deriveHeatGenerated(deriveRingEnergyDemand());
  save = { ...save, rings: [...save.rings, touristRing] };

  console.log('\n--- Running 60 ticks: occupancy should grow from 0 toward a steady state, never exceeding capacity ---');
  let sawIncome = false;
  let sawGuestCost = false;
  let everOutOfBounds = false;
  for (let i = 0; i < 60; i++) {
    save = runWeeklyTick(save);
    const ring = save.rings.find((r) => r.id === 'tourism-test-ring')!;
    for (const level of ring.levels) {
      if (level.guestCount < 0 || level.guestCount > TOURIST_ROOMS_PER_LEVEL) everOutOfBounds = true;
    }
    if (save.budgetLedger.some((e) => e.category === 'tourism-income' && e.date === save.station.currentDate)) sawIncome = true;
    if (save.budgetLedger.some((e) => e.category === 'tourism-guest-costs' && e.date === save.station.currentDate)) sawGuestCost = true;
  }

  assert(!everOutOfBounds, `guestCount stayed within [0, ${TOURIST_ROOMS_PER_LEVEL}] on every level across all 60 ticks`);
  const finalRing = save.rings.find((r) => r.id === 'tourism-test-ring')!;
  const finalGuests = finalRing.levels.reduce((sum, l) => sum + l.guestCount, 0);
  assert(finalGuests > 0, 'occupancy grew above 0 after 60 ticks of weekly booking rolls');
  assert(getTotalTouristsOnStation(save.rings) === finalGuests, 'getTotalTouristsOnStation matches the sum of per-level guest counts');
  assert(sawIncome, 'a tourism-income ledger entry appeared at least once across 60 ticks');
  assert(sawGuestCost, 'a tourism-guest-costs ledger entry appeared at least once across 60 ticks');

  console.log('\n--- Heat generated scales with occupancy ---');
  assert(finalRing.heatGenerated > baseHeat, "the tourist ring's heatGenerated is now above its unoccupied baseline");
  assert(
    Math.abs(finalRing.heatRadiated - finalRing.heatGenerated * finalRing.radiatorEfficiency) < 0.001,
    'heatRadiated still equals heatGenerated × radiatorEfficiency with the occupancy-adjusted value'
  );

  console.log('\n--- Mandatory rings are unaffected by tourism ---');
  const mandatoryRing = save.rings.find((r) => r.type === 'habitation-medical')!;
  assert(mandatoryRing.levels.every((l) => l.guestCount === 0), "a non-tourist ring's levels never gain guests");

  console.log('\n--- Persisting and reloading through SQLite ---');
  const db = await openNodeSqliteDb(DB_PATH);
  await persistSaveGame(db, save);
  const reloaded = await loadSaveGame(db);
  assert(reloaded !== null, 'reloaded save is not null');
  if (!reloaded) return;
  const reloadedRing = reloaded.rings.find((r) => r.id === 'tourism-test-ring');
  assert(!!reloadedRing, 'the tourist-arcade ring round-trips');
  assert(
    reloadedRing!.levels.reduce((sum, l) => sum + l.guestCount, 0) === finalGuests,
    'guestCount round-trips through SQLite (stored inside levels_json)'
  );

  console.log('\nAll Phase 9 tourism checks passed.');
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
