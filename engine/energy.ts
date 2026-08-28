// Station energy production/consumption/display — space-station-content-
// design.md Part 3's "Production, consumption, and display" subsection,
// added late and previously undefined. Four sources (PV array, Lagrange
// solar utility, fuel-burning generator backstop, alien quark-gluon-plasma
// batteries), demand from active rings plus a small cosmetic draw from
// small-craft activity, and a mild recoverable shortfall penalty mirroring
// the Part 1 financial-safety-net philosophy — never a hard blackout.
//
// Alien batteries reuse the existing `alien-energy-pod` equipment/inventory
// item (engine/equipmentCatalog.ts, engine/inventory.ts) rather than a new
// catalog entry — it's the same "quark-gluon" item Part 2's Megacorp
// monopoly and The Foundling's legendary find (prospector-discoveries.md
// section 5) already reference, just never given a gameplay function until
// now. Generator fuel is a new stationInventory item type (no EQUIPMENT_
// CATALOG entry / purchase-screen card exists for either PV/Lagrange
// expansion or generator fuel, since none of the three has commissioned
// art — engine/energy.ts exposes plain buy functions instead, and the
// Purchase screen renders bespoke text-only cards for them, the same way
// AiLogisticsCard/ProspectingCard aren't generic EquipmentCatalogEntry rows).
//
// Ring demand, PV/Lagrange expansion output, and generator fuel yield are
// now fixed values from space-station-addendum-energy-completion.md.
// Everything else below — fuel price ("Exact price not yet set... price it
// in a similar band to fuel-canister... unless a better anchor turns up" is
// the original doc's own explicit invitation), capacities, drift, penalty
// pacing — remains an undocumented pacing choice, documented inline, per
// this project's "tune freely" convention.
import type {
  Ring,
  Ship,
  StationEnergy,
  StationInventoryItem,
  StationLogEntry,
  BudgetLedgerEntry,
  Difficulty,
  SaveGame,
} from '../types';
import { generateId } from './id';
import { isRestrictedSpending, RESTRICTED_SPENDING_MESSAGE } from './economy';
import { getInventoryQuantity, consumeInventoryQuantity } from './inventory';
import { deriveHeatGenerated } from './ringPhysics';

// --- Demand ---

// space-station-addendum-energy-completion.md — a flat per-ring figure,
// replacing the earlier opex-derived 15-45 EU spread now that a real
// number is specified: "Each active ring demands 100 energy units/week."
export const RING_ENERGY_DEMAND_EU = 100;

export function deriveRingEnergyDemand(): number {
  return RING_ENERGY_DEMAND_EU;
}

// space-station-mining-operations.md section 3: "each launch/arrival —
// energy budget decreases ~0.2% of weekly station energy consumption...
// cosmetic-level small, no gameplay consequence." Counting this week's
// actual launch/dock transitions would require running the energy tick
// after the mining/vacation fleet advances, which need this week's energy
// penalty as an input first — to avoid that circular dependency, this uses
// last week's non-docked ship count as a continuous activity proxy instead
// of literal per-event counting. Given the doc's own "cosmetic, no
// gameplay consequence" framing, the approximation is fine.
const SMALL_CRAFT_DRAW_FACTOR = 0.002;

export function computeEnergyDemand(rings: Ring[], ships: Ship[]): number {
  const activeRingCount = rings.filter((r) => r.status === 'active').length;
  const ringDemand = activeRingCount * deriveRingEnergyDemand();
  const activeShipCount = ships.filter((s) => s.status !== 'docked').length;
  const smallCraftDemand = ringDemand * SMALL_CRAFT_DRAW_FACTOR * activeShipCount;
  return ringDemand + smallCraftDemand;
}

// --- Heat ---

// space-station-addendum-energy-completion.md — "confirm station energy
// consumption is actually being converted into the station's waste-heat
// figures... energy use should produce heat, not exist as a disconnected
// number." Tourist-arcade rings already get a heat recompute every tick
// (occupancy-scaled on top of the same deriveHeatGenerated, engine/
// tourism.ts); this covers every other active ring type, whose
// heatGenerated/heatRadiated previously stayed frozen at whatever value
// deriveHeatGenerated returned at construction time.
export function advanceRingHeat(rings: Ring[]): Ring[] {
  return rings.map((ring) => {
    if (ring.status !== 'active' || ring.type === 'tourist-arcade') return ring;
    const heatGenerated = deriveHeatGenerated(deriveRingEnergyDemand());
    return { ...ring, heatGenerated, heatRadiated: heatGenerated * ring.radiatorEfficiency };
  });
}

