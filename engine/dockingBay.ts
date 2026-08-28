// space-station-addendum-docking-bay-capacity.md — a shared, station-wide
// limit on how many ships can be docked at once. Every ship type that
// actually reaches 'docked' status in this codebase (mining craft,
// Earth/Luna vacation transports) competes for the same physical bay
// space, so this is one pool, not per-type.
//
// Capacity scales with the mandatory docking-bay ring's `tier` field —
// dormant since Phase 1 (always 1, nothing ever changed it) — rather than
// a second ring, since ring construction is strictly one ring per slot
// per type (space-station-phase1-data-model.md section 2.2a): a literal
// second docking bay isn't buildable. The addendum's own framing
// ("purchasing another docking bay") is implemented as expanding this
// one ring's tier instead, which is why the expansion below only affects
// docking capacity — it isn't a general ring-tier system.
import type { Ring, Ship, SaveGame, BudgetLedgerEntry } from '../types';
import { generateId } from './id';
import { isRestrictedSpending, RESTRICTED_SPENDING_MESSAGE } from './economy';

// "8 ships, starting suggestion" — the addendum's own figure, not invented.
export const DOCKING_BAY_CAPACITY_PER_TIER = 8;

// Not specified in the doc (no price given for the expansion itself) — a
// pacing choice: the docking-bay ring's own full build cost is $600M
// (economics.md section 1); pricing an incremental tier expansion at
// roughly 40% of that reflects it being cheaper than building a ring from
// scratch while still a real capital expense.
export const DOCKING_BAY_EXPANSION_COST = 250_000_000;

export function findDockingBayRing(rings: Ring[]): Ring | null {
  return rings.find((r) => r.type === 'docking-bay') ?? null;
}

export function computeDockingBayCapacity(rings: Ring[]): number {
  const bay = findDockingBayRing(rings);
  if (!bay || bay.status !== 'active') return 0;
  return DOCKING_BAY_CAPACITY_PER_TIER * bay.tier;
}

export function countDockedShips(ships: Ship[]): number {
  return ships.filter((s) => s.status === 'docked').length;
}

/** Promotes up to as many 'waiting-to-dock' ships to 'docked' as there is
 * free capacity for, in array order (ships already accumulate in arrival/
 * creation order, so this is effectively oldest-waiting-first). Called
 * whenever a slot might have freed up: a redispatch, an expansion
 * purchase, or — since a Martian craft seizure (engine/factionEvents.ts)
 * can also remove a docked ship — as a catch-all at the end of every
 * weekly tick. */
export function promoteWaitingShips(ships: Ship[], rings: Ring[]): Ship[] {
  const capacity = computeDockingBayCapacity(rings);
  let freeSlots = capacity - countDockedShips(ships);
  if (freeSlots <= 0) return ships;

  return ships.map((ship) => {
    if (ship.status !== 'waiting-to-dock' || freeSlots <= 0) return ship;
    freeSlots -= 1;
    return { ...ship, status: 'docked' as const, location: 'docking-bay' };
  });
}

export interface DockingBayExpansionResult {
  save: SaveGame;
  error: string | null;
}

/** "Purchasing another docking bay" per the addendum — in practice, a
 * tier bump on the one mandatory docking-bay ring. Repeatable, uncapped,
 * same idiom as engine/energy.ts's buyPvArrayExpansion/buyLagrangeExpansion. */
export function expandDockingBay(save: SaveGame): DockingBayExpansionResult {
  const bay = findDockingBayRing(save.rings);
  if (!bay) return { save, error: 'No docking bay ring exists.' };
  if (isRestrictedSpending(save.station.treasury)) return { save, error: RESTRICTED_SPENDING_MESSAGE };
  if (save.station.treasury < DOCKING_BAY_EXPANSION_COST) {
    return { save, error: `Cannot afford a docking bay expansion (costs $${DOCKING_BAY_EXPANSION_COST.toLocaleString()}).` };
  }

  const nextRings = save.rings.map((r) => (r.id === bay.id ? { ...r, tier: r.tier + 1 } : r));
  const ledgerEntry: BudgetLedgerEntry = {
    id: generateId(),
    date: save.station.currentDate,
    category: 'docking-bay-expansion',
    amount: DOCKING_BAY_EXPANSION_COST,
    direction: 'expense',
    ringId: bay.id,
  };
  const expandedSave: SaveGame = {
    ...save,
    station: { ...save.station, treasury: save.station.treasury - DOCKING_BAY_EXPANSION_COST },
    rings: nextRings,
    budgetLedger: [...save.budgetLedger, ledgerEntry],
  };

  return {
    error: null,
    save: { ...expandedSave, ships: promoteWaitingShips(expandedSave.ships, expandedSave.rings) },
  };
}
