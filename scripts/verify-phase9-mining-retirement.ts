// space-station-mining-operations.md sections 5 and 7: transport wear/
// retirement (+ the sell mechanism it depends on) and the Transportation
// Director's morning-meeting briefing. Both were long-standing gaps in an
// otherwise-built Mining Operations tab, not part of the earlier Luna/Belt
// craft-type split. Runs against node:sqlite via nodeSqliteDriver.ts.
import { unlinkSync, existsSync } from 'node:fs';
import { openNodeSqliteDb } from '../data/sqlite/nodeSqliteDriver';
import { createNewGame } from '../engine/newGame';
import { runWeeklyTick } from '../engine/tick';
import {
  dispatchShip,
  buyMiningCraft,
  sellMiningCraft,
  buildTransportationDirectorBriefing,
  WEAR_THRESHOLD_LOOPS,
  MAX_TRANSPORTS_BY_DIFFICULTY,
  computeMiningCraftSellValue,
  AGE_WEEKS_PER_CYCLE,
  CONDITION_LOSS_PER_CYCLE,
  MINING_CRAFT_PRICE,
} from '../engine/mining';
import { buyEquipment } from '../engine/purchasing';
import { getInventoryQuantity } from '../engine/inventory';
import { persistSaveGame, loadSaveGame } from '../data/saveGame';
import type { SaveGame, Ship } from '../types';