// --- Supply ---

// Station-built-in PV array, present from game start (not purchased).
export const STARTING_PV_ARRAY_CAPACITY = 200;

// space-station-economics.md section 7, "Starting PV array fill" — 60% /
// 50% / 40% by difficulty (the doc's m²/MW figures there are proportional
// across all three difficulties to the same ~50,300 m² / ~50.3 MW nameplate
// array regardless of difficulty, matching this module's flat
// STARTING_PV_ARRAY_CAPACITY-plus-per-difficulty-fill split — only the fill
// percentage varies, not installed capacity). Verified against the 3
// mandatory rings' combined demand (~54.25 EU): even hard doesn't start in
// an immediate shortfall — 200 * 0.40 * 0.74 = 59.2 EU of supply.
export const STARTING_SOLAR_FILL_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 0.6,
  moderate: 0.5,
  hard: 0.4,
};

// Delivered power vs nameplate capacity — real solar arrays never convert
// 100% of rated capacity to usable output; also gives fill some headroom to
// drift upward without ever exceeding nameplate.
const PV_CONVERSION_EFFICIENCY = 0.74;

// Fill drifts gently week to week (orbital/solar conditions) rather than
// staying fixed forever, then mean-reverts back toward a stable middle
// band — same "gentle drift and recover" idiom as station.massBalance.
const SOLAR_FILL_DRIFT_RANGE = 0.03;
const SOLAR_FILL_FLOOR = 0.3;
const SOLAR_FILL_CEILING = 0.95;
const SOLAR_FILL_MEAN_REVERSION_TARGET = 0.65;
const SOLAR_FILL_MEAN_REVERSION_STRENGTH = 0.05;

export function driftSolarFill(current: number): number {
  const meanReversion = (SOLAR_FILL_MEAN_REVERSION_TARGET - current) * SOLAR_FILL_MEAN_REVERSION_STRENGTH;
  const noise = (Math.random() * 2 - 1) * SOLAR_FILL_DRIFT_RANGE;
  const next = current + meanReversion + noise;
  return Math.max(SOLAR_FILL_FLOOR, Math.min(SOLAR_FILL_CEILING, next));
}

// A single alien-energy-pod's flat weekly EU contribution — "long-lasting,"
// so unlike PV/Lagrange it isn't fill-dependent at all. Reads as the best
// $/EU deal of the three purchasable sources, matching its framing as the
// expensive, aspirational endgame energy solution (Megacorp monopoly,
// achievement-worthy per Part 2 — see below for the achievement/monopoly
// scope note).
export const ALIEN_POD_ENERGY_OUTPUT = 40;

// The Foundling (prospector-discoveries.md section 5) grants a pod
// described as "4x the output of a standard alien energy pod" — no numeric
// field exists on StationInventoryItem to encode that multiplier
// distinctly from an ordinary pod's quantity, so this is a deliberate
// simplification: every owned pod (Foundling included) contributes the
// same flat ALIEN_POD_ENERGY_OUTPUT. Not modeled: the "achievement for
// affording one" (Part 2) — meaningful scope beyond what this task asked
// for. Megacorp's "occasional refusal to sell" monopoly mechanic is now
// modeled — see checkMegacorpRefusal below (space-station-addendum-
// megacorp-refusal.md).

// One unit of generator fuel, burned as needed (fractional consumption
// allowed, same as propellant), covers this many EU of shortfall.
// space-station-addendum-energy-completion.md: "one tank of generator fuel
// burns for 300 energy units total."
export const GENERATOR_FUEL_ENERGY_YIELD = 300;
// "price it in a similar band to fuel-canister" (fuel-canister is
// $1,200,000) — a round number in that band.
export const GENERATOR_FUEL_UNIT_PRICE = 1_000_000;
export const GENERATOR_FUEL_ITEM_TYPE = 'generator-fuel';
export const ALIEN_POD_ITEM_TYPE = 'alien-energy-pod';

// --- Megacorp refusal ---

