// Mining commerce-loop engine — space-station-mining-operations.md and
// space-station-phase6b-mining-market.md, with the destination-locked
// propellant rule from space-station-phase6b-addendum-propellant.md.
import type { SaveGame, Ship, MineralMarket, MineralType, BudgetLedgerEntry, StationLogEntry, Difficulty } from '../types';
import { generateId } from './id';
import { getInventoryQuantity, consumeInventoryQuantity } from './inventory';
import { formatShipDisplayName } from './shipNames';

export type MiningDestination = 'luna' | 'belt';

// space-station-mining-operations.md section 2 — full loop timeline. This
// supersedes the single "Luna 3 weeks / Belt 12 weeks" trip-duration
// figures in space-station-economics.md section 5 and
// space-station-phase1-data-model.md, which read as an earlier, coarser
// pass predating this doc's detailed outbound/mining/inbound breakdown —
// mining-operations.md is this phase's named primary source, so its more
// granular numbers win.
export const LOOP_DURATIONS: Record<MiningDestination, { outbound: number; mining: number; inbound: number }> = {
  luna: { outbound: 3, mining: 1, inbound: 3 },
  belt: { outbound: 9, mining: 2, inbound: 9 },
};

// space-station-economics.md section 5 — base gross value per trip, before
// the difficulty yield multiplier and jitter.
export const BASE_GROSS_VALUE: Record<MiningDestination, number> = {
  luna: 8_000_000,
  belt: 48_000_000,
};

// space-station-economics.md section 5 — "Easy 600%, Medium 500%, Hard 400%".
export const YIELD_MULTIPLIER_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 6,
  moderate: 5,
  hard: 4,
};

// space-station-economics.md section 5, "Jitter factor": ±20% uniform
// random multiplier. Reused here for the mineral market's own per-tick
// drift too, per phase 6b instruction #6 ("the jitter factor from
// economics.md section 5").
export const JITTER_FACTOR = 0.2;

// space-station-phase6b-addendum-propellant.md — destination-locked
// propellant, fixed type and count, no player choice at dispatch time.
export const PROPELLANT_REQUIREMENT: Record<MiningDestination, { itemType: string; label: string; count: number }> = {
  luna: { itemType: 'propellant-tank-water', label: 'water', count: 2 },
  belt: { itemType: 'propellant-tank-lead208', label: 'lead-208', count: 2 },
};

// space-station-economics.md section 5 — mineral breakdown of gross trip value.
export const MINERAL_BREAKDOWN: Record<MineralType, number> = {
  iron: 0.3,
  aluminum: 0.2,
  nickel: 0.15,
  copper: 0.1,
  zinc: 0.08,
  silver: 0.07,
  gold: 0.05,
  'rare-earths': 0.05,
};

export interface DispatchResult {
  save: SaveGame;
  error: string | null;
}

export function dispatchShip(save: SaveGame, shipId: string, destination: MiningDestination): DispatchResult {
  const ship = save.ships.find((s) => s.id === shipId);
  if (!ship) return { save, error: 'Ship not found.' };
  if (ship.type !== 'mining') return { save, error: 'Only mining transports can be dispatched on a mining run.' };
  if (ship.status !== 'docked') return { save, error: 'This ship is not currently docked.' };

  const requirement = PROPELLANT_REQUIREMENT[destination];
  const available = getInventoryQuantity(save.stationInventory, requirement.itemType);
  if (available < requirement.count) {
    const destLabel = destination === 'luna' ? 'Luna' : 'Belt';
    return {
      save,
      error: `${destLabel} missions need ${requirement.count} ${requirement.label} tanks — you have ${available}. Buy some from the purchase screen first.`,
    };
  }

  const consumeResult = consumeInventoryQuantity(save.stationInventory, requirement.itemType, requirement.count);

  const nextShips = save.ships.map((s): Ship =>
    s.id === shipId
      ? {
          ...s,
          status: destination === 'luna' ? 'outbound-luna' : 'outbound-belt',
          weeksUntilArrival: LOOP_DURATIONS[destination].outbound,
          firstLaunchDate: s.firstLaunchDate ?? save.station.currentDate,
          fuelConsumedTotal: s.fuelConsumedTotal + requirement.count,
        }
      : s
  );

  return {
    error: null,
    save: { ...save, ships: nextShips, stationInventory: consumeResult.items },
  };
}

/** yieldReductionPercent (0-100+) — active Martian mining incidents
 * (space-station-content-design.md 5.5), computed by
 * engine/factionEvents.ts's computeActiveBeltYieldReductionPercent and
 * meaningful for belt trips only. */
export function rollCargoValue(destination: MiningDestination, difficulty: Difficulty, yieldReductionPercent = 0): number {
  const base = BASE_GROSS_VALUE[destination] * YIELD_MULTIPLIER_BY_DIFFICULTY[difficulty];
  const jitter = 1 + (Math.random() * 2 - 1) * JITTER_FACTOR;
  const reductionMultiplier = destination === 'belt' ? Math.max(0, 1 - yieldReductionPercent / 100) : 1;
  return base * jitter * reductionMultiplier;
}

