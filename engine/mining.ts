// Mining commerce-loop engine — space-station-mining-operations.md and
// space-station-phase6b-mining-market.md, with the destination-locked
// propellant rule from space-station-phase6b-addendum-propellant.md.
import type { SaveGame, Ship, ShipType, MineralMarket, MineralType, BudgetLedgerEntry, StationLogEntry, StationInventoryItem, Difficulty } from '../types';
import { generateId } from './id';
import { getInventoryQuantity, consumeInventoryQuantity } from './inventory';
import { formatShipDisplayName, generateShipCallsign } from './shipNames';
import { isRestrictedSpending, RESTRICTED_SPENDING_MESSAGE } from './economy';
import { promoteWaitingShips, countDockedShips } from './dockingBay';

export type MiningDestination = 'luna' | 'belt';

// space-station-mining-operations.md section 4a — a craft's destination is
// fixed at the type level.
export const MINING_SHIP_TYPE_BY_DESTINATION: Record<MiningDestination, ShipType> = {
  luna: 'luna-mining-craft',
  belt: 'belt-mining-craft',
};

export function destinationForMiningShipType(type: ShipType): MiningDestination | null {
  if (type === 'luna-mining-craft') return 'luna';
  if (type === 'belt-mining-craft') return 'belt';
  return null;
}

export function isMiningShipType(type: ShipType): boolean {
  return type === 'luna-mining-craft' || type === 'belt-mining-craft';
}

// economics.md section 4 — same price for both craft types.
export const MINING_CRAFT_PRICE = 120_000_000;

// space-station-mining-operations.md section 5 — "Transport wear and
// retirement." A transport whose commerceLoopsCompleted reaches this
// threshold is flagged 'worn' on its next arrival instead of returning to
// 'docked', and becomes sellable rather than re-dispatchable.
export const WEAR_THRESHOLD_LOOPS: Record<Difficulty, number> = {
  easy: 400,
  moderate: 360,
  hard: 330,
};

// section 5's "Max transports" column — null means unlimited (Easy).
// Enforced as a combined cap across both craft types, since the doc gives
// one figure per difficulty rather than splitting it by type.
export const MAX_TRANSPORTS_BY_DIFFICULTY: Record<Difficulty, number | null> = {
  easy: null,
  moderate: 500,
  hard: 400,
};

// space-station-addendum-mining-wear.md — per the person's own direct
// instruction (these match the pre-mining-operations.md coarse trip-
// duration figures below, repurposed here for hull-age accumulation, a
// distinct flavor stat from the real simulated transit time that
// LOOP_DURATIONS drives).
export const AGE_WEEKS_PER_CYCLE: Record<MiningDestination, number> = {
  luna: 3,
  belt: 12,
};

// "at a 2:1 ratio between destinations: Luna -3% condition per cycle,
// Belt -6% per cycle. Starting suggestion, adjustable after playtesting."
export const CONDITION_LOSS_PER_CYCLE: Record<MiningDestination, number> = {
  luna: 0.03,
  belt: 0.06,
};

// space-station-economics.md "Sell price formula" / space-station-phase1-
// data-model.md: `sellValue = purchaseCost × conditionFactor × ageFactor`,
// conditionFactor 0.15 (worn out) to 0.85 (lightly used), ageFactor 1.0
// (new) declining to 0.4 after 30 game-years. Ship.condition is a raw
// 0.0-1.0 wear stat (1 = brand new), linearly mapped onto that 0.15-0.85
// band; Ship.age is in weeks (see AGE_WEEKS_PER_CYCLE), converted against
// a 52-week year (matching this codebase's existing convention, e.g.
// engine/payroll.ts's UNION_NEGOTIATION_INTERVAL_WEEKS).
const CONDITION_FACTOR_MIN = 0.15;
const CONDITION_FACTOR_MAX = 0.85;
const AGE_FACTOR_MIN = 0.4;
const AGE_FACTOR_FULL_DEPRECIATION_WEEKS = 30 * 52;