// space-station-addendum-megacorp-refusal.md: "rare... an occasional
// inconvenience, not a frequent wall." Not specified in the doc — a pacing
// choice, picked so most purchase attempts go through, and a player buying
// several pods across a game will very likely see it at least once without
// it becoming a recurring obstacle.
const MEGACORP_REFUSAL_CHANCE = 0.08;

export interface MegacorpRefusalCheck {
  refused: boolean;
  save: SaveGame;
  message: string | null;
}

/** Checked at the top of every alien-energy-pod purchase attempt
 * (engine/purchasing.ts's buyEquipment). If a refusal is already active,
 * this attempt is refused too, with the same message and the real
 * remaining duration — no re-roll. Otherwise rolls a rare chance of a
 * fresh refusal, which (if it hits) sets the flag for 1 or 2 weeks,
 * chosen pseudorandomly, decremented once per weekly tick (engine/tick.ts). */
export function checkMegacorpRefusal(save: SaveGame): MegacorpRefusalCheck {
  const weeksRemaining = save.station.megacorpRefusalWeeksRemaining;
  if (weeksRemaining > 0) {
    return {
      refused: true,
      save,
      message: `Megacorp is refusing to sell alien energy pods to your station right now. Try again in ${weeksRemaining} week${weeksRemaining === 1 ? '' : 's'}.`,
    };
  }
  if (Math.random() < MEGACORP_REFUSAL_CHANCE) {
    const weeks = Math.random() < 0.5 ? 1 : 2;
    return {
      refused: true,
      save: { ...save, station: { ...save.station, megacorpRefusalWeeksRemaining: weeks } },
      message: `Megacorp has refused to sell you an alien energy pod this time. Try again in ${weeks} week${weeks === 1 ? '' : 's'}.`,
    };
  }
  return { refused: false, save, message: null };
}

// --- Shortfall penalty ---

// "a mild, visible, recoverable ring-efficiency penalty" — capped well
// short of crippling, and there's no per-ring output field to attach it to
// (rings don't have a generic "output" concept), so it's applied station-
// wide to the two variable income streams (tourism, mining) instead of a
// new per-ring field — see engine/tick.ts.
export const SHORTFALL_PENALTY_CAP = 0.15;
const SHORTFALL_PENALTY_RAMP = 0.3;
const SHORTFALL_PENALTY_RECOVERY_RATE = 0.02;

// Mirrors FINANCIAL_WARNING_WEEKS_OF_RUNWAY's "roughly 8 weeks" pattern
// (engine/tick.ts), shorter because generator fuel is a cheap, quickly
// restockable item compared to the whole-treasury runway that warning
// tracks.
export const ENERGY_WARNING_WEEKS_OF_RUNWAY = 4;

/** Current passive (non-generator) supply — exported for the Status
 * screen's energy panel, which reads live station state rather than the
 * demand/supply figures computed during the last tick (not persisted). */
export function computePassiveEnergySupply(stationEnergy: StationEnergy, podCount: number): number {
  const pvSupply = stationEnergy.pvArrayCapacity * stationEnergy.solarFillPercent * PV_CONVERSION_EFFICIENCY;
  const lagrangeSupply = stationEnergy.lagrangeCapacity;
  const podSupply = podCount * ALIEN_POD_ENERGY_OUTPUT;
  return pvSupply + lagrangeSupply + podSupply;
}

export interface EnergyTickResult {
  stationEnergy: StationEnergy;
  stationInventory: StationInventoryItem[];
  logEntries: StationLogEntry[];
  demand: number;
  supply: number;
  penaltyPercent: number;
}

