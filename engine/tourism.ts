// Tourist ring occupancy and revenue — space-station-economics.md section 2
// ("Tourism — the primary income engine"). Every ring gets 3 RingLevel
// entries (see ringPhysics.ts's deriveRingLevels), but guest occupancy only
// ever applies to a tourist-arcade ring's levels — every other ring type's
// levels stay at guestCount: 0 forever. This was fully speced in the
// design doc but never actually built until now: tourist reviews existed
// as flavor text, but no occupancy was tracked and no income was earned.
import type { Ring, BudgetLedgerEntry } from '../types';
import { generateId } from './id';
import { deriveHeatGenerated } from './ringPhysics';
import { deriveRingEnergyDemand } from './energy';

export const TOURIST_ROOMS_PER_LEVEL = 200;

// space-station-economics.md section 2 — per-level weekly rate, index 0-2
// matching Level 1 (0.4g) / Level 2 (0.7g) / Level 3 (1.0g).
export const TOURIST_LEVEL_WEEKLY_RATE: [number, number, number] = [180_000, 240_000, 320_000];
export const TOURIST_LEVEL_GRAVITY_LABEL: [string, string, string] = ['0.4g', '0.7g', '1.0g'];

// space-station-economics.md section 2 — food ($4,200) + water ($800) +
// medical/consumables ($600), all-inclusive per guest per week.
export const TOURIST_COST_PER_GUEST_PER_WEEK = 4_200 + 800 + 600;

// Derived from section 2's stay-length distribution (not invented): mean
// stay = 1wk×20% + 3wk×35% + 8wk×25% + 18wk×12% + 36wk×8%, using each
// bucket's midpoint and this project's standing "1 month = 4 weeks"
// convention (engine/suites.ts). A guest's weekly checkout probability is
// the inverse of their mean stay.
const MEAN_STAY_WEEKS = 1 * 0.2 + 3 * 0.35 + 8 * 0.25 + 18 * 0.12 + 36 * 0.08;
export const TOURIST_WEEKLY_CHECKOUT_RATE = 1 / MEAN_STAY_WEEKS;

// Not specified in any design doc (unlike orbital suites' documented
// 85-90% re-rental chance) — a pacing choice, picked so occupancy ramps up
// gradually after construction rather than saturating instantly, and
// settles at a steady state (booking-rate × vacancy ≈ checkout-rate ×
// occupancy) of roughly 55% — matching the "get to 50% occupancy" framing
// in economics.md's example success path.
export const TOURIST_WEEKLY_BOOKING_RATE_OF_VACANCY = 0.15;

// Also not specified — a pacing choice: at full occupancy, a tourist-
// arcade ring's heat generation is 50% higher than its unoccupied
// baseline (guests and their amenities draw power / generate body heat),
// scaling linearly with occupancy. Every other ring type is unaffected —
// heatGenerated stays the static per-type figure from deriveHeatGenerated.
const TOURIST_HEAT_OCCUPANCY_MULTIPLIER = 0.5;

/** Each currently-filled room independently rolls whether its guest checks
 * out this week; each room still vacant afterward independently rolls
 * whether a new guest books it. Simple per-room rolls rather than a single
 * aggregate rate — clearer to read, and 200 rolls/level/tick is trivial. */
function advanceLevelOccupancy(currentGuestCount: number): number {
  let occupied = 0;
  for (let i = 0; i < currentGuestCount; i++) {
    if (Math.random() >= TOURIST_WEEKLY_CHECKOUT_RATE) occupied++;
  }
  const vacancies = TOURIST_ROOMS_PER_LEVEL - occupied;
  for (let i = 0; i < vacancies; i++) {
    if (Math.random() < TOURIST_WEEKLY_BOOKING_RATE_OF_VACANCY) occupied++;
  }
  return occupied;
}

export interface TourismTickResult {
  rings: Ring[];
  ledgerEntries: BudgetLedgerEntry[];
  treasuryDelta: number;
}

export function advanceTourism(rings: Ring[], nextDate: string): TourismTickResult {
  let totalRevenue = 0;
  let totalGuestCost = 0;

  const nextRings = rings.map((ring): Ring => {
    if (ring.type !== 'tourist-arcade' || ring.status !== 'active') return ring;

    const nextLevels = ring.levels.map((level, levelIndex) => {
      const guestCount = advanceLevelOccupancy(level.guestCount);
      const rate = TOURIST_LEVEL_WEEKLY_RATE[levelIndex] ?? TOURIST_LEVEL_WEEKLY_RATE[0];
      totalRevenue += guestCount * rate;
      totalGuestCost += guestCount * TOURIST_COST_PER_GUEST_PER_WEEK;
      return { ...level, guestCount };
    });

    const totalGuests = nextLevels.reduce((sum, l) => sum + l.guestCount, 0);
    const baseHeatGenerated = deriveHeatGenerated(deriveRingEnergyDemand());
    const occupancyFactor = ring.capacityGuests > 0 ? totalGuests / ring.capacityGuests : 0;
    const heatGenerated = baseHeatGenerated * (1 + TOURIST_HEAT_OCCUPANCY_MULTIPLIER * occupancyFactor);

    return {
      ...ring,
      levels: nextLevels,
      heatGenerated,
      heatRadiated: heatGenerated * ring.radiatorEfficiency,
    };
  });

  const ledgerEntries: BudgetLedgerEntry[] = [];
  if (totalRevenue > 0) {
    ledgerEntries.push({
      id: generateId(),
      date: nextDate,
      category: 'tourism-income',
      amount: totalRevenue,
      direction: 'income',
      ringId: null,
    });
  }
  if (totalGuestCost > 0) {
    ledgerEntries.push({
      id: generateId(),
      date: nextDate,
      category: 'tourism-guest-costs',
      amount: totalGuestCost,
      direction: 'expense',
      ringId: null,
    });
  }

  return { rings: nextRings, ledgerEntries, treasuryDelta: totalRevenue - totalGuestCost };
}

/** Sum of current guests across every active tourist-arcade ring — for the
 * Status screen's station-wide tourist count. */
export function getTotalTouristsOnStation(rings: Ring[]): number {
  return rings
    .filter((r) => r.type === 'tourist-arcade' && r.status === 'active')
    .reduce((sum, r) => sum + r.levels.reduce((levelSum, l) => levelSum + l.guestCount, 0), 0);
}
