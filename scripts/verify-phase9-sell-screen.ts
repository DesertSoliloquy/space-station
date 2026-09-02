// space-station-fix-expand-sell-screen.md — the general Sell screen:
// navigation (a real reachable tab, not dead code) and the expanded item
// pool beyond worn mining craft, using economics.md section 14's real
// purchase-price × condition_factor × age_factor formula throughout, with
// "staff meeting approval required before selling" (a pending
// morning-meeting task, not an immediate sale). Runs against node:sqlite
// via nodeSqliteDriver.ts.
import { unlinkSync, existsSync } from 'node:fs';
import { openNodeSqliteDb } from '../data/sqlite/nodeSqliteDriver';
import { createNewGame } from '../engine/newGame';
import { isMiningShipType } from '../engine/mining';
import { runWeeklyTick } from '../engine/tick';
import { approveTask, rejectTask } from '../engine/morningMeeting';
import { listItemForSale } from '../engine/sales';
import { computeMiningCraftSellValue, MINING_CRAFT_PRICE } from '../engine/mining';
import { computeSellValue, SELL_CONDITION_FACTOR_MIN, SELL_CONDITION_FACTOR_MAX, SELL_AGE_FACTOR_MIN } from '../engine/economy';
import { computeStationInventoryItemSellValue, isSellableItemType, SELLABLE_ITEM_LABELS } from '../engine/inventory';
import { persistSaveGame, loadSaveGame } from '../data/saveGame';
import type { SaveGame, StationInventoryItem } from '../types';

const DB_PATH = './scripts/.verify-phase9-sell-screen.sqlite';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    console.error(`FAIL: ${message}`);
    process.exitCode = 1;
    throw new Error(message);
  }
  console.log(`OK:   ${message}`);
}

function makeSellableItem(overrides: Partial<StationInventoryItem>): StationInventoryItem {
  return {
    id: 'test-item-1',
    category: 'equipment',
    itemType: 'battery-pack',
    acquiredDate: '2101-01-01',
    condition: 1,
    purchaseCost: 3_800_000,
    currentSellValue: 3_800_000 * 0.85,
    isListed: false,
    notes: '',
    quantity: 1,
    ...overrides,
  };
}

