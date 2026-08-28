// space-station-addendum-docking-bay-capacity.md — a shared, station-wide
// docking limit (8 ships per docking-bay ring tier), waiting instead of
// lost/turned-away/forced, resolved by redispatching a docked ship or by
// the docking-bay expansion built to stand in for "a second docking bay"
// (rings are strictly one-per-slot/type, so a literal second bay isn't
// buildable — see the module doc comment in engine/dockingBay.ts).
// Runs against node:sqlite via nodeSqliteDriver.ts.
import { unlinkSync, existsSync } from 'node:fs';
import { openNodeSqliteDb } from '../data/sqlite/nodeSqliteDriver';
import { createNewGame } from '../engine/newGame';
import { advanceMiningFleet, dispatchShip, buyMiningCraft, MINING_CRAFT_PRICE } from '../engine/mining';
import { advanceVacationShips, dispatchVacation } from '../engine/vacations';
import {
  computeDockingBayCapacity,
  countDockedShips,
  promoteWaitingShips,
  expandDockingBay,
  findDockingBayRing,
  DOCKING_BAY_CAPACITY_PER_TIER,
  DOCKING_BAY_EXPANSION_COST,
} from '../engine/dockingBay';
import { computeWeeklyShipOperatingExpense, SHIP_WEEKLY_OPEX_DOCKED, SHIP_WEEKLY_OPEX_ACTIVE } from '../engine/economy';
import { buyEquipment } from '../engine/purchasing';
import { persistSaveGame, loadSaveGame } from '../data/saveGame';
import type { SaveGame, Ship, MorningMeetingTask } from '../types';

const DB_PATH = './scripts/.verify-phase9-docking-bay-capacity.sqlite';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    console.error(`FAIL: ${message}`);
    process.exitCode = 1;
    throw new Error(message);
  }
  console.log(`OK:   ${message}`);
}

function makeInboundLunaCraft(idInteger: number): Ship {
  return {
    id: `mining-craft-${idInteger}`,
    type: 'luna-mining-craft',
    status: 'inbound-luna',
    location: 'mining-route',
    weeksUntilArrival: 1,
    assignedCrewLeaderId: null,
    condition: 1,
    cargo: {},
    idInteger,
    callsign: `Test-${idInteger}`,
    commerceLoopsCompleted: 0,
    lifetimeValueDelivered: 0,
    firstLaunchDate: '2101-01-01',
    estimatedCargoValue: 8_000_000,
    actualCargoValue: 8_000_000,
    fuelConsumedTotal: 3,
    age: 0,
  };
}