const DB_PATH = './scripts/.verify-phase9-mining-retirement.sqlite';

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

  console.log('--- New game (moderate) ---');
  let save: SaveGame = createNewGame({
    stationName: 'Retirement Test',
    stationDirectorName: 'Osei',
    factionAffiliation: 'lunan',
    difficulty: 'moderate',
    gameStartDate: '2101-01-01',
  });

  console.log('\n--- A craft one loop short of the wear threshold returns to docked, not worn ---');
  const threshold = WEAR_THRESHOLD_LOOPS.moderate;
  const lunaCraft = save.ships.find((s) => s.type === 'luna-mining-craft' && s.status === 'docked')!;
  save = {
    ...save,
    ships: save.ships.map((s) => (s.id === lunaCraft.id ? { ...s, commerceLoopsCompleted: threshold - 2 } : s)),
  };
  const buyWater = buyEquipment(save, 'propellant-tank-water', 0, 2);
  assert(buyWater.error === null, 'buying water propellant succeeds');
  save = buyWater.save;
  const dispatch1 = dispatchShip(save, lunaCraft.id);
  assert(dispatch1.error === null, 'dispatch succeeds');
  save = dispatch1.save;
  for (let week = 0; week < 7; week++) save = runWeeklyTick(save);
  const afterFirstLoop = save.ships.find((s) => s.id === lunaCraft.id)!;
  assert(afterFirstLoop.status === 'docked', 'a craft one loop short of the threshold returns to docked, not worn');
  assert(afterFirstLoop.commerceLoopsCompleted === threshold - 1, 'commerceLoopsCompleted is exactly threshold - 1');
  assert(
    afterFirstLoop.age === AGE_WEEKS_PER_CYCLE.luna,
    'space-station-addendum-mining-wear.md: a completed Luna cycle adds exactly AGE_WEEKS_PER_CYCLE.luna (3) weeks of age'
  );
  assert(
    Math.abs(afterFirstLoop.condition - (1 - CONDITION_LOSS_PER_CYCLE.luna)) < 1e-9,
    'a completed Luna cycle costs exactly CONDITION_LOSS_PER_CYCLE.luna (3%) condition'
  );

  console.log('\n--- The loop that reaches the wear threshold retires the craft instead ---');
  const buyWater2 = buyEquipment(save, 'propellant-tank-water', 0, 2);
  assert(buyWater2.error === null, 'buying water propellant for the second loop succeeds');
  save = buyWater2.save;
  const dispatch2 = dispatchShip(save, lunaCraft.id);
  assert(dispatch2.error === null, 'second dispatch succeeds');
  save = dispatch2.save;
  for (let week = 0; week < 7; week++) save = runWeeklyTick(save);
  const wornCraft = save.ships.find((s) => s.id === lunaCraft.id)!;
  assert(wornCraft.status === 'worn', 'the craft that just crossed the wear threshold is now worn, not docked');
  assert(wornCraft.commerceLoopsCompleted === threshold, 'commerceLoopsCompleted equals exactly the wear threshold');
  assert(wornCraft.age === AGE_WEEKS_PER_CYCLE.luna * 2, 'age accumulates across multiple completed cycles (2 × 3 weeks)');
  assert(
    Math.abs(wornCraft.condition - (1 - CONDITION_LOSS_PER_CYCLE.luna * 2)) < 1e-9,
    'condition loss accumulates across multiple completed cycles (2 × 3%)'
  );
  const retirementLog = save.stationLog.find((e) => e.relatedEntityId === lunaCraft.id && e.headline.includes('retirement'));
  assert(!!retirementLog, 'a station log entry announced the retirement');
  const saveWithWornCraft = save; // snapshot before the sale below removes the worn craft

  console.log('\n--- A worn craft cannot be dispatched again ---');
  const redispatch = dispatchShip(save, lunaCraft.id);
  assert(redispatch.error !== null, 'dispatching a worn craft is rejected');

  console.log('\n--- Selling a worn craft ---');
  const treasuryBeforeSale = save.station.treasury;
  const nonWornSaleAttempt = sellMiningCraft(save, save.ships.find((s) => s.status === 'docked')!.id);
  assert(nonWornSaleAttempt.error !== null, 'selling a non-worn craft is rejected');
  const expectedSellValue = computeMiningCraftSellValue(wornCraft);
  assert(
    expectedSellValue !== MINING_CRAFT_PRICE && expectedSellValue > 0 && expectedSellValue < MINING_CRAFT_PRICE,
    'space-station-addendum-mining-wear.md: sell value is a real fraction of purchase price, not the flat placeholder'
  );
  const saleResult = sellMiningCraft(save, lunaCraft.id);
  assert(saleResult.error === null, 'selling the worn craft succeeds');
  save = saleResult.save;
  assert(
    Math.abs(save.station.treasury - (treasuryBeforeSale + expectedSellValue)) < 0.01,
    'treasury increases by exactly purchase cost × condition_factor × age_factor, not a flat number'
  );
  assert(save.ships.find((s) => s.id === lunaCraft.id)!.status === 'sold', 'the sold craft is marked sold, not deleted');
  assert(
    save.budgetLedger.some((e) => e.category === 'mining-craft-sale' && Math.abs(e.amount - expectedSellValue) < 0.01),
    'a mining-craft-sale ledger entry was recorded'
  );
  const resaleAttempt = sellMiningCraft(save, lunaCraft.id);
  assert(resaleAttempt.error !== null, 'a sold craft cannot be sold again');

  console.log('\n--- space-station-addendum-mining-wear.md: a Belt ship wears roughly twice as fast per cycle as a Luna ship ---');
  assert(CONDITION_LOSS_PER_CYCLE.belt === CONDITION_LOSS_PER_CYCLE.luna * 2, 'documented 2:1 ratio between destinations (6% vs 3%)');
  let wearSave: SaveGame = {
    ...save,
    station: { ...save.station, treasury: 999_999_999_999 },
    stationInventory: [],
  };
  const buyBeltCraft = buyMiningCraft(wearSave, 'belt');
  assert(buyBeltCraft.error === null, 'buying a Belt craft for the wear-comparison check succeeds');
  wearSave = buyBeltCraft.save;
  const beltCraft = wearSave.ships.find((s) => s.type === 'belt-mining-craft' && s.status === 'docked')!;
  const buyLead = buyEquipment(wearSave, 'propellant-tank-lead208', 0, 2);
  assert(buyLead.error === null, 'buying lead-208 propellant for the Belt craft succeeds');
  wearSave = buyLead.save;
  const beltDispatch = dispatchShip(wearSave, beltCraft.id);
  assert(beltDispatch.error === null, 'Belt craft dispatch succeeds');
  wearSave = beltDispatch.save;
  // luna: 3 outbound + 1 mining + 3 inbound = 7 weeks; belt: 9 + 2 + 9 = 20 weeks.
  for (let week = 0; week < 20; week++) wearSave = runWeeklyTick(wearSave);
  const beltAfterOneLoop = wearSave.ships.find((s) => s.id === beltCraft.id)!;
  assert(beltAfterOneLoop.commerceLoopsCompleted === 1, 'the Belt craft completed exactly one loop in 20 weeks');
  assert(beltAfterOneLoop.age === AGE_WEEKS_PER_CYCLE.belt, 'a completed Belt cycle adds exactly AGE_WEEKS_PER_CYCLE.belt (12) weeks of age');
  assert(
    Math.abs(beltAfterOneLoop.condition - (1 - CONDITION_LOSS_PER_CYCLE.belt)) < 1e-9,
    'a completed Belt cycle costs exactly CONDITION_LOSS_PER_CYCLE.belt (6%) condition'
  );
  const lunaConditionLoss = 1 - afterFirstLoop.condition;
  const beltConditionLoss = 1 - beltAfterOneLoop.condition;
  assert(
    Math.abs(beltConditionLoss - lunaConditionLoss * 2) < 1e-9,
    'after one real loop each, the Belt craft lost roughly twice the condition of the Luna craft'
  );

  console.log('\n--- Max transports cap (moderate: 500) ---');
  const maxModerate = MAX_TRANSPORTS_BY_DIFFICULTY.moderate!;
  let capSave: SaveGame = save;
  const startingOwnedCount = capSave.ships.filter(
    (s) => (s.type === 'luna-mining-craft' || s.type === 'belt-mining-craft') && s.status !== 'sold'
  ).length;
  capSave = { ...capSave, station: { ...capSave.station, treasury: 999_999_999_999 } };
  for (let i = startingOwnedCount; i < maxModerate; i++) {
    const result = buyMiningCraft(capSave, 'luna');
    assert(result.error === null, `buying craft ${i + 1}/${maxModerate} succeeds while under the cap`);
    capSave = result.save;
  }
  const overCapResult = buyMiningCraft(capSave, 'luna');
  assert(overCapResult.error !== null, `the ${maxModerate + 1}th purchase is blocked at the moderate-difficulty cap`);

  console.log('\n--- Easy difficulty has no cap ---');
  let easySave: SaveGame = createNewGame({
    stationName: 'Uncapped',
    stationDirectorName: 'Marchetti',
    factionAffiliation: 'lunan',
    difficulty: 'easy',
    gameStartDate: '2101-01-01',
  });
  easySave = { ...easySave, station: { ...easySave.station, treasury: 999_999_999_999 } };
  for (let i = 0; i < 50; i++) {
    const result = buyMiningCraft(easySave, 'belt');
    assert(result.error === null, `easy difficulty purchase ${i + 1}/50 is never blocked by a cap`);
    easySave = result.save;
  }

  console.log('\n--- Restricted spending still blocks mining craft purchases even under the cap ---');
  const brokeSave: SaveGame = { ...save, station: { ...save.station, treasury: -1_000_000 } };
  assert(buyMiningCraft(brokeSave, 'luna').error !== null, 'purchase blocked while treasury is negative');

  console.log('\n--- Transportation Director briefing ---');
  const briefingSave = save;
  const briefing = buildTransportationDirectorBriefing(briefingSave.ships, briefingSave.stationInventory);
  assert(briefing.length >= 1, 'the briefing always includes at least the base status line');
  assert(briefing[0].startsWith('Station Director, we currently have'), 'the base line matches the documented template opening');
  const wornBriefing = buildTransportationDirectorBriefing(saveWithWornCraft.ships, saveWithWornCraft.stationInventory);
  assert(wornBriefing.some((line) => line.includes('retirement threshold')), 'the worn-craft line appears while a worn (unsold) craft exists');
  assert(!briefing.some((line) => line.includes('retirement threshold')), 'the worn-craft line disappears once that craft has been sold');

  console.log('\n--- Briefing flags a fuel shortage only when docked craft outnumber available propellant ---');
  const dockedLuna = briefingSave.ships.filter((s) => s.type === 'luna-mining-craft' && s.status === 'docked');
  assert(dockedLuna.length > 0, 'at least one Luna craft is docked in this save (setup assumption for this check)');
  const noFuelSave: SaveGame = { ...briefingSave, stationInventory: [] };
  const shortageBriefing = buildTransportationDirectorBriefing(noFuelSave.ships, noFuelSave.stationInventory);
  assert(shortageBriefing.some((line) => line.includes('Fuel reserves are low')), 'a fuel-shortage line appears with zero propellant on hand');

  const plentyFuelSave: SaveGame = {
    ...briefingSave,
    stationInventory: [
      ...briefingSave.stationInventory,
      {
        id: 'plenty-water',
        category: 'equipment' as const,
        itemType: 'propellant-tank-water',
        acquiredDate: briefingSave.station.currentDate,
        condition: 1,
        purchaseCost: 0,
        currentSellValue: 0,
        isListed: false,
        notes: '',
        quantity: 999,
      },
      {
        id: 'plenty-lead',
        category: 'equipment' as const,
        itemType: 'propellant-tank-lead208',
        acquiredDate: briefingSave.station.currentDate,
        condition: 1,
        purchaseCost: 0,
        currentSellValue: 0,
        isListed: false,
        notes: '',
        quantity: 999,
      },
    ],
  };
  const noShortageBriefing = buildTransportationDirectorBriefing(plentyFuelSave.ships, plentyFuelSave.stationInventory);
  assert(!noShortageBriefing.some((line) => line.includes('Fuel reserves are low')), 'no fuel-shortage line appears with ample propellant on hand');

  console.log('\n--- Persisting and reloading worn/sold status through SQLite ---');
  const db = await openNodeSqliteDb(DB_PATH);
  await persistSaveGame(db, save);
  const reloaded = await loadSaveGame(db);
  assert(reloaded !== null, 'reloaded save is not null');
  if (!reloaded) return;
  const reloadedSoldShip = reloaded.ships.find((s) => s.id === lunaCraft.id);
  assert(reloadedSoldShip?.status === 'sold', "the sold craft's status round-trips through SQLite");

  console.log('\nAll Phase 9 mining-retirement checks passed.');
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
