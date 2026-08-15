// Biweekly crew payroll and labor renegotiation (Phase 6a). Per the phase
// doc: "base pay rate × total crew (named leaders + pool numbers)" — a
// single blended rate, not per-department figures. Downstream
// morale/retention consequences of renegotiation don't exist until
// Phase 7, so this only needs to move the budget number correctly.
import type { SaveGame, Station } from '../types';
import { weeksBetween, addWeeks } from './gameDate';

// Per direct user request (not a design-doc figure): a union negotiation
// opens roughly once a year rather than being available on demand.
export const UNION_NEGOTIATION_INTERVAL_WEEKS = 52;

// space-station-economics.md section 3: $16,650,000/week across 3,200
// crew — the blended per-person weekly rate, used uniformly for both named
// leaders and pool crew per the phase 6a simplification.
export const BASE_WEEKLY_WAGE_PER_PERSON = 16_650_000 / 3_200;

export function getTotalCrewCount(save: SaveGame): number {
  return save.crewLeaders.length + save.crewPools.reduce((sum, pool) => sum + pool.count, 0);
}

/** Payroll runs every two game-weeks (content-design.md section 1.2), on
 * the founding week and every 2nd week after. */
export function isPayday(foundedDate: string, currentDate: string): boolean {
  return weeksBetween(foundedDate, currentDate) % 2 === 0;
}

export function computeBiweeklyPayroll(
  totalCrew: number,
  wageMultiplier: number,
  inflationIndex: number
): number {
  return totalCrew * BASE_WEEKLY_WAGE_PER_PERSON * 2 * wageMultiplier * inflationIndex;
}

/** A union negotiation isn't available on demand — it opens roughly once a
 * year (see UNION_NEGOTIATION_INTERVAL_WEEKS). ISO date strings sort
 * lexicographically, so plain string comparison is correct here. */
export function isUnionNegotiationActive(station: Pick<Station, 'currentDate' | 'nextUnionNegotiationDate'>): boolean {
  return station.currentDate >= station.nextUnionNegotiationDate;
}

export interface OfferRaiseResult {
  save: SaveGame;
  error: string | null;
}

/** Offers a raise beyond inflation — raisePercent is a whole-number
 * percentage (e.g. 5 for 5%), applied multiplicatively to wageMultiplier
 * so successive raises compound. Only available while a union negotiation
 * is active; taking the offer closes it until the next one, roughly a
 * year out. */
export function offerRaise(save: SaveGame, raisePercent: number): OfferRaiseResult {
  if (raisePercent <= 0) return { save, error: 'Raise must be greater than 0%.' };
  if (!isUnionNegotiationActive(save.station)) {
    return { save, error: 'No union negotiation is currently in progress.' };
  }
  return {
    error: null,
    save: {
      ...save,
      station: {
        ...save.station,
        wageMultiplier: save.station.wageMultiplier * (1 + raisePercent / 100),
        nextUnionNegotiationDate: addWeeks(save.station.currentDate, UNION_NEGOTIATION_INTERVAL_WEEKS),
      },
    },
  };
}