/** space-station-addendum-mining-wear.md — replaces the old flat $20M
 * placeholder (economics.md section 14's "Broken mining craft | Salvage
 * value | $8M–$35M" was previously just approximated at its midpoint,
 * since no per-ship age was tracked). By the time a craft actually
 * reaches its loop-count retirement threshold (hundreds of cycles),
 * condition has long since floored at 0 — so a genuinely-retired craft's
 * sell value lands near the low end of that documented range, which is
 * the intended outcome, not a bug to reconcile against the threshold. */
export function computeMiningCraftSellValue(ship: Ship): number {
  const conditionFactor = CONDITION_FACTOR_MIN + ship.condition * (CONDITION_FACTOR_MAX - CONDITION_FACTOR_MIN);
  const ageFactor = Math.max(
    AGE_FACTOR_MIN,
    1 - (ship.age / AGE_FACTOR_FULL_DEPRECIATION_WEEKS) * (1 - AGE_FACTOR_MIN)
  );
  return MINING_CRAFT_PRICE * conditionFactor * ageFactor;
}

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

/** Destination is no longer a caller choice — a craft's type fixes its
 * destination (space-station-mining-operations.md section 4a: "a Luna
 * craft only ever launches to Luna, a Belt craft only to Belt"). */
export function dispatchShip(save: SaveGame, shipId: string): DispatchResult {
  const ship = save.ships.find((s) => s.id === shipId);
  if (!ship) return { save, error: 'Ship not found.' };
  const destination = destinationForMiningShipType(ship.type);
  if (!destination) return { save, error: 'Only mining transports can be dispatched on a mining run.' };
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

  // space-station-addendum-docking-bay-capacity.md — dispatching always
  // frees the one docked slot this ship just left (the docked check
  // above guarantees it was occupying one), so a waiting ship (of any
  // type — the pool is shared) can take it immediately.
  const promotedShips = promoteWaitingShips(nextShips, save.rings);

  return {
    error: null,
    save: { ...save, ships: promotedShips, stationInventory: consumeResult.items },
  };
}

export interface MiningCraftPurchaseResult {
  save: SaveGame;
  error: string | null;
}

/** space-station-mining-operations.md section 4a — "Never actually
 * specified until now." A purchased craft starts docked, ready to launch
 * on a future tick. idInteger is unique across the whole fleet (not just
 * mining craft), matching how engine/vacations.ts's dispatchVacation
 * assigns ship ids. */
export function buyMiningCraft(save: SaveGame, destination: MiningDestination): MiningCraftPurchaseResult {
  const maxTransports = MAX_TRANSPORTS_BY_DIFFICULTY[save.station.difficulty];
  if (maxTransports !== null) {
    const ownedCount = save.ships.filter((s) => isMiningShipType(s.type) && s.status !== 'sold').length;
    if (ownedCount >= maxTransports) {
      return { save, error: `The fleet is at its maximum of ${maxTransports} mining craft for this difficulty.` };
    }
  }
  if (isRestrictedSpending(save.station.treasury)) return { save, error: RESTRICTED_SPENDING_MESSAGE };
  if (save.station.treasury < MINING_CRAFT_PRICE) {
    const destLabel = destination === 'luna' ? 'Luna' : 'Belt';
    return { save, error: `Cannot afford a ${destLabel} mining craft (costs $${MINING_CRAFT_PRICE.toLocaleString()}).` };
  }

  const nextIdInteger = save.ships.reduce((max, s) => Math.max(max, s.idInteger), 0) + 1;
  const ship: Ship = {
    id: generateId(),
    type: MINING_SHIP_TYPE_BY_DESTINATION[destination],
    status: 'docked',
    location: 'docking-bay',
    weeksUntilArrival: null,
    assignedCrewLeaderId: null,
    condition: 1,
    cargo: {},
    idInteger: nextIdInteger,
    callsign: generateShipCallsign(),
    commerceLoopsCompleted: 0,
    lifetimeValueDelivered: 0,
    firstLaunchDate: null,
    estimatedCargoValue: null,
    actualCargoValue: null,
    fuelConsumedTotal: 0,
    age: 0,
  };

  const ledgerEntry: BudgetLedgerEntry = {
    id: generateId(),
    date: save.station.currentDate,
    category: 'mining-craft-purchase',
    amount: MINING_CRAFT_PRICE,
    direction: 'expense',
    ringId: null,
  };

  return {
    error: null,
    save: {
      ...save,
      station: { ...save.station, treasury: save.station.treasury - MINING_CRAFT_PRICE },
      ships: [...save.ships, ship],
      budgetLedger: [...save.budgetLedger, ledgerEntry],
    },
  };
}

