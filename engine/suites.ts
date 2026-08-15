// Orbital private suites — space-station-economics.md section 19, per
// space-station-phase6a-addendum-suites.md (purchase/economics) and
// space-station-phase7a-addendum-suite-rerental.md (the vacancy → re-rental
// cycle, so a $420M suite is a reliable income asset rather than a one-shot
// windfall). Celebrity guest content/reviews remain Phase 7a's job.
import type { SaveGame, OrbitalSuite, SuiteNumber, BudgetLedgerEntry, StationLogEntry } from '../types';
import { generateId } from './id';
import { isRestrictedSpending, RESTRICTED_SPENDING_MESSAGE } from './economy';

export const SUITE_PURCHASE_COST = 420_000_000;
export const SUITE_WEEKLY_MAINTENANCE = 1_800_000;

export const SUITE_WEEKLY_RENTAL_RATE: Record<SuiteNumber, number> = {
  1: 6_000_000,
  2: 5_000_000,
  3: 4_000_000,
  4: 8_000_000,
};

export const ALL_SUITE_NUMBERS: SuiteNumber[] = [1, 2, 3, 4];

// space-station-economics.md section 19 — "Suites occupied at game start"
// by difficulty; the first N suite numbers in order are the ones seeded
// as owned+occupied (which specific suites doesn't matter economically).
export const STARTING_OCCUPIED_SUITE_COUNT: Record<'easy' | 'moderate' | 'hard', number> = {
  easy: 2,
  moderate: 1,
  hard: 0,
};

/** Guest stay length, weighted toward shorter stays (section 19). "Month"
 * is approximated at 4 weeks, the game's standing convention elsewhere. */
export function rollGuestStayWeeks(): number {
  const roll = Math.random();
  if (roll < 0.4) return 1; // 1 week: 40%
  if (roll < 0.75) return Math.random() < 0.5 ? 2 : 3; // 2-3 weeks: 35%
  if (roll < 0.93) return 4; // 1 month: 18%
  return Math.random() < 0.5 ? 8 : 12; // 2-3 months: 7%
}

// space-station-phase7a-addendum-suite-rerental.md — a short 1-2 week
// pseudorandom wait before a vacant suite is even eligible for its first
// re-rental roll.
function rollVacancyWaitWeeks(): number {
  return Math.random() < 0.5 ? 1 : 2;
}

// "a high probability (85-90%) of getting a new guest that week" — picked
// the middle of that range.
const RE_RENTAL_CHANCE = 0.875;

export interface SuitePurchaseResult {
  save: SaveGame;
  error: string | null;
}

export function buySuite(save: SaveGame, suiteNumber: SuiteNumber): SuitePurchaseResult {
  if (save.orbitalSuites.some((s) => s.suiteNumber === suiteNumber)) {
    return { save, error: `Suite ${suiteNumber} is already owned.` };
  }
  if (isRestrictedSpending(save.station.treasury)) {
    return { save, error: RESTRICTED_SPENDING_MESSAGE };
  }
  if (save.station.treasury < SUITE_PURCHASE_COST) {
    return {
      save,
      error: `Cannot afford Suite ${suiteNumber} (costs $${SUITE_PURCHASE_COST.toLocaleString()}).`,
    };
  }

  const suite: OrbitalSuite = {
    id: generateId(),
    suiteNumber,
    purchasedDate: save.station.currentDate,
    condition: 1,
    occupied: false,
    weeksRemaining: null,
    weeksUntilReRentalRoll: rollVacancyWaitWeeks(),
  };

  const ledgerEntry: BudgetLedgerEntry = {
    id: generateId(),
    date: save.station.currentDate,
    category: 'suite-purchase',
    amount: SUITE_PURCHASE_COST,
    direction: 'expense',
    ringId: null,
  };

  return {
    error: null,
    save: {
      ...save,
      station: { ...save.station, treasury: save.station.treasury - SUITE_PURCHASE_COST },
      orbitalSuites: [...save.orbitalSuites, suite],
      budgetLedger: [...save.budgetLedger, ledgerEntry],
    },
  };
}

export function computeWeeklySuiteMaintenance(suites: OrbitalSuite[]): number {
  return suites.length * SUITE_WEEKLY_MAINTENANCE;
}

export function computeWeeklySuiteRentalIncome(suites: OrbitalSuite[]): number {
  return suites.reduce((total, s) => (s.occupied ? total + SUITE_WEEKLY_RENTAL_RATE[s.suiteNumber] : total), 0);
}

export interface SuiteOccupancyTickResult {
  suites: OrbitalSuite[];
  logEntries: StationLogEntry[];
}

/** Decrements weeksRemaining on occupied suites; a suite that reaches 0
 * becomes vacant and starts its re-rental clock. Vacant suites count down
 * a short pseudorandom wait, then roll for re-rental each week (at 85-90%)
 * until one hits — space-station-phase7a-addendum-suite-rerental.md. Both
 * vacancy and re-rental produce an informational Director of Visitor
 * Experience entry, the same "no approval needed" pattern as the mining
 * briefing and the low-guest-review flag. */
export function advanceSuiteOccupancy(suites: OrbitalSuite[], nextDate: string): SuiteOccupancyTickResult {
  const logEntries: StationLogEntry[] = [];

  const nextSuites = suites.map((suite): OrbitalSuite => {
    if (suite.occupied) {
      if (suite.weeksRemaining === null) return suite;
      const remaining = suite.weeksRemaining - 1;
      if (remaining > 0) return { ...suite, weeksRemaining: remaining };
      logEntries.push({
        id: generateId(),
        date: nextDate,
        category: 'suite-vacancy',
        headline: 'Director of Visitor Experience',
        body: `Orbital Suite ${suite.suiteNumber} has gone vacant — the guest's stay has ended.`,
        relatedEntityId: suite.id,
        imageId: null,
      });
      return { ...suite, occupied: false, weeksRemaining: null, weeksUntilReRentalRoll: rollVacancyWaitWeeks() };
    }

    const wait = suite.weeksUntilReRentalRoll ?? 0;
    if (wait > 0) return { ...suite, weeksUntilReRentalRoll: wait - 1 };

    if (Math.random() < RE_RENTAL_CHANCE) {
      logEntries.push({
        id: generateId(),
        date: nextDate,
        category: 'suite-re-rental',
        headline: 'Director of Visitor Experience',
        body: `Orbital Suite ${suite.suiteNumber} has a new guest — occupancy resumes this week.`,
        relatedEntityId: suite.id,
        imageId: null,
      });
      return { ...suite, occupied: true, weeksRemaining: rollGuestStayWeeks(), weeksUntilReRentalRoll: null };
    }
    return { ...suite, weeksUntilReRentalRoll: 0 };
  });

  return { suites: nextSuites, logEntries };
}
