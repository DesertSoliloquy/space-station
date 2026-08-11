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
import { computeWeeklyRingOperatingExpense, computeWeeklyDebtInterest, computeWeeklyShipOperatingExpense } from './economy';
import { advanceCrewLeaderTenure } from './crew';
import { advanceRingConstruction } from './ringConstruction';
import { buildRingLeader, seedRingCrewPool } from './orgChart';
import { advanceMorningMeetingQueue } from './morningMeeting';
import { isPayday, computeBiweeklyPayroll } from './payroll';
import { generateId } from './id';
import { advanceMiningFleet, driftMineralMarket } from './mining';
import { advanceSuiteOccupancy, computeWeeklySuiteMaintenance, computeWeeklySuiteRentalIncome } from './suites';
import { generateStationNewsForTick, applyTowelStoryVacancy } from './stationNews';

export function runWeeklyTick(save: SaveGame): SaveGame {
  const nextDate = addWeeks(save.station.currentDate, 1);
  const rings = advanceRingConstruction(save.rings, nextDate);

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

  const ringExpense = computeWeeklyRingOperatingExpense(rings);
  const debtInterest = computeWeeklyDebtInterest(save.station.treasury, save.station.debtInterestRate);
  const shipExpense = computeWeeklyShipOperatingExpense(save.ships);

  const mineralMarket = driftMineralMarket(save.mineralMarket, nextDate);
  const miningTick = advanceMiningFleet(save.ships, mineralMarket, save.station.difficulty, nextDate);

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
    ...miningTick.ledgerEntries,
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

  let payroll = 0;
  if (isPayday(save.station.foundedDate, nextDate)) {
    const totalCrew = crewLeaders.length + crewPools.reduce((sum, pool) => sum + pool.count, 0);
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
    miningTick.treasuryDelta;

  return {
    ...save,
    station: {
      ...save.station,
      currentDate: nextDate,
      treasury: nextTreasury,
      towelReviewStoryFired: save.station.towelReviewStoryFired || news.towelStoryFired,
    },
    gameClock: {
      ...save.gameClock,
      gameCurrentDate: nextDate,
    },
    rings,
    crewLeaders,
    crewPools,
    ships: miningTick.ships,
    mineralMarket,
    orbitalSuites,
    budgetLedger: [...save.budgetLedger, ...ledgerEntries],
    stationLog: [...save.stationLog, ...miningTick.stationLogEntries, ...suiteOccupancyTick.logEntries, ...news.logEntries],
    touristReviews: [...save.touristReviews, ...news.touristReviews],
    pendingLogFollowups,
    morningMeetingTasks: advanceMorningMeetingQueue(save.morningMeetingTasks, nextDate),
  };
}
