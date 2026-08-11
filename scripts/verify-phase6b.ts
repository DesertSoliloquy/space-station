// Phase 6b checkpoint: mining commerce loop, destination-locked propellant
// (per the phase6b addendum), mineral market drift, and cargo sale on
// arrival. Runs against node:sqlite via nodeSqliteDriver.ts.
import { unlinkSync, existsSync } from 'node:fs';
import { openNodeSqliteDb } from '../data/sqlite/nodeSqliteDriver';
import { createNewGame } from '../engine/newGame';
import { runWeeklyTick } from '../engine/tick';
import { buyEquipment } from '../engine/purchasing';
import { dispatchShip, LOOP_DURATIONS } from '../engine/mining';
import { getInventoryQuantity } from '../engine/inventory';
import { persistSaveGame, loadSaveGame } from '../data/saveGame';
import type { SaveGame } from '../types';

const DB_PATH = './scripts/.verify-phase6b.sqlite';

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

  console.log('\n--- Starting fleet seeded per mining-operations.md section 6 (moderate) ---');
  const miningShips = save.ships.filter((s) => s.type === 'mining');
  assert(miningShips.length === 10, 'moderate difficulty seeds 10 mining transports total');
  assert(miningShips.filter((s) => s.status === 'docked').length === 4, '4 docked at game start');
  assert(miningShips.filter((s) => s.status === 'outbound-luna').length === 2, '2 outbound-luna at game start');
  assert(miningShips.filter((s) => s.status === 'outbound-belt').length === 1, '1 outbound-belt at game start');
  assert(miningShips.filter((s) => s.status === 'inbound-luna').length === 2, '2 inbound-luna at game start');
  assert(miningShips.filter((s) => s.status === 'inbound-belt').length === 1, '1 inbound-belt at game start');
  const inboundLuna = miningShips.filter((s) => s.status === 'inbound-luna');
  assert(
    inboundLuna.every((s) => s.weeksUntilArrival !== null && s.weeksUntilArrival >= 1 && s.weeksUntilArrival <= LOOP_DURATIONS.luna.inbound),
    'inbound-luna transports start at a random point along the return journey (1..inbound duration)'
  );
  assert(
    inboundLuna.every((s) => s.actualCargoValue !== null && s.actualCargoValue > 0),
    'inbound transports already carry a real (locked-in) cargo value'
  );

  console.log('\n--- Mineral market seeded ---');
  assert(save.mineralMarket.length === 8, 'all 8 mineral types are seeded');
  assert(save.mineralMarket.every((m) => m.currentPrice === 1), 'every mineral starts at baseline price 1.0');

  console.log('\n--- Dispatch blocked without propellant (addendum stop-fix trigger) ---');
  const dockedShip = save.ships.find((s) => s.type === 'mining' && s.status === 'docked')!;
  const waterBefore = getInventoryQuantity(save.stationInventory, 'propellant-tank-water');
  assert(waterBefore === 0, 'no water tanks in stock at game start');
  const blockedLuna = dispatchShip(save, dockedShip.id, 'luna');
  assert(blockedLuna.error !== null, 'dispatching to Luna without water tanks is blocked');
  assert(blockedLuna.error!.includes('water'), 'the block message names the required type (water)');
  assert(blockedLuna.error!.includes('2'), 'the block message names the required quantity (2)');
  assert(
    getInventoryQuantity(blockedLuna.save.stationInventory, 'propellant-tank-water') === 0,
    'a blocked dispatch does not silently consume propellant'
  );
  assert(
    blockedLuna.save.ships.find((s) => s.id === dockedShip.id)!.status === 'docked',
    'a blocked dispatch leaves the ship docked, not launched'
  );

  console.log('\n--- Buying propellant, then dispatching to Luna ---');
  const buyWater = buyEquipment(save, 'propellant-tank-water', 0, 3);
  assert(buyWater.error === null, 'buying 3 water tanks succeeds');
  save = buyWater.save;
  assert(getInventoryQuantity(save.stationInventory, 'propellant-tank-water') === 3, '3 water tanks now in stock');

  const treasuryBeforeDispatch = save.station.treasury;
  const lunaDispatch = dispatchShip(save, dockedShip.id, 'luna');
  assert(lunaDispatch.error === null, 'dispatching to Luna now succeeds');
  save = lunaDispatch.save;
  assert(save.station.treasury === treasuryBeforeDispatch, 'dispatch itself does not touch the treasury (propellant, not cash, is consumed)');
  assert(
    getInventoryQuantity(save.stationInventory, 'propellant-tank-water') === 1,
    'exactly 2 water tanks were consumed by the Luna dispatch'
  );
  const dispatchedShip = save.ships.find((s) => s.id === dockedShip.id)!;
  assert(dispatchedShip.status === 'outbound-luna', 'ship transitioned to outbound-luna');
  assert(dispatchedShip.weeksUntilArrival === LOOP_DURATIONS.luna.outbound, 'weeksUntilArrival set to the Luna outbound duration');

  console.log('\n--- Belt dispatch requires lead-208, independently of water stock ---');
  const dockedShip2 = save.ships.find((s) => s.type === 'mining' && s.status === 'docked')!;
  const blockedBelt = dispatchShip(save, dockedShip2.id, 'belt');
  assert(blockedBelt.error !== null, 'Belt dispatch is blocked with 0 lead-208 tanks, even though water tanks are in stock');
  assert(blockedBelt.error!.includes('lead-208'), 'the block message names lead-208');
  const buyLead = buyEquipment(save, 'propellant-tank-lead208', 0, 2);
  assert(buyLead.error === null, 'buying 2 lead-208 tanks succeeds');
  save = buyLead.save;
  const beltDispatch = dispatchShip(save, dockedShip2.id, 'belt');
  assert(beltDispatch.error === null, 'Belt dispatch now succeeds');
  save = beltDispatch.save;
  assert(
    getInventoryQuantity(save.stationInventory, 'propellant-tank-lead208') === 0,
    'lead-208 stock depleted by the Belt dispatch'
  );
  assert(
    getInventoryQuantity(save.stationInventory, 'propellant-tank-water') === 1,
    'water tank stock untouched by the Belt dispatch — the two tank types track independently'
  );

  console.log('\n--- Full Luna commerce loop (7 weeks: outbound 3 + mining 1 + inbound 3) ---');
  const lunaShipId = dispatchedShip.id;
  const loopsBefore = save.ships.find((s) => s.id === lunaShipId)!.commerceLoopsCompleted;
  const lifetimeBefore = save.ships.find((s) => s.id === lunaShipId)!.lifetimeValueDelivered;
  const treasuryBeforeLoop = save.station.treasury;
  const ledgerLengthBeforeLoop = save.budgetLedger.length;
  const seenStatuses = new Set<string>();
  for (let week = 0; week < 7; week++) {
    save = runWeeklyTick(save);
    seenStatuses.add(save.ships.find((s) => s.id === lunaShipId)!.status);
  }
  const shipAfterLoop = save.ships.find((s) => s.id === lunaShipId)!;
  assert(seenStatuses.has('outbound-luna'), 'ship passed through outbound-luna');
  assert(seenStatuses.has('mining-luna'), 'ship passed through mining-luna');
  assert(seenStatuses.has('inbound-luna'), 'ship passed through inbound-luna');
  assert(shipAfterLoop.status === 'docked', 'ship is back to docked after exactly one full 7-week Luna loop');
  assert(shipAfterLoop.weeksUntilArrival === null, 'weeksUntilArrival cleared on arrival');
  assert(shipAfterLoop.estimatedCargoValue === null, 'estimatedCargoValue reset to null on arrival');
  assert(shipAfterLoop.commerceLoopsCompleted === loopsBefore + 1, 'commerceLoopsCompleted incremented by exactly 1');
  assert(shipAfterLoop.lifetimeValueDelivered > lifetimeBefore, 'lifetimeValueDelivered increased');
  // Phase 6a's suites addendum means a moderate-difficulty game also owns
  // a starting suite, whose maintenance/rental/vacancy swings are real but
  // unrelated to this specific ship's loop — so check the ledger's actual
  // net for the loop's ticks rather than assuming the cargo sale alone
  // must always outweigh every other system's activity in the same window.
  const loopEntries = save.budgetLedger.slice(ledgerLengthBeforeLoop);
  const loopExpenseTotal = loopEntries.filter((e) => e.direction === 'expense').reduce((s, e) => s + e.amount, 0);
  const loopIncomeTotal = loopEntries.filter((e) => e.direction === 'income').reduce((s, e) => s + e.amount, 0);
  assert(
    Math.abs(save.station.treasury - (treasuryBeforeLoop - loopExpenseTotal + loopIncomeTotal)) < 0.01,
    "treasury change across the loop's 7 ticks matches the net of recorded ledger entries"
  );
  const miningIncomeEntries = save.budgetLedger.filter((e) => e.category === 'mining-income');
  assert(miningIncomeEntries.length >= 1, 'a mining-income ledger entry was recorded');
  assert(
    miningIncomeEntries.some((e) => e.amount > 1_000_000),
    'the mining-income entry reflects a real cargo sale value, not a placeholder'
  );
  const arrivalLog = save.stationLog.find((e) => e.relatedEntityId === lunaShipId);
  assert(!!arrivalLog, 'a station log entry was recorded for the ship arrival');

  console.log('\n--- Ship weekly operating cost is a recurring treasury expense ---');
  const shipOpsEntries = save.budgetLedger.filter((e) => e.category === 'ship-operations');
  assert(shipOpsEntries.length === 7, 'a ship-operations expense entry was recorded every one of the 7 ticks');
  assert(shipOpsEntries.every((e) => e.amount > 0), 'ship operating expense is always positive with an active fleet');

  console.log('\n--- Mineral market drifts each tick ---');
  const pricesAfterLoop = save.mineralMarket.map((m) => m.currentPrice);
  assert(
    pricesAfterLoop.some((p) => p !== 1),
    'at least one mineral price has drifted away from the starting baseline after 7 ticks'
  );
  assert(
    save.mineralMarket.every((m) => m.priceHistory.length === 7),
    'each mineral accumulated one price-history point per tick'
  );

  console.log('\n--- Persisting and reloading through SQLite ---');
  const db = await openNodeSqliteDb(DB_PATH);
  await persistSaveGame(db, save);
  const reloaded = await loadSaveGame(db);
  assert(reloaded !== null, 'reloaded save is not null');
  if (!reloaded) return;
  assert(reloaded.ships.length === save.ships.length, 'all ships round-trip through SQLite');
  const reloadedLunaShip = reloaded.ships.find((s) => s.id === lunaShipId)!;
  assert(reloadedLunaShip.commerceLoopsCompleted === shipAfterLoop.commerceLoopsCompleted, 'commerceLoopsCompleted round-trips');
  assert(reloadedLunaShip.callsign === shipAfterLoop.callsign, 'callsign round-trips');
  assert(reloaded.mineralMarket.length === save.mineralMarket.length, 'mineral market rows round-trip');
  assert(
    getInventoryQuantity(reloaded.stationInventory, 'propellant-tank-water') ===
      getInventoryQuantity(save.stationInventory, 'propellant-tank-water'),
    'propellant tank quantity round-trips'
  );

  console.log('\nAll Phase 6b checks passed.');
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
