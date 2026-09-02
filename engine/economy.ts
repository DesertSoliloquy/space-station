// Baseline economy calculations for the weekly tick (Phase 2). Player
// purchases, tourism, mining, and events are later phases — this is just
// "the baseline hum of the station running": what active rings cost to run,
// plus debt interest while the treasury is negative.
import type { Ring, RingType, Ship, ShipType, Difficulty } from '../types';

// space-station-economics.md section 1 — weekly operating cost per ring
// type. The 3 mandatory types (habitation-medical, environment-comms,
// docking-bay) are cut ~30% from the doc's original figures ($12M/$9M/$10M)
// per a direct user request: those 3 rings are always active from game
// start and can never be avoided, so their combined $31M/week was a fixed
// drain no player action could reduce — and since mining income is fully
// player-driven (ships don't auto-relaunch after a delivery; see
// space-station-mining-operations.md "Step 1 — Player approves launches"),
// a lapse in actively redispatching the fleet meant this fixed cost alone
// could out-pace passive income and spiral into unrecoverable debt within
// a few dozen weeks. This softens that bleed (~$36M/week idle-fleet net
// down to ~$21M/week) without eliminating the incentive to actively mine.
export const RING_WEEKLY_OPERATING_COST: Record<RingType, number> = {
  'habitation-medical': 8_400_000,
  agriculture: 8_000_000,
  'engineering-manufacturing': 14_000_000,
  'science-education': 10_000_000,
  entertainment: 16_000_000,
  'environment-comms': 6_300_000,
  'docking-bay': 7_000_000,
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

// space-station-economics.md section 4 — weekly operating cost per craft,
// active vs docked rate.
export const SHIP_WEEKLY_OPEX_ACTIVE: Record<ShipType, number> = {
  'local-transport': 180_000,
  'earth-transport': 2_800_000,
  'luna-transport': 620_000,
  rescue: 95_000,
  'outer-planet-transport': 4_200_000,
  'supply-shuttle': 380_000,
  'construction-repair': 210_000,
  'luna-mining-craft': 480_000,
  'belt-mining-craft': 480_000,
};

export const SHIP_WEEKLY_OPEX_DOCKED: Record<ShipType, number> = {
  'local-transport': 12_000,
  'earth-transport': 85_000,
  'luna-transport': 28_000,
  rescue: 18_000,
  'outer-planet-transport': 140_000,
  'supply-shuttle': 22_000,
  'construction-repair': 15_000,
  'luna-mining-craft': 32_000,
  'belt-mining-craft': 32_000,
};

const IDLE_SHIP_STATUSES = new Set(['under-repair', 'lost', 'worn', 'sold']);

/** Sum of weekly operating costs across the fleet — active rate for ships
 * mid-mission (any status besides docked/idle), docked rate for docked
 * ships (and a ship holding position waiting for a docking-bay slot —
 * space-station-addendum-docking-bay-capacity.md — it isn't burning fuel
 * on a run, closer to idling than active transit), nothing for retired/
 * inoperable ones. */
export function computeWeeklyShipOperatingExpense(ships: Ship[]): number {
  return ships.reduce((total, ship) => {
    if (IDLE_SHIP_STATUSES.has(ship.status)) return total;
    const rate =
      ship.status === 'docked' || ship.status === 'waiting-to-dock'
        ? SHIP_WEEKLY_OPEX_DOCKED[ship.type]
        : SHIP_WEEKLY_OPEX_ACTIVE[ship.type];
    return total + rate;
  }, 0);
}

// space-station-phase9-addendum-safety-net.md Part 1 — financial safety
// net. Once treasury goes negative, new discretionary spending (ring
// construction, equipment, AI logistics, orbital suites) is blocked until
// it recovers — propellant tanks are the one explicit exception, checked
// separately by engine/purchasing.ts, since they're what unlocks mining
// dispatch, the primary way out of debt. This never touches time/tick
// advancement — it's a spending gate, not a pause.
export function isRestrictedSpending(treasury: number): boolean {
  return treasury < 0;
}

export const RESTRICTED_SPENDING_MESSAGE =
  'Spending is restricted while the treasury is negative — recover to a positive treasury to resume. (Propellant tank purchases remain allowed.)';

// space-station-economics.md section 14 — the one general sell-price
// formula, shared by every sellable entity in the game (mining craft,
// station inventory equipment): sell price = purchase price ×
// condition_factor × age_factor. condition_factor 0.15 (worn out) to
// 0.85 (lightly used); age_factor 1.0 (new) declining to 0.4 after 30
// game-years, converted using this codebase's existing 52-week-year
// convention (e.g. engine/payroll.ts's UNION_NEGOTIATION_INTERVAL_WEEKS).
export const SELL_CONDITION_FACTOR_MIN = 0.15;
export const SELL_CONDITION_FACTOR_MAX = 0.85;
export const SELL_AGE_FACTOR_MIN = 0.4;
export const SELL_AGE_FACTOR_FULL_DEPRECIATION_WEEKS = 30 * 52;

export function computeSellValue(purchasePrice: number, condition: number, ageWeeks: number): number {
  const conditionFactor = SELL_CONDITION_FACTOR_MIN + condition * (SELL_CONDITION_FACTOR_MAX - SELL_CONDITION_FACTOR_MIN);
  const ageFactor = Math.max(
    SELL_AGE_FACTOR_MIN,
    1 - (ageWeeks / SELL_AGE_FACTOR_FULL_DEPRECIATION_WEEKS) * (1 - SELL_AGE_FACTOR_MIN)
  );
  return purchasePrice * conditionFactor * ageFactor;
}