export function advanceEnergy(
  rings: Ring[],
  ships: Ship[],
  stationEnergy: StationEnergy,
  stationInventory: StationInventoryItem[],
  nextDate: string
): EnergyTickResult {
  const totalDemand = computeEnergyDemand(rings, ships);
  const nextFill = driftSolarFill(stationEnergy.solarFillPercent);

  const podCount = getInventoryQuantity(stationInventory, ALIEN_POD_ITEM_TYPE);
  const passiveSupply = computePassiveEnergySupply({ ...stationEnergy, solarFillPercent: nextFill }, podCount);

  let nextInventory = stationInventory;
  let generatorSupply = 0;
  let usingGenerator = false;
  const passiveGap = totalDemand - passiveSupply;
  if (passiveGap > 0) {
    usingGenerator = true;
    const fuelAvailable = getInventoryQuantity(stationInventory, GENERATOR_FUEL_ITEM_TYPE);
    const fuelNeeded = passiveGap / GENERATOR_FUEL_ENERGY_YIELD;
    const fuelUsed = Math.min(fuelAvailable, fuelNeeded);
    if (fuelUsed > 0) {
      nextInventory = consumeInventoryQuantity(stationInventory, GENERATOR_FUEL_ITEM_TYPE, fuelUsed).items;
      generatorSupply = fuelUsed * GENERATOR_FUEL_ENERGY_YIELD;
    }
  }

  const totalSupply = passiveSupply + generatorSupply;
  const uncoveredGap = Math.max(0, totalDemand - totalSupply);

  let nextPenalty = stationEnergy.shortfallPenaltyPercent;
  if (uncoveredGap > 0) {
    const severity = totalDemand > 0 ? uncoveredGap / totalDemand : 0;
    nextPenalty = Math.min(SHORTFALL_PENALTY_CAP, nextPenalty + severity * SHORTFALL_PENALTY_RAMP);
  } else {
    nextPenalty = Math.max(0, nextPenalty - SHORTFALL_PENALTY_RECOVERY_RATE);
  }

  const logEntries: StationLogEntry[] = [];
  if (usingGenerator) {
    const fuelRemaining = getInventoryQuantity(nextInventory, GENERATOR_FUEL_ITEM_TYPE);
    // generatorSupply === 0 with usingGenerator true means fuel ran out
    // entirely this week (fuelUsed was 0 because none was available) — that
    // reads as "0 weeks left," not the Infinity a naive ratio would give
    // (0 remaining / 0 consumed), which would wrongly suppress the warning
    // in the single most urgent case: an active, uncovered shortfall with
    // no fuel at all to burn.
    const weeksOfFuelLeft = generatorSupply > 0 ? fuelRemaining / (generatorSupply / GENERATOR_FUEL_ENERGY_YIELD) : 0;
    if (weeksOfFuelLeft < ENERGY_WARNING_WEEKS_OF_RUNWAY) {
      logEntries.push({
        id: generateId(),
        date: nextDate,
        category: 'energy-warning',
        headline: 'Director of Engineering',
        body:
          uncoveredGap > 0
            ? `Station Director — solar and battery supply can't cover demand, and generator fuel reserves are critically low. Ring efficiency is being impacted until this is resolved.`
            : `Station Director — we're relying on the backup generator to cover demand, and fuel reserves are running low. Recommend purchasing more generator fuel soon.`,
        relatedEntityId: null,
        imageId: null,
      });
    }
  }

  return {
    stationEnergy: { ...stationEnergy, solarFillPercent: nextFill, shortfallPenaltyPercent: nextPenalty },
    stationInventory: nextInventory,
    logEntries,
    demand: totalDemand,
    supply: totalSupply,
    penaltyPercent: nextPenalty,
  };
}

// Applies the current energy shortfall penalty to a set of ledger entries'
// income-direction amounts (tourism/mining, via engine/tick.ts), since
// neither engine/tourism.ts nor engine/mining.ts needs to know about
// energy at all this way. Returns the scaled entries plus the total
// treasury reduction caused by the scaling, so the caller can fold it into
// nextTreasury alongside the entries' own (already-scaled) amounts.
export function scaleIncomeByPenalty(
  entries: BudgetLedgerEntry[],
  category: string,
  penaltyPercent: number
): { entries: BudgetLedgerEntry[]; treasuryReduction: number } {
  let treasuryReduction = 0;
  const scaled = entries.map((entry) => {
    if (entry.category !== category || entry.direction !== 'income' || penaltyPercent <= 0) return entry;
    const reduced = entry.amount * (1 - penaltyPercent);
    treasuryReduction += entry.amount - reduced;
    return { ...entry, amount: reduced };
  });
  return { entries: scaled, treasuryReduction };
}

// --- Purchases ---

// Repeatable capacity expansions, same idiom as buySuite/buyEquipment —
// no numbering, each purchase just adds capacity.
// space-station-addendum-energy-completion.md: "each PV expansion unit
// generates 40 energy units/week" and "one Lagrange-solar battery swap
// provides 150 energy units" — read as the per-purchase capacity add for
// each of these two flat, permanent expansions (the Lagrange utility's
// "battery swapping" is flavor language shared with the PV array's own
// original spec, not a separate consumable — see StationEnergy's own
// "deliberately NOT scaled by solarFillPercent... flat, steady output"
// comment in types/energy.ts).
export const PV_ARRAY_EXPANSION_COST = 150_000_000;
export const PV_ARRAY_EXPANSION_EU = 40;
export const LAGRANGE_EXPANSION_COST = 220_000_000;
export const LAGRANGE_EXPANSION_EU = 150;

