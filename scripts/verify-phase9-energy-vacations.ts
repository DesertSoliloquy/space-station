// Phase 9 addendum: station energy (space-station-content-design.md Part 3)
// and Earth/Luna vacation approvals (Part 4.0), both folded in from the
// same doc in one pass. Runs against node:sqlite via nodeSqliteDriver.ts.
import { unlinkSync, existsSync } from 'node:fs';
import { openNodeSqliteDb } from '../data/sqlite/nodeSqliteDriver';
import { createNewGame } from '../engine/newGame';
import { approveTask, rejectTask } from '../engine/morningMeeting';
import {
  advanceEnergy,
  advanceRingHeat,
  computeEnergyDemand,
  deriveRingEnergyDemand,
  scaleIncomeByPenalty,
  buyPvArrayExpansion,
  buyLagrangeExpansion,
  buyGeneratorFuel,
  STARTING_PV_ARRAY_CAPACITY,
  STARTING_SOLAR_FILL_BY_DIFFICULTY,
  SHORTFALL_PENALTY_CAP,
  PV_ARRAY_EXPANSION_COST,
  PV_ARRAY_EXPANSION_EU,
  LAGRANGE_EXPANSION_COST,
  LAGRANGE_EXPANSION_EU,
  GENERATOR_FUEL_ENERGY_YIELD,
  GENERATOR_FUEL_UNIT_PRICE,
} from '../engine/energy';
import { deriveHeatGenerated } from '../engine/ringPhysics';
import { rollVacationRequest, dispatchVacation, advanceVacationingLeaders, VACATION_DURATION_WEEKS } from '../engine/vacations';
import { addWeeks } from '../engine/gameDate';
import { getInventoryQuantity } from '../engine/inventory';
import { buyEquipment } from '../engine/purchasing';
import { runWeeklyTick } from '../engine/tick';
import { persistSaveGame, loadSaveGame } from '../data/saveGame';
import type { SaveGame, MorningMeetingTask } from '../types';