/** Weighted blend of every mineral's current price index (1.0 = baseline),
 * using the fixed cargo-composition breakdown as weights. This is what
 * "sold at the current market price, not a fixed price" resolves to, since
 * no per-kilogram dollar price is specified anywhere — the trip's dollar
 * value is already fully determined by rollCargoValue(); the market index
 * scales that value up or down at the moment of sale. */
export function computeBlendedMarketIndex(mineralMarket: MineralMarket[]): number {
  if (mineralMarket.length === 0) return 1;
  return mineralMarket.reduce((sum, m) => sum + m.currentPrice * (MINERAL_BREAKDOWN[m.mineralType] ?? 0), 0);
}

export function driftMineralMarket(mineralMarket: MineralMarket[], currentDate: string): MineralMarket[] {
  return mineralMarket.map((market) => {
    const step = (Math.random() * 2 - 1) * JITTER_FACTOR;
    const nextPrice = Math.max(0.3, Math.min(2, market.currentPrice * (1 + step)));
    return {
      ...market,
      currentPrice: nextPrice,
      priceHistory: [...market.priceHistory, { date: currentDate, price: nextPrice }],
    };
  });
}

export interface MiningTickResult {
  ships: Ship[];
  treasuryDelta: number;
  ledgerEntries: BudgetLedgerEntry[];
  stationLogEntries: StationLogEntry[];
}

/** Advances every mining ship's loop by one week, transitioning phases and
 * settling arrivals. Called from the weekly tick. */
export function advanceMiningFleet(
  ships: Ship[],
  mineralMarket: MineralMarket[],
  difficulty: Difficulty,
  nextDate: string,
  beltYieldReductionPercent = 0
): MiningTickResult {
  const ledgerEntries: BudgetLedgerEntry[] = [];
  const stationLogEntries: StationLogEntry[] = [];
  let treasuryDelta = 0;
  const blendedIndex = computeBlendedMarketIndex(mineralMarket);

  const nextShips = ships.map((ship): Ship => {
    if (ship.weeksUntilArrival === null) return ship;
    const remaining = ship.weeksUntilArrival - 1;
    if (remaining > 0) return { ...ship, weeksUntilArrival: remaining };

    switch (ship.status) {
      case 'outbound-luna':
        return { ...ship, status: 'mining-luna', weeksUntilArrival: LOOP_DURATIONS.luna.mining };
      case 'outbound-belt':
        return { ...ship, status: 'mining-belt', weeksUntilArrival: LOOP_DURATIONS.belt.mining };
      case 'mining-luna': {
        const value = rollCargoValue('luna', difficulty);
        return {
          ...ship,
          status: 'inbound-luna',
          weeksUntilArrival: LOOP_DURATIONS.luna.inbound,
          estimatedCargoValue: value,
          actualCargoValue: value,
        };
      }
      case 'mining-belt': {
        const value = rollCargoValue('belt', difficulty, beltYieldReductionPercent);
        return {
          ...ship,
          status: 'inbound-belt',
          weeksUntilArrival: LOOP_DURATIONS.belt.inbound,
          estimatedCargoValue: value,
          actualCargoValue: value,
        };
      }
      case 'inbound-luna':
      case 'inbound-belt': {
        const saleValue = (ship.actualCargoValue ?? 0) * blendedIndex;
        treasuryDelta += saleValue;
        const destinationLabel = ship.status === 'inbound-luna' ? 'Luna' : 'the asteroid belt';
        const displayName = formatShipDisplayName(ship.idInteger, ship.callsign);
        ledgerEntries.push({
          id: generateId(),
          date: nextDate,
          category: 'mining-income',
          amount: saleValue,
          direction: 'income',
          ringId: null,
        });
        stationLogEntries.push({
          id: generateId(),
          date: nextDate,
          category: 'mining',
          headline: `${displayName} returns from ${destinationLabel}`,
          body: `${displayName} has returned from ${destinationLabel} with a cargo valued at $${Math.round(saleValue).toLocaleString()}.`,
          relatedEntityId: ship.id,
          imageId: null,
        });
        return {
          ...ship,
          status: 'docked',
          weeksUntilArrival: null,
          estimatedCargoValue: null,
          actualCargoValue: null,
          commerceLoopsCompleted: ship.commerceLoopsCompleted + 1,
          lifetimeValueDelivered: ship.lifetimeValueDelivered + saleValue,
        };
      }
      default:
        return ship;
    }
  });

  return { ships: nextShips, treasuryDelta, ledgerEntries, stationLogEntries };
}

/** Cosmetic-only display estimate — mining-operations.md section 1: shown
 * with ±1-3% jitter around the real (already-locked-in) actualCargoValue,
 * re-rolled each time it's displayed rather than stored. */
export function getDisplayCargoEstimate(actualCargoValue: number): number {
  const jitter = 1 + (Math.random() * 2 - 1) * 0.03;
  return actualCargoValue * jitter;
}