export interface EnergyPurchaseResult {
  save: SaveGame;
  error: string | null;
}

export function buyPvArrayExpansion(save: SaveGame): EnergyPurchaseResult {
  if (isRestrictedSpending(save.station.treasury)) return { save, error: RESTRICTED_SPENDING_MESSAGE };
  if (save.station.treasury < PV_ARRAY_EXPANSION_COST) {
    return { save, error: `Cannot afford a PV array expansion (costs $${PV_ARRAY_EXPANSION_COST.toLocaleString()}).` };
  }
  const ledgerEntry: BudgetLedgerEntry = {
    id: generateId(),
    date: save.station.currentDate,
    category: 'energy-purchase',
    amount: PV_ARRAY_EXPANSION_COST,
    direction: 'expense',
    ringId: null,
  };
  return {
    error: null,
    save: {
      ...save,
      station: { ...save.station, treasury: save.station.treasury - PV_ARRAY_EXPANSION_COST },
      stationEnergy: {
        ...save.stationEnergy,
        pvArrayCapacity: save.stationEnergy.pvArrayCapacity + PV_ARRAY_EXPANSION_EU,
        pvExpansionsPurchased: save.stationEnergy.pvExpansionsPurchased + 1,
      },
      budgetLedger: [...save.budgetLedger, ledgerEntry],
    },
  };
}

export function buyLagrangeExpansion(save: SaveGame): EnergyPurchaseResult {
  if (isRestrictedSpending(save.station.treasury)) return { save, error: RESTRICTED_SPENDING_MESSAGE };
  if (save.station.treasury < LAGRANGE_EXPANSION_COST) {
    return { save, error: `Cannot afford a Lagrange solar utility expansion (costs $${LAGRANGE_EXPANSION_COST.toLocaleString()}).` };
  }
  const ledgerEntry: BudgetLedgerEntry = {
    id: generateId(),
    date: save.station.currentDate,
    category: 'energy-purchase',
    amount: LAGRANGE_EXPANSION_COST,
    direction: 'expense',
    ringId: null,
  };
  return {
    error: null,
    save: {
      ...save,
      station: { ...save.station, treasury: save.station.treasury - LAGRANGE_EXPANSION_COST },
      stationEnergy: { ...save.stationEnergy, lagrangeCapacity: save.stationEnergy.lagrangeCapacity + LAGRANGE_EXPANSION_EU },
      budgetLedger: [...save.budgetLedger, ledgerEntry],
    },
  };
}

export function buyGeneratorFuel(save: SaveGame, quantity: number): EnergyPurchaseResult {
  if (quantity < 1) return { save, error: 'Quantity must be at least 1.' };
  if (isRestrictedSpending(save.station.treasury)) return { save, error: RESTRICTED_SPENDING_MESSAGE };
  const totalCost = GENERATOR_FUEL_UNIT_PRICE * quantity;
  if (save.station.treasury < totalCost) {
    return { save, error: `Cannot afford generator fuel × ${quantity} (costs $${totalCost.toLocaleString()}).` };
  }
  const item: StationInventoryItem = {
    id: generateId(),
    category: 'equipment',
    itemType: GENERATOR_FUEL_ITEM_TYPE,
    acquiredDate: save.station.currentDate,
    condition: 1,
    purchaseCost: totalCost,
    currentSellValue: totalCost * 0.85,
    isListed: false,
    notes: quantity > 1 ? `Quantity: ${quantity}` : '',
    quantity,
  };
  const ledgerEntry: BudgetLedgerEntry = {
    id: generateId(),
    date: save.station.currentDate,
    category: 'energy-purchase',
    amount: totalCost,
    direction: 'expense',
    ringId: null,
  };
  return {
    error: null,
    save: {
      ...save,
      station: { ...save.station, treasury: save.station.treasury - totalCost },
      stationInventory: [...save.stationInventory, item],
      budgetLedger: [...save.budgetLedger, ledgerEntry],
    },
  };
}
