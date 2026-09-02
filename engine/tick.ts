// Top-level weekly tick orchestrator (Phase 2 — space-station-phase2-simulation-loop.md).
// Pure and DB-free, same style as newGame.ts: takes a SaveGame, returns the
// next SaveGame. The store layer is responsible for persisting the result.
//
// Order per the phase 2 spec, extended in Phase 4 with ring construction and
// Phase 5 with crew/morning-meeting:
//   1. Advance GameClock.gameCurrentDate by one week.
//   2. Advance construction progress on any under-construction ring,
//      completing any that reach 100%. Each newly-completed ring gets a
//      named department head and its crew pool staffed — the Phase 4/5
//      connection point.
//   3. Accrue budget: baseline ring operating expense (now-active rings
//      included) + debt interest. No player purchases or random events
//      yet — just the baseline hum.
//   4. Advance crew tenure for every named CrewLeader.
//   5. Check the morning-meeting queue, completing any approved task whose
//      timeframe has elapsed.
//   6. On payday (every 2nd week), accrue biweekly crew payroll — Phase 6a.
import type { SaveGame, BudgetLedgerEntry, CrewLeader, CrewPool } from '../types';
import { addWeeks } from './gameDate';
import {
  computeWeeklyRingOperatingExpense,
  computeWeeklyDebtInterest,
  computeWeeklyShipOperatingExpense,
  RING_TOTAL_BUILD_COST,
} from './economy';
import { advanceCrewLeaderTenure } from './crew';
import { advanceRingConstruction, CONSTRUCTION_DURATION_WEEKS } from './ringConstruction';
import { estimateRingMassTons } from './ringPhysics';
import { buildRingLeader, seedRingCrewPool } from './orgChart';
import { advanceMorningMeetingQueue } from './morningMeeting';
import { isPayday, computeBiweeklyPayroll } from './payroll';
import { generateId } from './id';
import { advanceMiningFleet, driftMineralMarket } from './mining';
import { advanceSuiteOccupancy, computeWeeklySuiteMaintenance, computeWeeklySuiteRentalIncome } from './suites';
import { advanceTourism } from './tourism';
import { advanceEnergy, advanceRingHeat, scaleIncomeByPenalty } from './energy';
import { rollVacationRequest, advanceVacationingLeaders } from './vacations';
import { checkMilestones } from './milestones';
import { computeDockingBayCapacity, promoteWaitingShips, countDockedShips } from './dockingBay';
import { generateStationNewsForTick, applyTowelStoryVacancy } from './stationNews';
import {
  rollMegacorpHelp,
  rollMegacorpHindrance,
  rollPirateTheft,
  rollPirateBlackMarket,
  rollBelterFriction,
  rollMartianMiningInterference,
  rollMartianResearchInterference,
  rollMiningCraftSeizure,
  computeActiveBeltYieldReductionPercent,
  advanceMiningIncidents,
  rollNeighborStationFailure,
  advanceRefugeeGroups,
} from './factionEvents';
import { rollPatentDiscovery, computeWeeklyPatentRoyalty, applyResearchInterference, RESEARCH_INTERFERENCE_DELAY_WEEKS } from './patents';
import { getInventoryQuantity } from './inventory';
import { advanceFoodWaterStores } from './farming';
import { computeWeeklyAlienResearchIncome, rollAlienNaturalLoss, getAlienSpecies } from './alienSpecies';
import type { MorningMeetingTask, StationLogEntry, MiningIncident, StationEvent } from '../types';

// space-station-phase9-addendum-safety-net.md Part 1 — "roughly 8 weeks'
// worth" of fixed costs, a direct instruction rather than an invented figure.
const FINANCIAL_WARNING_WEEKS_OF_RUNWAY = 8;

// space-station-fix-display-starting-values-difficulty.md /
// space-station-phase1-data-model.md section 2.1c — totalAngularMomentum
// "ticks up whenever mass is added (construction material delivered, a
// ship docks)... down when mass leaves (undocking...)... same trigger
// events already driving massBalance." No massBalance-disturbance
// mechanic exists yet (out of scope here — cosmetic display only, no
// gameplay effect per the doc), so this reads real per-week events
// directly: ring construction material delivered (prorated over the
// build) and the net change in docked-ship count. Magnitudes are real
// mass converted tons→kg, except TYPICAL_SHIP_MASS_TONS, which has no
// documented source and is a pacing choice.
const TYPICAL_SHIP_MASS_TONS = 120;
const TONS_TO_KG = 1000;