const DB_PATH = './scripts/.verify-phase9-energy-vacations.sqlite';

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

  console.log('--- New game: starting station energy ---');
  let save: SaveGame = createNewGame({
    stationName: 'Energy Test',
    stationDirectorName: 'Okafor',
    factionAffiliation: 'earthling-us',
    difficulty: 'moderate',
    gameStartDate: '2101-01-01',
  });
  assert(save.stationEnergy.pvArrayCapacity === STARTING_PV_ARRAY_CAPACITY, 'starting PV capacity matches the documented constant');
  assert(save.stationEnergy.lagrangeCapacity === 0, 'no Lagrange utility owned at game start (purchasable only)');
  assert(
    save.stationEnergy.solarFillPercent === STARTING_SOLAR_FILL_BY_DIFFICULTY.moderate,
    'starting solar fill matches the moderate-difficulty figure'
  );
  assert(save.stationEnergy.shortfallPenaltyPercent === 0, 'no shortfall penalty at game start');

  console.log('\n--- Demand: matches the sum of active-ring demand plus a small ship-activity draw ---');
  const ringDemand = save.rings.filter((r) => r.status === 'active').length * deriveRingEnergyDemand();
  const activeShips = save.ships.filter((s) => s.status !== 'docked').length;
  const expectedDemand = ringDemand * (1 + 0.002 * activeShips);
  const actualDemand = computeEnergyDemand(save.rings, save.ships);
  assert(Math.abs(actualDemand - expectedDemand) < 0.001, 'computeEnergyDemand matches ring demand plus the small-craft draw proxy');

  console.log('\n--- space-station-addendum-energy-completion.md: Lagrange capacity alone (no PV, no pods, no fuel) reaches the station as supply ---');
  const lagrangeOnly: SaveGame = {
    ...save,
    stationEnergy: { ...save.stationEnergy, pvArrayCapacity: 0, lagrangeCapacity: 100_000 },
    stationInventory: [],
  };
  const lagrangeOnlyTick = advanceEnergy(lagrangeOnly.rings, lagrangeOnly.ships, lagrangeOnly.stationEnergy, lagrangeOnly.stationInventory, '2101-01-08');
  assert(
    lagrangeOnlyTick.supply >= 100_000,
    "Lagrange capacity alone (no PV/pods/fuel) covers demand — it is not just tracked with no effect on supply"
  );
  assert(lagrangeOnlyTick.penaltyPercent === 0, 'a large enough Lagrange-only supply avoids any shortfall penalty');

  console.log('\n--- space-station-addendum-energy-completion.md: generator fuel alone is actually burned and covers the gap ---');
  const fuelOnly: SaveGame = {
    ...save,
    stationEnergy: { ...save.stationEnergy, pvArrayCapacity: 0, lagrangeCapacity: 0 },
    stationInventory: [{ id: 'fuel-1', category: 'equipment', itemType: 'generator-fuel', acquiredDate: save.station.currentDate, condition: 1, purchaseCost: 0, currentSellValue: 0, isListed: false, notes: '', quantity: 10 }],
  };
  const fuelOnlyTick = advanceEnergy(fuelOnly.rings, fuelOnly.ships, fuelOnly.stationEnergy, fuelOnly.stationInventory, '2101-01-08');
  assert(fuelOnlyTick.supply > 0, 'generator fuel alone (no PV/Lagrange/pods) is drawn on and contributes real supply');
  assert(
    fuelOnlyTick.stationInventory.find((i) => i.itemType === 'generator-fuel')!.quantity < 10,
    'generator fuel inventory is actually consumed while covering the gap, not just tracked with no effect'
  );
  const expectedFuelUsed = fuelOnlyTick.demand / GENERATOR_FUEL_ENERGY_YIELD;
  assert(
    Math.abs((10 - fuelOnlyTick.stationInventory.find((i) => i.itemType === 'generator-fuel')!.quantity) - expectedFuelUsed) < 0.001,
    'fuel consumed matches demand ÷ GENERATOR_FUEL_ENERGY_YIELD (300 EU/tank per the addendum)'
  );

  console.log('\n--- space-station-addendum-energy-completion.md: ring heat now tracks real energy demand, not the old static $ opex figure ---');
  const nonTouristActiveRing = save.rings.find((r) => r.status === 'active' && r.type !== 'tourist-arcade')!;
  const detunedRings = save.rings.map((r) => (r.id === nonTouristActiveRing.id ? { ...r, heatGenerated: 1, heatRadiated: 1 } : r));
  const heatedRings = advanceRingHeat(detunedRings);
  const expectedHeat = deriveHeatGenerated(deriveRingEnergyDemand());
  const reheatedRing = heatedRings.find((r) => r.id === nonTouristActiveRing.id)!;
  assert(reheatedRing.heatGenerated === expectedHeat, "advanceRingHeat recomputes a non-tourist active ring's heatGenerated from real energy demand");
  assert(
    reheatedRing.heatRadiated === expectedHeat * reheatedRing.radiatorEfficiency,
    'heatRadiated is recomputed alongside heatGenerated, matching heatGenerated × radiatorEfficiency'
  );

  console.log('\n--- Deep shortfall: no PV/Lagrange/pods, no generator fuel ---');
  let starved: SaveGame = {
    ...save,
    stationEnergy: { ...save.stationEnergy, pvArrayCapacity: 0, lagrangeCapacity: 0, shortfallPenaltyPercent: 0 },
    stationInventory: [],
  };
  const starvedTick = advanceEnergy(starved.rings, starved.ships, starved.stationEnergy, starved.stationInventory, '2101-01-08');
  assert(starvedTick.penaltyPercent > 0, 'an uncovered shortfall raises the penalty above 0');
  assert(
    starvedTick.logEntries.some((e) => e.category === 'energy-warning'),
    'a Director of Engineering energy-warning fires when the generator has zero fuel to draw on'
  );

  console.log('\n--- Penalty never exceeds its documented cap, even under repeated deep shortfall ---');
  let capState = starved;
  let lastPenalty = 0;
  for (let i = 0; i < 20; i++) {
    const tick = advanceEnergy(capState.rings, capState.ships, capState.stationEnergy, capState.stationInventory, '2101-01-08');
    capState = { ...capState, stationEnergy: tick.stationEnergy, stationInventory: tick.stationInventory };
    lastPenalty = tick.penaltyPercent;
  }
  assert(lastPenalty <= SHORTFALL_PENALTY_CAP + 1e-9, 'shortfall penalty stays at or below SHORTFALL_PENALTY_CAP after 20 straight shortfall weeks');

  console.log('\n--- Recovery: penalty decays back toward 0 once supply is restored ---');
  let recovering: SaveGame = {
    ...capState,
    stationEnergy: { ...capState.stationEnergy, pvArrayCapacity: 5_000, lagrangeCapacity: 5_000 },
  };
  let sawDecrease = false;
  let priorPenalty = recovering.stationEnergy.shortfallPenaltyPercent;
  for (let i = 0; i < 10; i++) {
    const tick = advanceEnergy(recovering.rings, recovering.ships, recovering.stationEnergy, recovering.stationInventory, '2101-01-08');
    recovering = { ...recovering, stationEnergy: tick.stationEnergy, stationInventory: tick.stationInventory };
    if (tick.penaltyPercent < priorPenalty) sawDecrease = true;
    priorPenalty = tick.penaltyPercent;
  }
  assert(sawDecrease, 'the penalty decreases across ticks once ample PV/Lagrange supply is restored');
  assert(recovering.stationEnergy.shortfallPenaltyPercent === 0, 'the penalty fully recovers to 0 given enough clean-supply weeks');

  console.log('\n--- Ample supply never triggers a shortfall or fuel warning ---');
  const ampleTick = advanceEnergy(save.rings, save.ships, { ...save.stationEnergy, pvArrayCapacity: 5_000 }, save.stationInventory, '2101-01-08');
  assert(ampleTick.penaltyPercent === 0, 'no penalty when passive supply comfortably covers demand');
  assert(ampleTick.logEntries.length === 0, 'no energy-warning entry when the generator is never needed');

  console.log('\n--- scaleIncomeByPenalty: how engine/tick.ts applies the shortfall penalty to income entries ---');
  // Deterministic unit test rather than comparing two full runWeeklyTick
  // calls — advanceTourism/advanceMiningFleet each roll independent
  // randomness per call (occupancy checkout/booking, cargo value), so
  // comparing two separately-ticked SaveGames would occasionally fail for
  // reasons that have nothing to do with the energy penalty itself.
  const syntheticLedger = [
    { id: 'a', date: '2101-01-08', category: 'tourism-income', amount: 1_000_000, direction: 'income' as const, ringId: null },
    { id: 'b', date: '2101-01-08', category: 'tourism-guest-costs', amount: 50_000, direction: 'expense' as const, ringId: null },
  ];
  const noPenalty = scaleIncomeByPenalty(syntheticLedger, 'tourism-income', 0);
  assert(noPenalty.entries[0].amount === 1_000_000, 'zero penalty leaves the income entry untouched');
  assert(noPenalty.treasuryReduction === 0, 'zero penalty causes zero treasury reduction');
  const halfPenalty = scaleIncomeByPenalty(syntheticLedger, 'tourism-income', 0.5);
  assert(halfPenalty.entries[0].amount === 500_000, 'a 50% penalty halves the matching income entry');
  assert(halfPenalty.treasuryReduction === 500_000, 'the treasury reduction matches the amount shaved off');
  assert(halfPenalty.entries[1].amount === 50_000, 'a non-income entry in the same category is left untouched');
  const otherCategory = scaleIncomeByPenalty(syntheticLedger, 'mining-income', 0.5);
  assert(otherCategory.entries[0].amount === 1_000_000, 'an entry in a different category is untouched');

  console.log('\n--- Purchases: PV expansion, Lagrange expansion, generator fuel ---');
  let purchaseSave = save;
  const pvResult = buyPvArrayExpansion(purchaseSave);
  assert(pvResult.error === null, 'PV array expansion purchase succeeds with a healthy treasury');
  assert(
    pvResult.save.stationEnergy.pvArrayCapacity === STARTING_PV_ARRAY_CAPACITY + PV_ARRAY_EXPANSION_EU,
    'PV capacity increases by exactly PV_ARRAY_EXPANSION_EU'
  );
  assert(
    pvResult.save.station.treasury === purchaseSave.station.treasury - PV_ARRAY_EXPANSION_COST,
    'treasury drops by exactly the PV expansion cost'
  );
  assert(
    pvResult.save.stationEnergy.pvExpansionsPurchased === purchaseSave.stationEnergy.pvExpansionsPurchased + 1,
    'pvExpansionsPurchased increments by exactly 1 per purchase (space-station-addendum-energy-completion.md)'
  );

  const lagrangeResult = buyLagrangeExpansion(purchaseSave);
  assert(lagrangeResult.error === null, 'Lagrange expansion purchase succeeds with a healthy treasury');
  assert(lagrangeResult.save.stationEnergy.lagrangeCapacity === LAGRANGE_EXPANSION_EU, 'Lagrange capacity increases by exactly LAGRANGE_EXPANSION_EU');

  const generatorFuelBeforePurchase = getInventoryQuantity(purchaseSave.stationInventory, 'generator-fuel');
  const fuelResult = buyGeneratorFuel(purchaseSave, 4);
  assert(fuelResult.error === null, 'generator fuel purchase succeeds with a healthy treasury');
  assert(
    getInventoryQuantity(fuelResult.save.stationInventory, 'generator-fuel') === generatorFuelBeforePurchase + 4,
    'generator fuel inventory increases by exactly the purchased quantity'
  );
  assert(
    fuelResult.save.station.treasury === purchaseSave.station.treasury - GENERATOR_FUEL_UNIT_PRICE * 4,
    'treasury drops by exactly unit price × quantity'
  );

  console.log('\n--- space-station-addendum-megacorp-refusal.md: rare refusal on alien-energy-pod purchases ---');
  assert(purchaseSave.station.megacorpRefusalWeeksRemaining === 0, 'a fresh game starts with no active Megacorp refusal');
  let sawRefusal = false;
  let sawSuccess = false;
  for (let i = 0; i < 300 && !(sawRefusal && sawSuccess); i++) {
    const attemptSave: SaveGame = { ...purchaseSave, station: { ...purchaseSave.station, megacorpRefusalWeeksRemaining: 0 } };
    const result = buyEquipment(attemptSave, 'alien-energy-pod', 0, 1);
    if (result.error) {
      sawRefusal = true;
      assert(result.error.includes('Megacorp'), 'a refusal message names Megacorp directly, not a generic failure');
      assert(/\d week/.test(result.error), 'a refusal message states the remaining duration in weeks');
      assert(
        result.save.station.megacorpRefusalWeeksRemaining === 1 || result.save.station.megacorpRefusalWeeksRemaining === 2,
        'a fresh refusal sets the flag to 1 or 2 weeks'
      );
      assert(
        getInventoryQuantity(result.save.stationInventory, 'alien-energy-pod') === 0,
        'a refused purchase adds no pod to inventory'
      );
      assert(result.save.station.treasury === attemptSave.station.treasury, 'a refused purchase does not touch the treasury');
    } else {
      sawSuccess = true;
      assert(
        getInventoryQuantity(result.save.stationInventory, 'alien-energy-pod') === 1,
        'a non-refused purchase actually adds the pod to inventory'
      );
    }
  }
  assert(sawRefusal, 'a Megacorp refusal was triggered at least once across 300 purchase attempts (rare, but not never)');
  assert(sawSuccess, 'the great majority of purchase attempts still succeed — an occasional inconvenience, not a frequent wall');

  console.log('\n--- An active refusal blocks further attempts with no re-roll, and reports the real remaining duration ---');
  const alreadyRefused: SaveGame = { ...purchaseSave, station: { ...purchaseSave.station, megacorpRefusalWeeksRemaining: 2 } };
  const blockedAttempt = buyEquipment(alreadyRefused, 'alien-energy-pod', 0, 1);
  assert(blockedAttempt.error !== null, 'a purchase attempt while a refusal is active is refused');
  assert(blockedAttempt.error!.includes('2 week'), 'the refusal message reports the real remaining duration (2 weeks), not a fresh roll');
  assert(
    blockedAttempt.save.station.megacorpRefusalWeeksRemaining === 2,
    'an already-active refusal is not extended or re-rolled by a further attempt'
  );

  console.log('\n--- The refusal clears itself automatically, one week at a time, via the weekly tick ---');
  let clearing: SaveGame = { ...purchaseSave, station: { ...purchaseSave.station, megacorpRefusalWeeksRemaining: 2 } };
  clearing = runWeeklyTick(clearing);
  assert(clearing.station.megacorpRefusalWeeksRemaining === 1, 'the refusal duration decrements by 1 after one weekly tick');
  clearing = runWeeklyTick(clearing);
  assert(clearing.station.megacorpRefusalWeeksRemaining === 0, 'the refusal clears fully after its full duration has elapsed');
  clearing = runWeeklyTick(clearing);
  assert(clearing.station.megacorpRefusalWeeksRemaining === 0, 'the refusal counter floors at 0 rather than going negative');

  console.log('\n--- Restricted spending blocks all three energy purchases while treasury is negative ---');
  const brokeSave: SaveGame = { ...purchaseSave, station: { ...purchaseSave.station, treasury: -1_000_000 } };
  assert(buyPvArrayExpansion(brokeSave).error !== null, 'PV expansion is blocked while treasury is negative');
  assert(buyLagrangeExpansion(brokeSave).error !== null, 'Lagrange expansion is blocked while treasury is negative');
  assert(buyGeneratorFuel(brokeSave, 1).error !== null, 'generator fuel purchase is blocked while treasury is negative');

  console.log('\n--- space-station-fix-vacation-ships.md: Vacations: request generation ---');
  let sawEarth = false;
  let sawLuna = false;
  for (let i = 0; i < 2000 && !(sawEarth && sawLuna); i++) {
    const task = rollVacationRequest(save.crewLeaders, '2101-02-01');
    if (!task) continue;
    if (task.source === 'vacation-earth') sawEarth = true;
    if (task.source === 'vacation-luna') sawLuna = true;
    assert(task.cost === 0, 'a vacation task never carries a cost — vacation capacity is always available, free of charge');
    assert(save.crewLeaders.some((l) => l.id === task.relatedEntityId), 'every generated vacation task names a real crew leader as relatedEntityId');
  }
  assert(sawEarth, 'an Earth vacation request was generated at least once across 2000 rolls');
  assert(sawLuna, 'a Luna vacation request was generated at least once across 2000 rolls');

  console.log('\n--- Vacations: never requested for a leader already on vacation ---');
  const onlyLeader = save.crewLeaders[0];
  const allButOneAway: SaveGame['crewLeaders'] = save.crewLeaders.map((l) =>
    l.id === onlyLeader.id ? l : { ...l, status: 'on-vacation' as const }
  );
  let onlyLeaderAlwaysPicked = true;
  for (let i = 0; i < 500; i++) {
    const task = rollVacationRequest(allButOneAway, '2101-02-01');
    if (task && task.relatedEntityId !== onlyLeader.id) onlyLeaderAlwaysPicked = false;
  }
  assert(onlyLeaderAlwaysPicked, 'the only remaining active leader is the only one ever picked, across 500 rolls');

  const noneActive = save.crewLeaders.map((l) => ({ ...l, status: 'on-vacation' as const }));
  let anyTaskWhenNoneActive = false;
  for (let i = 0; i < 500; i++) {
    if (rollVacationRequest(noneActive, '2101-02-01') !== null) anyTaskWhenNoneActive = true;
  }
  assert(!anyTaskWhenNoneActive, 'no vacation task is ever generated when every leader is already away, across 500 rolls');

  console.log('\n--- space-station-fix-vacation-ships.md: Vacations: approve marks the leader on-vacation, no ship, no cost ---');
  const leader = save.crewLeaders[0];
  const shipCountBeforeApproval = save.ships.length;
  const vacationTask: MorningMeetingTask = {
    id: 'vacation-task-1',
    title: `Vacation request: ${leader.name}`,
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
  const gameWithTask: SaveGame = { ...save, morningMeetingTasks: [vacationTask] };
  const approveResult = approveTask(gameWithTask, vacationTask.id);
  assert(approveResult.error === null, 'approving a vacation task succeeds');
  assert(
    approveResult.save.station.treasury === gameWithTask.station.treasury,
    'approving a vacation costs nothing — treasury is untouched'
  );
  assert(approveResult.save.ships.length === shipCountBeforeApproval, 'no ship is created by approving a vacation request');
  const dispatchedLeader = approveResult.save.crewLeaders.find((l) => l.id === leader.id)!;
  assert(dispatchedLeader.status === 'on-vacation', "the requesting leader's status flips to 'on-vacation' on approval");
  assert(
    dispatchedLeader.vacationReturnDate === addWeeks(gameWithTask.station.currentDate, VACATION_DURATION_WEEKS),
    'vacationReturnDate is set to exactly VACATION_DURATION_WEEKS (2) after the approval date'
  );
  assert(
    approveResult.save.stationLog.some((e) => e.category === 'vacation' && e.body.includes('departed')),
    'a departure vacation log entry was recorded'
  );

  console.log('\n--- Vacations: reject leaves the leader untouched and costs nothing ---');
  const rejectResult = rejectTask(gameWithTask, vacationTask.id);
  assert(rejectResult.error === null, 'rejecting a vacation task succeeds');
  assert(rejectResult.save.station.treasury === gameWithTask.station.treasury, 'rejecting a vacation task has no treasury cost');
  assert(
    rejectResult.save.crewLeaders.find((l) => l.id === leader.id)!.status === 'active',
    'the leader stays active when the vacation request is rejected'
  );
  assert(rejectResult.save.ships.length === shipCountBeforeApproval, 'no ship is created when the vacation request is rejected either');

  console.log('\n--- space-station-fix-vacation-ships.md: Vacations: the leader returns after exactly VACATION_DURATION_WEEKS, no ship involved ---');
  let dispatchedLeaders = dispatchVacation(save.crewLeaders, vacationTask, save.station.currentDate);
  const onVacationLeader = dispatchedLeaders.find((l) => l.id === leader.id)!;
  assert(onVacationLeader.status === 'on-vacation', 'dispatchVacation marks the leader on-vacation directly');
  assert(VACATION_DURATION_WEEKS === 2, 'vacation duration is exactly 2 weeks, per the addendum');
  let returnedLogEntries: ReturnType<typeof advanceVacationingLeaders>['logEntries'] = [];
  for (let week = 1; week <= VACATION_DURATION_WEEKS; week++) {
    const weekDate = addWeeks(save.station.currentDate, week);
    const result = advanceVacationingLeaders(dispatchedLeaders, weekDate);
    dispatchedLeaders = result.crewLeaders;
    returnedLogEntries = returnedLogEntries.concat(result.logEntries);
  }
  const returnedLeader = dispatchedLeaders.find((l) => l.id === leader.id)!;
  assert(returnedLeader.status === 'active', 'the leader is restored to active once VACATION_DURATION_WEEKS has elapsed');
  assert(returnedLeader.vacationReturnDate === null, 'vacationReturnDate is cleared once the leader is back');
  assert(returnedLogEntries.some((e) => e.category === 'vacation' && e.body.includes('resumed')), 'a return vacation log entry was recorded');

  console.log('\n--- Persisting and reloading through SQLite ---');
  const finalSave: SaveGame = {
    ...approveResult.save,
    station: { ...approveResult.save.station, treasury: approveResult.save.station.treasury },
    stationEnergy: {
      ...approveResult.save.stationEnergy,
      pvArrayCapacity: 275,
      pvExpansionsPurchased: 3,
      lagrangeCapacity: 70,
      solarFillPercent: 0.62,
      shortfallPenaltyPercent: 0.08,
    },
  };
  const db = await openNodeSqliteDb(DB_PATH);
  await persistSaveGame(db, finalSave);
  const reloaded = await loadSaveGame(db);
  assert(reloaded !== null, 'reloaded save is not null');
  if (!reloaded) return;
  assert(reloaded.stationEnergy.pvArrayCapacity === 275, 'pvArrayCapacity round-trips through SQLite');
  assert(reloaded.stationEnergy.pvExpansionsPurchased === 3, 'pvExpansionsPurchased round-trips through SQLite');
  assert(reloaded.stationEnergy.lagrangeCapacity === 70, 'lagrangeCapacity round-trips through SQLite');
  assert(Math.abs(reloaded.stationEnergy.solarFillPercent - 0.62) < 1e-9, 'solarFillPercent round-trips through SQLite');
  assert(Math.abs(reloaded.stationEnergy.shortfallPenaltyPercent - 0.08) < 1e-9, 'shortfallPenaltyPercent round-trips through SQLite');
  const reloadedLeader = reloaded.crewLeaders.find((l) => l.id === leader.id);
  assert(reloadedLeader?.status === 'on-vacation', "the vacationing leader's status round-trips as 'on-vacation'");
  assert(
    reloadedLeader?.vacationReturnDate === dispatchedLeader.vacationReturnDate,
    'vacationReturnDate round-trips through SQLite'
  );

  console.log('\nAll Phase 9 energy/vacations checks passed.');
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