async function main() {
  if (existsSync(DB_PATH)) unlinkSync(DB_PATH);

  console.log('--- New game: docking bay starts at tier 1, capacity 8 ---');
  let save: SaveGame = createNewGame({
    stationName: 'Docking Bay Test',
    stationDirectorName: 'Reyes',
    factionAffiliation: 'earthling-us',
    difficulty: 'moderate',
    gameStartDate: '2101-01-01',
  });
  const bay = findDockingBayRing(save.rings)!;
  assert(bay.tier === 1, 'the mandatory docking-bay ring starts at tier 1');
  assert(
    computeDockingBayCapacity(save.rings) === DOCKING_BAY_CAPACITY_PER_TIER,
    'starting capacity equals exactly DOCKING_BAY_CAPACITY_PER_TIER (8)'
  );

  console.log('\n--- 10 ships arriving at once exceed an 8-slot bay: 8 dock, 2 wait — none lost ---');
  const tenArrivingCraft: Ship[] = Array.from({ length: 10 }, (_, i) => makeInboundLunaCraft(i + 1));
  const capacityTick = advanceMiningFleet(tenArrivingCraft, save.mineralMarket, 'moderate', '2101-01-08', 0, 8);
  assert(capacityTick.ships.length === 10, 'no ship is deleted — all 10 are still present');
  const dockedAfterArrival = capacityTick.ships.filter((s) => s.status === 'docked');
  const waitingAfterArrival = capacityTick.ships.filter((s) => s.status === 'waiting-to-dock');
  assert(dockedAfterArrival.length === 8, 'exactly 8 ships docked (the capacity limit)');
  assert(waitingAfterArrival.length === 2, 'exactly 2 ships are waiting-to-dock, not lost or force-docked');
  assert(
    waitingAfterArrival.every((s) => s.status !== 'lost' && s.status !== 'sold'),
    'waiting ships are never marked lost or sold — this addendum destroys no ships'
  );
  const waitingLog = capacityTick.stationLogEntries.find((e) => e.headline.includes('holding for a docking slot'));
  assert(!!waitingLog, 'a station log entry announces a ship holding for a docking slot');

  console.log('\n--- Redispatching a docked ship frees a slot for a waiting one ---');
  let congestedSave: SaveGame = {
    ...save,
    ships: capacityTick.ships,
    stationInventory: [
      ...save.stationInventory,
      {
        id: 'water-for-redispatch',
        category: 'equipment' as const,
        itemType: 'propellant-tank-water',
        acquiredDate: save.station.currentDate,
        condition: 1,
        purchaseCost: 0,
        currentSellValue: 0,
        isListed: false,
        notes: '',
        quantity: 4,
      },
    ],
  };
  const someDockedShip = congestedSave.ships.find((s) => s.status === 'docked')!;
  const dispatchResult = dispatchShip(congestedSave, someDockedShip.id);
  assert(dispatchResult.error === null, 'redispatching a docked ship succeeds');
  congestedSave = dispatchResult.save;
  assert(
    congestedSave.ships.find((s) => s.id === someDockedShip.id)!.status === 'outbound-luna',
    'the redispatched ship is now outbound'
  );
  assert(
    congestedSave.ships.filter((s) => s.status === 'docked').length === 8,
    'docked count is back up to 8 — a waiting ship immediately took the freed slot'
  );
  assert(
    congestedSave.ships.filter((s) => s.status === 'waiting-to-dock').length === 1,
    'exactly one ship is still waiting (only one slot freed, only one promoted)'
  );

  console.log('\n--- Expanding the docking bay resolves the remaining bottleneck ---');
  const treasuryForExpansion = { ...congestedSave, station: { ...congestedSave.station, treasury: 999_999_999 } };
  const expandResult = expandDockingBay(treasuryForExpansion);
  assert(expandResult.error === null, 'expanding the docking bay succeeds with a healthy treasury');
  const expandedBay = findDockingBayRing(expandResult.save.rings)!;
  assert(expandedBay.tier === 2, 'the docking-bay ring is now tier 2');
  assert(
    computeDockingBayCapacity(expandResult.save.rings) === DOCKING_BAY_CAPACITY_PER_TIER * 2,
    'capacity doubled to 16 at tier 2'
  );
  assert(
    expandResult.save.ships.filter((s) => s.status === 'waiting-to-dock').length === 0,
    'the last waiting ship was promoted to docked immediately by the expansion'
  );
  assert(
    expandResult.save.station.treasury === treasuryForExpansion.station.treasury - DOCKING_BAY_EXPANSION_COST,
    'treasury dropped by exactly the expansion cost'
  );

  console.log('\n--- Restricted spending blocks the expansion ---');
  const brokeSave: SaveGame = { ...save, station: { ...save.station, treasury: -1_000_000 } };
  assert(expandDockingBay(brokeSave).error !== null, 'expansion is blocked while treasury is negative');

  console.log('\n--- Buying past the docking bay cap does not itself violate capacity (purchases start docked directly) ---');
  // A purchased craft is created straight into 'docked' (mining-operations.md
  // section 4a: "starts docked, ready to launch"), not funneled through the
  // arrival/capacity check — that check only governs ships returning from a
  // trip. This is a deliberate, documented scope boundary, not a gap:
  // confirming the behavior here so a future change doesn't silently break it
  // without a test noticing.
  const richSave: SaveGame = { ...save, station: { ...save.station, treasury: 999_999_999 } };
  const purchaseResult = buyMiningCraft(richSave, 'luna');
  assert(purchaseResult.error === null, `buying a mining craft succeeds (price $${MINING_CRAFT_PRICE.toLocaleString()})`);
  assert(
    purchaseResult.save.ships[purchaseResult.save.ships.length - 1].status === 'docked',
    'a freshly-purchased craft starts docked regardless of current bay occupancy'
  );

  console.log('\n--- The docking bay pool is shared across ship types (mining + vacation) ---');
  const leader = save.crewLeaders[0];
  const vacationTask: MorningMeetingTask = {
    id: 'vacation-task-capacity-test',
    title: 'test',
    description: 'test',
    cost: 0,
    timeframeWeeks: 1,
    createdDate: save.station.currentDate,
    status: 'pending',
    approvedDate: null,
    resolvedDate: null,
    source: 'vacation-earth',
    relatedEntityId: leader.id,
    rejectionConsequence: null,
  };
  const dispatched = dispatchVacation([], [leader], vacationTask, save.station.currentDate);
  let vacationShip = dispatched.ships[0];
  vacationShip = { ...vacationShip, weeksUntilArrival: 1 };
  // 8 unrelated mining craft already occupy the whole bay.
  const eightDockedMiningCraft: Ship[] = Array.from({ length: 8 }, (_, i) => ({
    ...makeInboundLunaCraft(100 + i),
    status: 'docked' as const,
    weeksUntilArrival: null,
  }));
  const sharedPoolTick = advanceVacationShips(
    [...eightDockedMiningCraft, vacationShip],
    dispatched.crewLeaders,
    '2101-02-01',
    8
  );
  const returnedVacationShip = sharedPoolTick.ships.find((s) => s.id === vacationShip.id)!;
  assert(
    returnedVacationShip.status === 'waiting-to-dock',
    'a returning vacation ship waits too when mining craft alone already fill the shared pool'
  );
  assert(
    sharedPoolTick.crewLeaders.find((l) => l.id === leader.id)!.status === 'active',
    "the leader is still restored to 'active' even though their ship is waiting, not docked — this addendum is about ships, not crew"
  );

  console.log('\n--- promoteWaitingShips is a safe no-op with no waiting ships or no free capacity ---');
  assert(promoteWaitingShips(save.ships, save.rings) !== undefined, 'promoteWaitingShips runs without error on a save with nothing waiting');
  const stillFullTick = promoteWaitingShips(capacityTick.ships, [{ ...bay, tier: 1 }, ...save.rings.filter((r) => r.id !== bay.id)]);
  assert(
    stillFullTick.filter((s) => s.status === 'waiting-to-dock').length === 2,
    'promoteWaitingShips changes nothing when capacity is still fully occupied'
  );

  console.log('\n--- Ship operating expense: a waiting ship costs the docked rate, not the active rate ---');
  const waitingShipForOpex: Ship = { ...makeInboundLunaCraft(500), status: 'waiting-to-dock', weeksUntilArrival: null };
  const opexForWaiting = computeWeeklyShipOperatingExpense([waitingShipForOpex]);
  assert(
    opexForWaiting === SHIP_WEEKLY_OPEX_DOCKED['luna-mining-craft'],
    'a waiting-to-dock ship is billed at the docked rate'
  );
  assert(opexForWaiting !== SHIP_WEEKLY_OPEX_ACTIVE['luna-mining-craft'], 'not the (higher) active rate');

  console.log('\n--- Default capacity (no argument) never queues ships — existing callers stay unaffected ---');
  const uncappedTick = advanceMiningFleet(tenArrivingCraft, save.mineralMarket, 'moderate', '2101-01-08');
  assert(
    uncappedTick.ships.every((s) => s.status === 'docked'),
    'without a capacity argument, all 10 simultaneous arrivals dock normally (default Infinity)'
  );

  console.log('\n--- Persisting and reloading a waiting-to-dock ship through SQLite ---');
  const finalSave: SaveGame = { ...save, ships: capacityTick.ships };
  const db = await openNodeSqliteDb(DB_PATH);
  await persistSaveGame(db, finalSave);
  const reloaded = await loadSaveGame(db);
  assert(reloaded !== null, 'reloaded save is not null');
  if (!reloaded) return;
  const reloadedWaiting = reloaded.ships.filter((s) => s.status === 'waiting-to-dock');
  assert(reloadedWaiting.length === 2, 'both waiting-to-dock ships round-trip through SQLite with their status intact');

  console.log('\nAll Phase 9 docking-bay-capacity checks passed.');
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
