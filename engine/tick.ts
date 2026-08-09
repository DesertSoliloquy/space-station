// Top-level weekly tick orchestrator (Phase 2 — space-station-phase2-simulation-loop.md).
// Pure and DB-free, same style as newGame.ts: takes a SaveGame, returns the
// next SaveGame. The store layer is responsible for persisting the result.
//
// Order per the phase 2 spec:
//   1. Advance GameClock.gameCurrentDate by one week.
//   2. Accrue budget: baseline ring operating expense + debt interest.
//      No player purchases or random events yet — just the baseline hum.
//   3. Advance crew tenure for every named CrewLeader.
import type { SaveGame, BudgetLedgerEntry } from '../types';
import { addWeeks } from './gameDate';
import { computeWeeklyRingOperatingExpense, computeWeeklyDebtInterest } from './economy';
import { advanceCrewLeaderTenure } from './crew';
import { generateId } from './id';

export function runWeeklyTick(save: SaveGame): SaveGame {
  const nextDate = addWeeks(save.station.currentDate, 1);

  const ringExpense = computeWeeklyRingOperatingExpense(save.rings);
  const debtInterest = computeWeeklyDebtInterest(save.station.treasury, save.station.debtInterestRate);
  const nextTreasury = save.station.treasury - ringExpense - debtInterest;

  const ledgerEntries: BudgetLedgerEntry[] = [
    {
      id: generateId(),
      date: nextDate,
      category: 'ring-operations',
      amount: ringExpense,
      direction: 'expense',
      ringId: null,
    },
  ];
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

  return {
    ...save,
    station: {
      ...save.station,
      currentDate: nextDate,
      treasury: nextTreasury,
    },
    gameClock: {
      ...save.gameClock,
      gameCurrentDate: nextDate,
    },
    crewLeaders: advanceCrewLeaderTenure(save.crewLeaders),
    budgetLedger: [...save.budgetLedger, ...ledgerEntries],
  };
}