/** space-station-mining-operations.md section 5 — "On sale: the
 * transport's database row is marked status: 'sold' rather than deleted —
 * preserving the historical record for the lifetime Commerce Loop counter
 * and any station log entries that reference its ID." */
export function sellMiningCraft(save: SaveGame, shipId: string): MiningCraftPurchaseResult {
  const ship = save.ships.find((s) => s.id === shipId);
  if (!ship) return { save, error: 'Ship not found.' };
  if (ship.status !== 'worn') return { save, error: 'Only a worn transport can be sold.' };

  const sellValue = computeMiningCraftSellValue(ship);
  const nextShips = save.ships.map((s): Ship => (s.id === shipId ? { ...s, status: 'sold' } : s));
  const displayName = formatShipDisplayName(ship.idInteger, ship.callsign);
  const ledgerEntry: BudgetLedgerEntry = {
    id: generateId(),
    date: save.station.currentDate,
    category: 'mining-craft-sale',
    amount: sellValue,
    direction: 'income',
    ringId: null,
  };
  const logEntry: StationLogEntry = {
    id: generateId(),
    date: save.station.currentDate,
    category: 'mining',
    headline: `${displayName} sold`,
    body: `${displayName} was sold for $${Math.round(sellValue).toLocaleString()} after ${ship.commerceLoopsCompleted} commerce loops.`,
    relatedEntityId: ship.id,
    imageId: null,
  };

  return {
    error: null,
    save: {
      ...save,
      station: { ...save.station, treasury: save.station.treasury + sellValue },
      ships: nextShips,
      budgetLedger: [...save.budgetLedger, ledgerEntry],
      stationLog: [...save.stationLog, logEntry],
    },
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
 * settling arrivals. Called from the weekly tick.
 *
 * dockingBayCapacity defaults to Infinity (never queue) rather than being
 * required — callers that don't care about docking congestion (most
 * verify scripts) don't need to thread it through. */
export function advanceMiningFleet(
  ships: Ship[],
  mineralMarket: MineralMarket[],
  difficulty: Difficulty,
  nextDate: string,
  beltYieldReductionPercent = 0,
  dockingBayCapacity = Infinity
): MiningTickResult {
  const ledgerEntries: BudgetLedgerEntry[] = [];
  const stationLogEntries: StationLogEntry[] = [];
  let treasuryDelta = 0;
  const blendedIndex = computeBlendedMarketIndex(mineralMarket);
  // space-station-addendum-docking-bay-capacity.md — a running count
  // across this single pass, so two ships arriving in the same tick don't
  // both see the same one free slot as available to each of them.
  let dockedCount = countDockedShips(ships);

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
        const destination: MiningDestination = ship.status === 'inbound-luna' ? 'luna' : 'belt';
        const destinationLabel = destination === 'luna' ? 'Luna' : 'the asteroid belt';
        const displayName = formatShipDisplayName(ship.idInteger, ship.callsign);
        const nextLoopsCompleted = ship.commerceLoopsCompleted + 1;
        // space-station-addendum-mining-wear.md — accumulated once per
        // completed round trip, same trigger point as commerceLoopsCompleted.
        const nextAge = ship.age + AGE_WEEKS_PER_CYCLE[destination];
        const nextCondition = Math.max(0, ship.condition - CONDITION_LOSS_PER_CYCLE[destination]);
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

        // space-station-mining-operations.md section 5 — checked on
        // arrival (the only moment a transport would otherwise return to
        // 'docked'), so a craft that just crossed the wear threshold is
        // retired immediately rather than getting one more dispatch.
        const worn = nextLoopsCompleted >= WEAR_THRESHOLD_LOOPS[difficulty];
        if (worn) {
          stationLogEntries.push({
            id: generateId(),
            date: nextDate,
            category: 'mining',
            headline: `${displayName} reaches retirement threshold`,
            body: `${displayName} has completed ${nextLoopsCompleted} commerce loops and reached its retirement threshold — it may now be listed for sale.`,
            relatedEntityId: ship.id,
            imageId: null,
          });
        }

        // space-station-addendum-docking-bay-capacity.md — a worn craft
        // heads straight to the sell queue regardless of bay space (it's
        // not competing for a working slot); an active craft only docks
        // if there's room, otherwise it waits nearby rather than being
        // lost, turned away, or forced to dock anyway.
        let status: Ship['status'];
        if (worn) {
          status = 'worn';
        } else if (dockedCount < dockingBayCapacity) {
          status = 'docked';
          dockedCount += 1;
        } else {
          status = 'waiting-to-dock';
          stationLogEntries.push({
            id: generateId(),
            date: nextDate,
            category: 'mining',
            headline: `${displayName} holding for a docking slot`,
            body: `${displayName} has returned but the docking bay is at capacity — it's holding position nearby until a slot opens up.`,
            relatedEntityId: ship.id,
            imageId: null,
          });
        }

        return {
          ...ship,
          status,
          location: status === 'waiting-to-dock' ? 'holding-pattern' : ship.location,
          weeksUntilArrival: null,
          estimatedCargoValue: null,
          actualCargoValue: null,
          commerceLoopsCompleted: nextLoopsCompleted,
          lifetimeValueDelivered: ship.lifetimeValueDelivered + saleValue,
          age: nextAge,
          condition: nextCondition,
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

const OUTBOUND_OR_MINING_STATUSES = new Set(['outbound-luna', 'outbound-belt', 'mining-luna', 'mining-belt']);
const INBOUND_STATUSES = new Set(['inbound-luna', 'inbound-belt']);

/** space-station-mining-operations.md section 7 — the Transportation
 * Director's live status report, given at every morning meeting.
 * Rendered fresh from current state rather than stored as a StationLogEntry
 * — unlike the financial-warning/energy-warning pattern (which fire
 * conditionally and are worth a permanent log record), this is an
 * unconditional weekly dashboard readout that would otherwise flood the
 * station log with a near-identical entry every single week for the whole
 * 100-year game. */
export function buildTransportationDirectorBriefing(ships: Ship[], stationInventory: StationInventoryItem[]): string[] {
  const miningShips = ships.filter((s) => isMiningShipType(s.type));
  const docked = miningShips.filter((s) => s.status === 'docked');
  const outbound = miningShips.filter((s) => OUTBOUND_OR_MINING_STATUSES.has(s.status));
  const inbound = miningShips.filter((s) => INBOUND_STATUSES.has(s.status));
  const inboundValue = inbound.reduce((sum, s) => sum + (s.estimatedCargoValue ?? 0), 0);
  const worn = miningShips.filter((s) => s.status === 'worn');

  const lines: string[] = [
    `Station Director, we currently have ${docked.length} mining transports docked, ${outbound.length} outbound, and ${inbound.length} returning. Inbound cargo is estimated at $${Math.round(inboundValue).toLocaleString()}.`,
  ];

  if (worn.length > 0) {
    lines.push(`${worn.length} transport(s) have reached retirement threshold and may be listed for sale.`);
  }

  const dockedLuna = docked.filter((s) => s.type === 'luna-mining-craft').length;
  const dockedBelt = docked.filter((s) => s.type === 'belt-mining-craft').length;
  const waterTanks = getInventoryQuantity(stationInventory, PROPELLANT_REQUIREMENT.luna.itemType);
  const leadTanks = getInventoryQuantity(stationInventory, PROPELLANT_REQUIREMENT.belt.itemType);
  const shortages: string[] = [];
  if (dockedLuna > 0 && waterTanks < dockedLuna * PROPELLANT_REQUIREMENT.luna.count) {
    shortages.push(`we have ${waterTanks} water tanks for ${dockedLuna} docked Luna transports`);
  }
  if (dockedBelt > 0 && leadTanks < dockedBelt * PROPELLANT_REQUIREMENT.belt.count) {
    shortages.push(`${leadTanks} lead-208 tanks for ${dockedBelt} docked Belt transports`);
  }
  if (shortages.length > 0) {
    lines.push(`Fuel reserves are low — ${shortages.join(', and ')}.`);
  }

  return lines;
}