async function main() {
  if (existsSync(DB_PATH)) unlinkSync(DB_PATH);

  let save: SaveGame = createNewGame({
    stationName: 'Sell Screen Test',
    stationDirectorName: 'Odom',
    factionAffiliation: 'earthling-us',
    difficulty: 'moderate',
    gameStartDate: '2101-01-01',
  });

  console.log('--- The shared sell-price formula (economics.md section 14) ---');
  assert(
    Math.abs(computeSellValue(1_000_000, 1, 0) - 1_000_000 * SELL_CONDITION_FACTOR_MAX) < 1e-6,
    'brand-new (condition 1, age 0) hits the condition_factor ceiling (0.85) and no age decay'
  );
  assert(
    Math.abs(computeSellValue(1_000_000, 0, 0) - 1_000_000 * SELL_CONDITION_FACTOR_MIN) < 1e-6,
    'fully worn (condition 0) hits the condition_factor floor (0.15)'
  );
  assert(
    Math.abs(computeSellValue(1_000_000, 1, 100_000) - 1_000_000 * SELL_CONDITION_FACTOR_MAX * SELL_AGE_FACTOR_MIN) < 1e-6,
    'an extremely old item floors at the age_factor minimum (0.4) rather than continuing to decay'
  );

  console.log('\n--- Mining craft sell value is unchanged after the shared-formula refactor ---');
  const freshMiningCraft = { ...save.ships.find((s) => isMiningShipType(s.type))!, condition: 1, age: 0 };
  const freshShipSellValue = computeMiningCraftSellValue(freshMiningCraft);
  assert(
    Math.abs(freshShipSellValue - MINING_CRAFT_PRICE * SELL_CONDITION_FACTOR_MAX) < 1e-6,
    'computeMiningCraftSellValue still applies condition_factor 0.85 for a brand-new (age 0) craft'
  );

  console.log('\n--- Sellable item pool: economics.md section 14 categories that actually exist as ownable items ---');
  const expectedSellable = [
    'alien-energy-pod',
    'battery-pack',
    'doughnut-machine',
    'pizza-oven',
    'nonfunctional-refrigeration-module',
    'farming-equipment',
    'it-server-set',
    'security-equipment',
    'repair-parts-package',
    'construction-materials-package',
    'regolith-shielding-shipment',
  ];
  for (const itemType of expectedSellable) {
    assert(isSellableItemType(itemType), `${itemType} is a recognized sellable item type`);
    assert(!!SELLABLE_ITEM_LABELS[itemType], `${itemType} has a display label`);
  }
  for (const notSellable of ['food-water', 'fuel-canister', 'generator-fuel', 'propellant-tank-water', 'medical-supplies-set']) {
    assert(!isSellableItemType(notSellable), `${notSellable} (an operational consumable) is deliberately not sellable`);
  }

  console.log('\n--- listItemForSale: creates a pending task rather than selling immediately ---');
  const item = makeSellableItem({ acquiredDate: save.station.currentDate });
  save = { ...save, stationInventory: [...save.stationInventory, item] };
  const treasuryBeforeListing = save.station.treasury;

  const listResult = listItemForSale(save, item.id);
  assert(listResult.error === null, 'listing a sellable, unlisted item succeeds');
  assert(listResult.save.station.treasury === treasuryBeforeListing, 'listing for sale does not touch the treasury by itself');
  const listedItem = listResult.save.stationInventory.find((i) => i.id === item.id)!;
  assert(listedItem.isListed === true, 'the item is flagged isListed after being put up for sale');
  assert(listedItem.quantity === 1, 'the item is NOT removed from inventory just from listing — only a completed sale removes it');
  const pendingTask = listResult.save.morningMeetingTasks.find((t) => t.relatedEntityId === item.id)!;
  assert(!!pendingTask, 'a morning-meeting task was created for the listing');
  assert(pendingTask.source === 'equipment-sale', "the task's source is 'equipment-sale'");
  assert(pendingTask.status === 'pending', 'the task starts pending, awaiting approval');
  const expectedSellValue = computeStationInventoryItemSellValue(item, save.station.currentDate);
  assert(Math.abs(pendingTask.cost - -expectedSellValue) < 0.01, "the task's cost is negative the real formula-based sell value (approving grants money)");

  console.log('\n--- A second listing attempt on the same item is rejected ---');
  const doubleListResult = listItemForSale(listResult.save, item.id);
  assert(doubleListResult.error !== null, 'an already-listed item cannot be listed again');

  console.log('\n--- A non-sellable item type is rejected ---');
  const foodWaterItem = save.stationInventory.find((i) => i.itemType === 'food-water')!;
  const badListResult = listItemForSale(save, foodWaterItem.id);
  assert(badListResult.error !== null, 'listing food-water (not in the sellable pool) is rejected');

  console.log('\n--- Approving the sale: treasury credited, item removed, station log entry recorded ---');
  save = listResult.save;
  const treasuryBeforeApproval = save.station.treasury;
  const approveResult = approveTask(save, pendingTask.id);
  assert(approveResult.error === null, 'approving the equipment-sale task succeeds');
  assert(
    Math.abs(approveResult.save.station.treasury - (treasuryBeforeApproval + expectedSellValue)) < 0.01,
    'treasury increases by exactly the formula-based sell value on approval'
  );
  const soldItem = approveResult.save.stationInventory.find((i) => i.id === item.id)!;
  assert(soldItem.quantity === 0, 'the sold item is zeroed out (not deleted) on approval, same convention as consumeInventoryQuantity');
  assert(soldItem.isListed === false, 'isListed clears once the sale actually completes');
  const saleLogEntry = approveResult.save.stationLog.find((e) => e.category === 'equipment-sale' && e.relatedEntityId === item.id);
  assert(!!saleLogEntry, 'a station log entry records the completed sale');

  console.log('\n--- Rejecting a sale listing: item stays on hand, can be re-listed ---');
  const item2 = makeSellableItem({ id: 'test-item-2', itemType: 'farming-equipment', acquiredDate: save.station.currentDate });
  let rejectFlowSave: SaveGame = { ...save, stationInventory: [...save.stationInventory, item2] };
  const listResult2 = listItemForSale(rejectFlowSave, item2.id);
  assert(listResult2.error === null, 'listing the second item succeeds');
  rejectFlowSave = listResult2.save;
  const task2 = rejectFlowSave.morningMeetingTasks.find((t) => t.relatedEntityId === item2.id)!;
  const treasuryBeforeReject = rejectFlowSave.station.treasury;
  const rejectResult = rejectTask(rejectFlowSave, task2.id);
  assert(rejectResult.error === null, 'rejecting the sale listing succeeds');
  assert(rejectResult.save.station.treasury === treasuryBeforeReject, 'rejecting a sale listing has no treasury effect');
  const unlistedItem = rejectResult.save.stationInventory.find((i) => i.id === item2.id)!;
  assert(unlistedItem.quantity === 1, 'the item remains on hand (not sold) after rejection');
  assert(unlistedItem.isListed === false, 'isListed clears on rejection, so the item can be listed again');
  const relistResult = listItemForSale(rejectResult.save, item2.id);
  assert(relistResult.error === null, 'a rejected item can be listed for sale again');

  console.log('\n--- Sell value changes with real elapsed game time (age_factor), not just condition ---');
  const item3 = makeSellableItem({ id: 'test-item-3', itemType: 'security-equipment', acquiredDate: save.station.currentDate });
  const freshValue = computeStationInventoryItemSellValue(item3, save.station.currentDate);
  let agedSave: SaveGame = save;
  for (let i = 0; i < 60; i++) agedSave = runWeeklyTick(agedSave); // 60 real weeks later
  const agedValue = computeStationInventoryItemSellValue(item3, agedSave.station.currentDate);
  assert(agedValue < freshValue, 'the same item is worth less to sell after 60 weeks of real elapsed game time');

  console.log('\n--- Persisting and reloading through SQLite ---');
  const db = await openNodeSqliteDb(DB_PATH);
  await persistSaveGame(db, approveResult.save);
  const reloaded = await loadSaveGame(db);
  assert(reloaded !== null, 'reloaded save is not null');
  if (!reloaded) return;
  const reloadedSoldItem = reloaded.stationInventory.find((i) => i.id === item.id);
  assert(reloadedSoldItem?.quantity === 0, "the sold item's zeroed-out quantity round-trips through SQLite");
  assert(reloadedSoldItem?.isListed === false, "the sold item's isListed round-trips as false");
  assert(
    reloaded.stationLog.some((e) => e.category === 'equipment-sale'),
    'the equipment-sale station log entry round-trips through SQLite'
  );
  const reloadedTask = reloaded.morningMeetingTasks.find((t) => t.relatedEntityId === item.id);
  assert(reloadedTask?.source === 'equipment-sale', "the completed sale task's source round-trips through SQLite");
  assert(reloadedTask?.status === 'approved', "the completed sale task's status round-trips through SQLite");

  console.log('\nAll Phase 9 sell-screen checks passed.');
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