// Spindle heat has no documented formula (unlike ring heat, which now
// derives from real per-ring energy demand) — the spindle is the
// station's hub/docking-bay anchor point, so this ties it to real
// docking-bay traffic: a small baseline plus a per-docked-ship draw,
// same "energy use produces heat" spirit as engine/energy.ts's
// advanceRingHeat. Pacing choice, documented here since no doc specifies it.
const SPINDLE_BASE_HEAT_JOULES = 5_000;
const SPINDLE_HEAT_PER_DOCKED_SHIP = 200;

export function runWeeklyTick(save: SaveGame): SaveGame {
  const nextDate = addWeeks(save.station.currentDate, 1);
  const dockedShipCountBefore = countDockedShips(save.ships);
  let rings = advanceRingConstruction(save.rings, nextDate);

  const previousStatusById = new Map(save.rings.map((r) => [r.id, r.status]));
  const newlyCompletedRings = rings.filter(
    (r) => r.status === 'active' && previousStatusById.get(r.id) === 'under-construction'
  );

  const newLeaders: CrewLeader[] = newlyCompletedRings.map(buildRingLeader);
  const crewPools: CrewPool[] = save.crewPools.map((pool) => {
    const completedRing = newlyCompletedRings.find((r) => r.id === pool.ringId);
    return completedRing ? seedRingCrewPool(pool, completedRing.type) : pool;
  });

  const crewLeaders = [...advanceCrewLeaderTenure(save.crewLeaders), ...newLeaders];

  // space-station-economics.md section 2 — tourism occupancy/revenue,
  // never actually built until now (only the flavor-text reviews existed).
  // Updates each tourist-arcade ring's per-level guest counts and, from
  // that, its heat generated/radiated — must run before ringExpense below
  // reads `rings`, even though ring opex itself doesn't depend on
  // occupancy, so every downstream use of `rings` sees the current week's
  // real numbers.
  const tourismTick = advanceTourism(rings, nextDate);
  rings = tourismTick.rings;
  // space-station-addendum-energy-completion.md — every other active
  // ring's heatGenerated/heatRadiated, previously frozen at construction
  // time; tourist-arcade rings already got a fresh occupancy-scaled value
  // just above.
  rings = advanceRingHeat(rings);

  const ringExpense = computeWeeklyRingOperatingExpense(rings);
  const debtInterest = computeWeeklyDebtInterest(save.station.treasury, save.station.debtInterestRate);
  const shipExpense = computeWeeklyShipOperatingExpense(save.ships);

  // Mining incidents (Martian claim disputes, craft seizures) are advanced
  // before this week's mining rolls, so a caution period that naturally
  // ends this week no longer reduces this week's yield.
  const incidentAdvance = advanceMiningIncidents(save.miningIncidents, nextDate);
  const beltYieldReductionPercent = computeActiveBeltYieldReductionPercent(incidentAdvance.incidents);

  const mineralMarket = driftMineralMarket(save.mineralMarket, nextDate);
  // space-station-addendum-docking-bay-capacity.md — one shared pool
  // across every ship type that actually docks (mining craft, vacation
  // transports), computed once from this week's rings.
  const dockingBayCapacity = computeDockingBayCapacity(rings);
  const miningTick = advanceMiningFleet(
    save.ships,
    mineralMarket,
    save.station.difficulty,
    nextDate,
    beltYieldReductionPercent,
    dockingBayCapacity
  );

  // space-station-content-design.md Part 3 — energy demand/supply, computed
  // from `rings` (post ring-construction/tourism, pre-payroll) and last
  // week's ship activity as a small-craft-draw proxy (see engine/energy.ts
  // for why this can't wait for this week's dispatch/vacation events
  // without a circular dependency). The resulting penalty is applied below
  // to this week's tourism/mining income ledger entries — station-wide,
  // since no per-ring "output" field exists to attach a per-ring penalty to.
  const energyTick = advanceEnergy(rings, save.ships, save.stationEnergy, save.stationInventory, nextDate);

  // space-station-content-design.md Part 4.0, corrected by space-station-
  // fix-vacation-ships.md — on-vacation leaders return to 'active' once
  // their fixed return date arrives. No ship or docking-bay involvement.
  const vacationLeaderTick = advanceVacationingLeaders(crewLeaders, nextDate);
  const crewLeadersAfterVacation = vacationLeaderTick.crewLeaders;
  const vacationTask = rollVacationRequest(crewLeadersAfterVacation, nextDate);

  const suiteOccupancyTick = advanceSuiteOccupancy(save.orbitalSuites, nextDate);
  const advancedSuites = suiteOccupancyTick.suites;
  const suiteMaintenance = computeWeeklySuiteMaintenance(advancedSuites);
  const suiteRentalIncome = computeWeeklySuiteRentalIncome(advancedSuites);

  const news = generateStationNewsForTick(
    { ...save, rings, orbitalSuites: advancedSuites },
    nextDate
  );
  const orbitalSuites = applyTowelStoryVacancy(advancedSuites, news.vacatedSuiteId);
  const pendingLogFollowups = [
    ...save.pendingLogFollowups.filter((f) => !news.publishedFollowupIds.includes(f.id)),
    ...news.newPendingFollowups,
  ];

  // --- Phase 7b: faction events, Science & Education patents, refugees ---
  const newTasks: MorningMeetingTask[] = [];
  const factionLogEntries: StationLogEntry[] = [...incidentAdvance.logEntries];
  let miningIncidents: MiningIncident[] = incidentAdvance.incidents;
  let patents = save.patents;
  let events: StationEvent[] = save.events;
  let pendingFollowupsWithFaction = pendingLogFollowups;
  let shipsAfterSeizure = miningTick.ships;

  const megacorpHelp = rollMegacorpHelp(nextDate);
  if (megacorpHelp) newTasks.push(megacorpHelp);
  const megacorpHindrance = rollMegacorpHindrance(nextDate);
  if (megacorpHindrance) newTasks.push(megacorpHindrance);
  const pirateTheftOutcome = rollPirateTheft(
    nextDate,
    getInventoryQuantity(save.stationInventory, 'security-equipment')
  );
  if (pirateTheftOutcome.task) newTasks.push(pirateTheftOutcome.task);
  if (pirateTheftOutcome.repelledEntry) factionLogEntries.push(pirateTheftOutcome.repelledEntry);
  const pirateBlackMarket = rollPirateBlackMarket(nextDate);
  if (pirateBlackMarket) newTasks.push(pirateBlackMarket);
  const belterFriction = rollBelterFriction(nextDate);
  if (belterFriction) newTasks.push(belterFriction);
  if (vacationTask) newTasks.push(vacationTask);

  if (save.station.difficulty === 'hard') {
    const miningInterference = rollMartianMiningInterference({ ...save, factions: save.factions }, nextDate);
    if (miningInterference) {
      newTasks.push(miningInterference.task);
      miningIncidents = [...miningIncidents, miningInterference.incident];
    }
    const researchInterference = rollMartianResearchInterference(
      { ...save, patents },
      nextDate,
      RESEARCH_INTERFERENCE_DELAY_WEEKS
    );
    if (researchInterference) {
      newTasks.push(researchInterference.task);
      patents = applyResearchInterference({ ...save, patents }, researchInterference.patentId).patents;
    }
  }

  const seizure = rollMiningCraftSeizure({ ...save, ships: shipsAfterSeizure }, nextDate);
  if (seizure) {
    shipsAfterSeizure = seizure.ships;
    miningIncidents = [...miningIncidents, seizure.incident];
    factionLogEntries.push(seizure.logEntry);
    pendingFollowupsWithFaction = [...pendingFollowupsWithFaction, seizure.followup];
  }

  // space-station-addendum-docking-bay-capacity.md — catch-all: a
  // seizure just above can free a docked slot (it only seizes docked
  // craft) outside the point-of-action promotions in dispatchShip/
  // expandDockingBay, so re-check here at the end of the ship-affecting
  // part of the tick.
  shipsAfterSeizure = promoteWaitingShips(shipsAfterSeizure, rings);

  const discovery = rollPatentDiscovery(nextDate);
  if (discovery) {
    newTasks.push(discovery.task);
    patents = [...patents, discovery.patent];
  }
  const patentRoyaltyIncome = computeWeeklyPatentRoyalty(save.patents, nextDate);

  // space-station-phase8-prospecting-aliens.md — "losing the creature (any
  // natural/accidental cause) ends the income" is the only way an alive
  // discovery ever stops earning; there is no player action that can do
  // this, per the hard no-vivisection rule.
  const alienLoss = rollAlienNaturalLoss(save.alienDiscoveries, nextDate);
  const alienDiscoveries = alienLoss.discoveries;
  const alienLossLogEntries: StationLogEntry[] = alienLoss.lost.map((d) => {
    const species = getAlienSpecies(d.speciesId);
    const name = species?.commonName ?? 'the discovered species';
    return {
      id: generateId(),
      date: nextDate,
      category: 'alien-discovery',
      headline: `${name}: lost`,
      body: `${name} was found dead of natural causes this week. The research income it generated has ended.`,
      relatedEntityId: null,
      imageId: null,
    };
  });
  const alienResearchIncome = computeWeeklyAlienResearchIncome(save.alienDiscoveries);

  const neighborFailure = save.events.some((e) => e.category === 'distress-call' && !e.resolved)
    ? null
    : rollNeighborStationFailure(nextDate);
  if (neighborFailure) events = [...events, neighborFailure];

  const habitationRing = rings.find((r) => r.type === 'habitation-medical');
  const refugeeTick = advanceRefugeeGroups(save.refugeeGroups, crewPools, habitationRing?.id ?? null, nextDate);
  const crewPoolsAfterRefugees = refugeeTick.crewPools;

  const miningIncomeScale = scaleIncomeByPenalty(miningTick.ledgerEntries, 'mining-income', energyTick.penaltyPercent);
  const tourismIncomeScale = scaleIncomeByPenalty(tourismTick.ledgerEntries, 'tourism-income', energyTick.penaltyPercent);
  const energyPenaltyTreasuryReduction = miningIncomeScale.treasuryReduction + tourismIncomeScale.treasuryReduction;

  const ledgerEntries: BudgetLedgerEntry[] = [
    {
      id: generateId(),
      date: nextDate,
      category: 'ring-operations',
      amount: ringExpense,
      direction: 'expense',
      ringId: null,
    },
    {
      id: generateId(),
      date: nextDate,
      category: 'ship-operations',
      amount: shipExpense,
      direction: 'expense',
      ringId: null,
    },
    ...miningIncomeScale.entries,
    ...tourismIncomeScale.entries,
  ];
  if (suiteMaintenance > 0) {
    ledgerEntries.push({
      id: generateId(),
      date: nextDate,
      category: 'suite-maintenance',
      amount: suiteMaintenance,
      direction: 'expense',
      ringId: null,
    });
  }
  if (suiteRentalIncome > 0) {
    ledgerEntries.push({
      id: generateId(),
      date: nextDate,
      category: 'suite-rental-income',
      amount: suiteRentalIncome,
      direction: 'income',
      ringId: null,
    });
  }
  if (debtInterest > 0) {
    ledgerEntries.push({
      id: generateId(),
      date: nextDate,
      category: 'debt-interest',
      amount: debtInterest,
      direction: 'expense',
      ringId: null,
    });
  }
  if (patentRoyaltyIncome > 0) {
    ledgerEntries.push({
      id: generateId(),
      date: nextDate,
      category: 'patent-royalty',
      amount: patentRoyaltyIncome,
      direction: 'income',
      ringId: null,
    });
  }
  if (refugeeTick.reimbursementIncome > 0) {
    ledgerEntries.push({
      id: generateId(),
      date: nextDate,
      category: 'refugee-reimbursement',
      amount: refugeeTick.reimbursementIncome,
      direction: 'income',
      ringId: null,
    });
  }
  if (alienResearchIncome > 0) {
    ledgerEntries.push({
      id: generateId(),
      date: nextDate,
      category: 'alien-research-income',
      amount: alienResearchIncome,
      direction: 'income',
      ringId: null,
    });
  }

  let payroll = 0;
  if (isPayday(save.station.foundedDate, nextDate)) {
    const totalCrew = crewLeaders.length + crewPoolsAfterRefugees.reduce((sum, pool) => sum + pool.count, 0);
    payroll = computeBiweeklyPayroll(totalCrew, save.station.wageMultiplier, save.station.inflationIndex);
    ledgerEntries.push({
      id: generateId(),
      date: nextDate,
      category: 'crew-payroll',
      amount: payroll,
      direction: 'expense',
      ringId: null,
    });
  }

  const nextTreasury =
    save.station.treasury -
    ringExpense -
    shipExpense -
    debtInterest -
    payroll -
    suiteMaintenance +
    suiteRentalIncome +
    patentRoyaltyIncome +
    refugeeTick.reimbursementIncome +
    alienResearchIncome +
    miningTick.treasuryDelta +
    tourismTick.treasuryDelta -
    energyPenaltyTreasuryReduction;

  // space-station-phase9-addendum-safety-net.md Part 1 — early warning,
  // informational only (fires every week the condition holds, same
  // "recomputed fresh, no separate acknowledged/dismissed state" pattern
  // as the low-dot-review and suite-vacancy flags). Uses a steady weekly-
  // equivalent payroll figure (computeBiweeklyPayroll / 2) rather than the
  // `payroll` variable above, which is 0 on non-payday weeks — the warning
  // should reflect ongoing burn rate consistently, not flicker by week
  // parity.
  const totalCrewForWarning = crewLeaders.length + crewPoolsAfterRefugees.reduce((sum, pool) => sum + pool.count, 0);
  const weeklyEquivalentPayroll =
    computeBiweeklyPayroll(totalCrewForWarning, save.station.wageMultiplier, save.station.inflationIndex) / 2;
  const weeklyFixedCosts = ringExpense + shipExpense + weeklyEquivalentPayroll;
  const financialWarningLogEntries: StationLogEntry[] = [];
  if (nextTreasury < weeklyFixedCosts * FINANCIAL_WARNING_WEEKS_OF_RUNWAY) {
    const weeksOfRunwayLeft = weeklyFixedCosts > 0 ? Math.max(0, Math.floor(nextTreasury / weeklyFixedCosts)) : 0;
    financialWarningLogEntries.push({
      id: generateId(),
      date: nextDate,
      category: 'financial-warning',
      headline: 'Commerce: treasury running low',
      body:
        nextTreasury >= 0
          ? `Commerce Officer, Station Director — at current spending, we have roughly ${weeksOfRunwayLeft} week(s) of runway before the treasury goes negative. Recommend increasing mining dispatch or reviewing discretionary spending.`
          : `Commerce Officer, Station Director — the treasury is negative. Discretionary spending is restricted until we recover (propellant purchases remain allowed). Recommend increasing mining dispatch.`,
      relatedEntityId: null,
      imageId: null,
    });
  }

  // space-station-fix-display-starting-values-difficulty.md — station-wide
  // physics aggregate, wired up for the first time. See the constants'
  // own comments above for the reasoning behind each formula.
  const dockedShipCountAfter = countDockedShips(shipsAfterSeizure);
  const constructionMassTonsThisWeek = rings
    .filter((r) => r.status === 'under-construction')
    .reduce((sum, r) => sum + estimateRingMassTons(RING_TOTAL_BUILD_COST[r.type]) / CONSTRUCTION_DURATION_WEEKS, 0);
  const dockedShipCountDelta = dockedShipCountAfter - dockedShipCountBefore;
  const angularMomentumDelta = (constructionMassTonsThisWeek + dockedShipCountDelta * TYPICAL_SHIP_MASS_TONS) * TONS_TO_KG;
  const nextTotalAngularMomentum = Math.max(0, save.station.totalAngularMomentum + angularMomentumDelta);

  const spindleHeatGenerated = SPINDLE_BASE_HEAT_JOULES + dockedShipCountAfter * SPINDLE_HEAT_PER_DOCKED_SHIP;
  const spindleRadiatorEfficiency = save.station.massBalance;

  // space-station-fix-resource-consumption-farming.md — real weekly food/
  // water consumption (population-scaled) minus farming production, drawn
  // against this week's fully-settled rings/crewPools/stationInventory so
  // "this week's population" is what actually consumes; any shortage
  // consequence (tourists/crew leaving) shows up starting next week via
  // the rings/crewPools this produces, same as every other tick phase's
  // "this week's inputs produce next week's state" idiom.
  const foodWaterTick = advanceFoodWaterStores(
    crewLeadersAfterVacation,
    crewPoolsAfterRefugees,
    rings,
    orbitalSuites,
    energyTick.stationInventory,
    save.station.foodShortageWeeks,
    nextDate
  );

  const nextSave: SaveGame = {
    ...save,
    station: {
      ...save.station,
      currentDate: nextDate,
      treasury: nextTreasury,
      towelReviewStoryFired: save.station.towelReviewStoryFired || news.towelStoryFired,
      fidgewickToxicDiscoveryFired: save.station.fidgewickToxicDiscoveryFired || news.fidgewickToxicDiscoveryFired,
      celebrityReviewShuffleQueue: news.celebrityReviewShuffleQueue,
      touristReviewShuffleQueue: news.touristReviewShuffleQueue,
      // space-station-addendum-megacorp-refusal.md — clears itself
      // automatically 1-2 weeks after a refusal, no player action needed.
      megacorpRefusalWeeksRemaining: Math.max(0, save.station.megacorpRefusalWeeksRemaining - 1),
      totalAngularMomentum: nextTotalAngularMomentum,
      foodShortageWeeks: foodWaterTick.foodShortageWeeks,
    },
    spindle: {
      ...save.spindle,
      heatGenerated: spindleHeatGenerated,
      heatRadiated: spindleHeatGenerated * spindleRadiatorEfficiency,
      radiatorEfficiency: spindleRadiatorEfficiency,
    },
    gameClock: {
      ...save.gameClock,
      gameCurrentDate: nextDate,
    },
    rings: foodWaterTick.rings,
    crewLeaders: crewLeadersAfterVacation,
    crewPools: foodWaterTick.crewPools,
    crewSourceEvents: [...save.crewSourceEvents, ...refugeeTick.crewSourceEvents],
    ships: shipsAfterSeizure,
    mineralMarket,
    orbitalSuites,
    miningIncidents,
    patents,
    events,
    refugeeGroups: refugeeTick.refugeeGroups,
    alienDiscoveries,
    stationEnergy: energyTick.stationEnergy,
    stationInventory: foodWaterTick.stationInventory,
    budgetLedger: [...save.budgetLedger, ...ledgerEntries],
    stationLog: [
      ...save.stationLog,
      ...miningTick.stationLogEntries,
      ...suiteOccupancyTick.logEntries,
      ...news.logEntries,
      ...factionLogEntries,
      ...alienLossLogEntries,
      ...financialWarningLogEntries,
      ...energyTick.logEntries,
      ...vacationLeaderTick.logEntries,
      ...foodWaterTick.logEntries,
    ],
    touristReviews: [...save.touristReviews, ...news.touristReviews],
    pendingLogFollowups: pendingFollowupsWithFaction,
    morningMeetingTasks: [...advanceMorningMeetingQueue(save.morningMeetingTasks, nextDate), ...newTasks],
  };

  // space-station-addendum-achievements.md — safety-net checkpoint for any
  // achievement not already caught at its own action's checkpoint (e.g.
  // engine/purchasing.ts's buyEquipment for an instant notification). Not
  // surfaced as a return value here — runWeeklyTick's signature stays a
  // plain SaveGame, since every verify script and the store's
  // advanceOneWeek already call it expecting that; a newly-unlocked
  // achievement from this checkpoint alone just shows up next time the
  // player opens the Achievements screen, without an instant popup.
  return checkMilestones(nextSave).save;
}
