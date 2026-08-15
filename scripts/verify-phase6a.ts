// Phase 6a checkpoint: proves equipment purchasing (set vs random display
// modes, affordability blocking, station-worth math) and labor
// renegotiation (biweekly payroll accrual, raise effect) all work. Runs
// against node:sqlite via nodeSqliteDriver.ts. Not part of the app bundle.
import { unlinkSync, existsSync } from 'node:fs';
import { openNodeSqliteDb } from '../data/sqlite/nodeSqliteDriver';
import { createNewGame } from '../engine/newGame';
import { runWeeklyTick } from '../engine/tick';
import { buyEquipment, buyAiLogistics } from '../engine/purchasing';
import { offerRaise, computeBiweeklyPayroll, getTotalCrewCount, isPayday, isUnionNegotiationActive } from '../engine/payroll';
import { EQUIPMENT_CATALOG, AI_LOGISTICS_TIERS } from '../engine/equipmentCatalog';
import { persistSaveGame, loadSaveGame } from '../data/saveGame';
import type { SaveGame } from '../types';

const DB_PATH = './scripts/.verify-phase6a.sqlite';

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

  assert(save.station.wageMultiplier === 1, 'wage multiplier starts at 1.0');

  console.log('\n--- Catalog validation (space-station-phase6a-fix-medical-itserver.md) ---');
  assert(
    !EQUIPMENT_CATALOG.some((e) => e.slug === 'medical-equipment'),
    'the retired medical-equipment slug does not appear in the catalog'
  );
  assert(
    !EQUIPMENT_CATALOG.some((e) => e.slug === 'it-server-hardware'),
    'the retired it-server-hardware slug does not appear in the catalog'
  );
  const medicalSuppliesSet = EQUIPMENT_CATALOG.find((e) => e.slug === 'medical-supplies-set');
  assert(!!medicalSuppliesSet, 'medical-supplies-set is present in the catalog');
  assert(medicalSuppliesSet!.displayMode === 'set', 'medical-supplies-set is a browsable set, not random');
  assert(medicalSuppliesSet!.unitPrice === 280_000, 'medical-supplies-set price is $280,000 per economics.md section 11');
  assert(medicalSuppliesSet!.variantCount === 4, 'medical-supplies-set has 4 variants, matching the delivered art');
  const itServerSet = EQUIPMENT_CATALOG.find((e) => e.slug === 'it-server-set');
  assert(!!itServerSet && itServerSet.displayMode === 'set', 'it-server-set remains the sole IT-server purchase entry');

  console.log('\n--- Buying a "set" item (farming-equipment, variant index 2) ---');
  const farming = EQUIPMENT_CATALOG.find((e) => e.slug === 'farming-equipment')!;
  assert(farming.displayMode === 'set' && farming.variantCount === 4, 'farming-equipment is a 4-variant set');
  const treasuryBefore = save.station.treasury;
  // Phase 1 seeds 3 comic flavor items (doughnut machine, etc.) at game
  // start, so station worth isn't just treasury even before this purchase.
  const worthBefore = treasuryBefore + save.stationInventory.reduce((s, i) => s + i.currentSellValue, 0);
  const buyResult = buyEquipment(save, 'farming-equipment', 2, 1);
  assert(buyResult.error === null, 'buying a valid set item succeeds');
  save = buyResult.save;
  assert(save.station.treasury === treasuryBefore - farming.unitPrice, 'treasury dropped by exactly the unit price');
  const purchasedItem = save.stationInventory.find((i) => i.itemType === 'farming-equipment');
  assert(!!purchasedItem, 'the item was added to station inventory');
  assert(purchasedItem!.purchaseCost === farming.unitPrice, 'inventory item purchaseCost matches the price paid');

  const worthAfter = save.station.treasury + save.stationInventory.reduce((s, i) => s + i.currentSellValue, 0);
  const expectedWorthDrop = farming.unitPrice * 0.15; // the 85%-of-cost sell-value convention
  assert(
    Math.abs(worthBefore - worthAfter - expectedWorthDrop) < 0.01,
    "station worth drops only by the small purchase-to-sell-value haircut, not the full price (buying converts cash to an asset of roughly equal value)"
  );

  console.log('\n--- Buying a "random" item (fuel-canister) ---');
  const fuel = EQUIPMENT_CATALOG.find((e) => e.slug === 'fuel-canister')!;
  assert(fuel.displayMode === 'random' && fuel.variantCount === 1, 'fuel-canister is a single-variant random item');
  const treasuryBeforeFuel = save.station.treasury;
  const fuelResult = buyEquipment(save, 'fuel-canister', 0, 1);
  assert(fuelResult.error === null, 'buying a valid random item succeeds');
  save = fuelResult.save;
  assert(save.station.treasury === treasuryBeforeFuel - fuel.unitPrice, 'treasury dropped by the fuel canister price');

  console.log('\n--- Affordability blocking ---');
  const broke: SaveGame = { ...save, station: { ...save.station, treasury: 100 } };
  const unaffordable = buyEquipment(broke, 'small-craft-bay', 0, 1);
  assert(unaffordable.error !== null, 'buying something unaffordable is blocked');
  assert(unaffordable.save.station.treasury === 100, 'treasury is unchanged after a blocked purchase');

  console.log('\n--- AI logistics tiered purchase ---');
  const tier = AI_LOGISTICS_TIERS.find((t) => t.weeks === 4)!;
  const treasuryBeforeAi = save.station.treasury;
  const aiResult = buyAiLogistics(save, 4);
  assert(aiResult.error === null, 'buying a 4-week AI logistics tier succeeds');
  save = aiResult.save;
  assert(save.station.treasury === treasuryBeforeAi - tier.price, 'treasury dropped by exactly the 4-week tier price');

  console.log('\n--- Biweekly payroll ---');
  let ticksRun = 0;
  const treasuryBeforePayroll = save.station.treasury;
  const ledgerLengthBeforePayroll = save.budgetLedger.length;
  while (!isPayday(save.station.foundedDate, save.station.currentDate) || ticksRun === 0) {
    save = runWeeklyTick(save);
    ticksRun++;
  }
  assert(ticksRun === 2, 'the first payday lands exactly 2 ticks after game start');
  const payrollEntry = save.budgetLedger.find((e) => e.category === 'crew-payroll');
  assert(!!payrollEntry, 'a crew-payroll ledger entry was recorded on payday');
  const expectedPayroll = computeBiweeklyPayroll(getTotalCrewCount(save), 1, 1);
  assert(Math.abs(payrollEntry!.amount - expectedPayroll) < 0.01, 'payroll amount matches totalCrew × base rate × 2 weeks');
  // Phase 6b seeds a starting mining fleet, so these 2 ticks can also carry
  // ship opex and (occasionally) mining income — check the ledger's net
  // delta rather than assuming treasury always decreases.
  const payrollTickEntries = save.budgetLedger.slice(ledgerLengthBeforePayroll);
  const payrollExpenseTotal = payrollTickEntries.filter((e) => e.direction === 'expense').reduce((s, e) => s + e.amount, 0);
  const payrollIncomeTotal = payrollTickEntries.filter((e) => e.direction === 'income').reduce((s, e) => s + e.amount, 0);
  assert(
    Math.abs(save.station.treasury - (treasuryBeforePayroll - payrollExpenseTotal + payrollIncomeTotal)) < 0.01,
    'treasury change across the payday ticks matches the net of recorded ledger entries'
  );

  console.log('\n--- Labor renegotiation: only available while a union negotiation is active ---');
  console.log('--- (space-station: union negotiations open roughly once a year, not on demand, per direct user request) ---');
  assert(!isUnionNegotiationActive(save.station), 'a fresh game has no union negotiation active yet (only a couple of ticks in)');
  const tooEarlyRaise = offerRaise(save, 10);
  assert(tooEarlyRaise.error !== null, 'offering a raise fails while no negotiation is active');
  assert(save.station.wageMultiplier === tooEarlyRaise.save.station.wageMultiplier, 'the wage multiplier is unchanged after a rejected raise offer');

  // Force the negotiation window open the same way other addendum tests
  // force preconditions directly, rather than running 52 real ticks.
  save = { ...save, station: { ...save.station, nextUnionNegotiationDate: '1970-01-01' } };
  assert(isUnionNegotiationActive(save.station), 'the negotiation is active once nextUnionNegotiationDate has passed');

  const raiseResult = offerRaise(save, 10);
  assert(raiseResult.error === null, 'offering a 10% raise succeeds while a negotiation is active');
  save = raiseResult.save;
  assert(Math.abs(save.station.wageMultiplier - 1.1) < 0.0001, 'wage multiplier increased to 1.10 after a 10% raise');
  const payrollAfterRaise = computeBiweeklyPayroll(getTotalCrewCount(save), save.station.wageMultiplier, save.station.inflationIndex);
  const payrollBeforeRaise = computeBiweeklyPayroll(getTotalCrewCount(save), 1, save.station.inflationIndex);
  assert(payrollAfterRaise > payrollBeforeRaise, 'the raise visibly increases the computed payroll expense');
  assert(!isUnionNegotiationActive(save.station), 'taking the offer closes the negotiation again immediately');
  assert(
    save.station.nextUnionNegotiationDate > save.station.currentDate,
    'the next negotiation is scheduled for the future (roughly a year out) after this one is used'
  );

  console.log('\n--- Persisting and reloading through SQLite ---');
  const db = await openNodeSqliteDb(DB_PATH);
  await persistSaveGame(db, save);
  const reloaded = await loadSaveGame(db);
  assert(reloaded !== null, 'reloaded save is not null');
  if (!reloaded) return;
  assert(Math.abs(reloaded.station.wageMultiplier - 1.1) < 0.0001, 'wage multiplier round-trips through SQLite');
  assert(reloaded.station.nextUnionNegotiationDate === save.station.nextUnionNegotiationDate, 'nextUnionNegotiationDate round-trips through SQLite');
  assert(reloaded.stationInventory.length === save.stationInventory.length, 'all purchased inventory items round-trip');

  console.log('\nAll Phase 6a checks passed.');
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
