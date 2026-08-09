// Baseline economy calculations for the weekly tick (Phase 2). Player
// purchases, tourism, mining, and events are later phases — this is just
// "the baseline hum of the station running": what active rings cost to run,
// plus debt interest while the treasury is negative.
import type { Ring, RingType, Difficulty } from '../types';

// space-station-economics.md section 1 — weekly operating cost per ring type.
export const RING_WEEKLY_OPERATING_COST: Record<RingType, number> = {
  'habitation-medical': 12_000_000,
  agriculture: 8_000_000,
  'engineering-manufacturing': 14_000_000,
  'science-education': 10_000_000,
  entertainment: 16_000_000,
  'environment-comms': 9_000_000,
  'docking-bay': 10_000_000,
  'tourist-arcade': 18_000_000,
};

// space-station-economics.md section 1 — total build cost per ring type
// (4 construction phases × that type's per-phase cost).
export const RING_TOTAL_BUILD_COST: Record<RingType, number> = {
  'habitation-medical': 720_000_000,
  agriculture: 480_000_000,
  'engineering-manufacturing': 800_000_000,
  'science-education': 640_000_000,
  entertainment: 880_000_000,
  'environment-comms': 560_000_000,
  'docking-bay': 600_000_000,
  'tourist-arcade': 1_000_000_000,
};

// space-station-economics.md section 7 — starting conditions by difficulty.
export const STARTING_TREASURY_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 2_800_000_000,
  moderate: 1_800_000_000,
  hard: 1_000_000_000,
};

export const DEBT_INTEREST_RATE_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 0.04,
  moderate: 0.06,
  hard: 0.09,
};

/** Sum of weekly operating costs for every currently-active ring. */
export function computeWeeklyRingOperatingExpense(rings: Ring[]): number {
  return rings
    .filter((ring) => ring.status === 'active')
    .reduce((total, ring) => total + RING_WEEKLY_OPERATING_COST[ring.type], 0);
}

/** Simple weekly interest (annual rate / 52) applied only while treasury is negative. */
export function computeWeeklyDebtInterest(treasury: number, annualDebtInterestRate: number): number {
  if (treasury >= 0) return 0;
  return Math.abs(treasury) * (annualDebtInterestRate / 52);
}
