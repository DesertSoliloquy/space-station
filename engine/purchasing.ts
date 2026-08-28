// Equipment purchasing (Phase 6a — space-station-phase6a-purchasing.md).
// Pure, DB-free, same style as the rest of the engine layer.
import type { SaveGame, StationInventoryItem, BudgetLedgerEntry, Milestone } from '../types';
import { EQUIPMENT_CATALOG, AI_LOGISTICS_TIERS, type AiLogisticsTier } from './equipmentCatalog';
import { generateId } from './id';
import { isRestrictedSpending, RESTRICTED_SPENDING_MESSAGE } from './economy';
import { PROPELLANT_REQUIREMENT } from './mining';
import { checkMilestones } from './milestones';
import { ALIEN_POD_ITEM_TYPE, checkMegacorpRefusal } from './energy';

// space-station-phase9-addendum-safety-net.md Part 1 — the one explicit
// exception to restricted spending, derived from the same source mining
// dispatch itself reads (engine/mining.ts) rather than duplicating the
// item-type strings, so the two can't drift apart.
const PROPELLANT_SLUGS = new Set(Object.values(PROPELLANT_REQUIREMENT).map((r) => r.itemType));

export interface PurchaseResult {
  save: SaveGame;
  error: string | null;
  /** space-station-addendum-achievements.md — any achievement(s) unlocked
   * by this specific purchase, so the caller can show an immediate
   * notification rather than waiting for the next weekly tick's own
   * checkMilestones() pass to catch it. Always present, usually empty. */
  newlyUnlocked: Milestone[];
}

/** Buys `quantity` of one variant of a catalog item. A single StationInventoryItem
 * row is created for the whole purchase (purchaseCost = unitPrice × quantity) —
 * the data model tracks condition/depreciation per acquisition, not per unit. */
export function buyEquipment(save: SaveGame, slug: string, variantIndex: number, quantity: number): PurchaseResult {
  const entry = EQUIPMENT_CATALOG.find((e) => e.slug === slug);
  if (!entry) return { save, error: `Unknown item "${slug}".`, newlyUnlocked: [] };
  if (variantIndex < 0 || variantIndex >= entry.variantCount) {
    return { save, error: 'Invalid variant selection.', newlyUnlocked: [] };
  }
  if (quantity < 1) return { save, error: 'Quantity must be at least 1.', newlyUnlocked: [] };

  // space-station-addendum-megacorp-refusal.md — checked before the normal
  // affordability logic, since a refusal is the seller saying no, not a
  // question of whether the player can pay. One roll per purchase attempt
  // (this call), not per unit within `quantity` — matches this function's
  // own "a single StationInventoryItem row for the whole purchase" idiom.
  if (slug === ALIEN_POD_ITEM_TYPE) {
    const refusal = checkMegacorpRefusal(save);
    if (refusal.refused) {
      return { save: refusal.save, error: refusal.message, newlyUnlocked: [] };
    }
  }

  const restricted = isRestrictedSpending(save.station.treasury);
  const isExemptPropellant = restricted && PROPELLANT_SLUGS.has(slug);
  if (restricted && !isExemptPropellant) {
    return { save, error: RESTRICTED_SPENDING_MESSAGE, newlyUnlocked: [] };
  }

  const totalCost = entry.unitPrice * quantity;
  // While restricted, treasury is already negative — the ordinary
  // affordability check would always fail for propellant too, defeating
  // the whole point of exempting it (space-station-phase9-addendum-
  // safety-net.md: "blocking it would remove the player's actual recovery
  // path"). So propellant is allowed to push treasury further negative in
  // this one case; the normal check still applies once treasury recovers.
  if (!isExemptPropellant && save.station.treasury < totalCost) {
    return { save, error: `Cannot afford ${entry.label} × ${quantity} (costs $${totalCost.toLocaleString()}).`, newlyUnlocked: [] };
  }

  const item: StationInventoryItem = {
    id: generateId(),
    category: entry.inventoryCategory,
    itemType: entry.slug,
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
    category: 'equipment-purchase',
    amount: totalCost,
    direction: 'expense',
    ringId: null,
  };

  const purchasedSave: SaveGame = {
    ...save,
    station: { ...save.station, treasury: save.station.treasury - totalCost },
    stationInventory: [...save.stationInventory, item],
    budgetLedger: [...save.budgetLedger, ledgerEntry],
  };
  const milestoneCheck = checkMilestones(purchasedSave);

  return { error: null, save: milestoneCheck.save, newlyUnlocked: milestoneCheck.newlyUnlocked };
}

/** AI logistics is a tiered subscription (1/4/12 weeks), not a per-unit buy. */
export function buyAiLogistics(save: SaveGame, weeks: AiLogisticsTier['weeks']): PurchaseResult {
  const tier = AI_LOGISTICS_TIERS.find((t) => t.weeks === weeks);
  if (!tier) return { save, error: `Invalid AI logistics tier: ${weeks} weeks.`, newlyUnlocked: [] };
  if (isRestrictedSpending(save.station.treasury)) {
    return { save, error: RESTRICTED_SPENDING_MESSAGE, newlyUnlocked: [] };
  }
  if (save.station.treasury < tier.price) {
    return { save, error: `Cannot afford ${weeks} week(s) of AI logistics (costs $${tier.price.toLocaleString()}).`, newlyUnlocked: [] };
  }

  const item: StationInventoryItem = {
    id: generateId(),
    category: 'consumable-durable',
    itemType: 'ai-logistics-contract',
    acquiredDate: save.station.currentDate,
    condition: 1,
    purchaseCost: tier.price,
    currentSellValue: 0, // a service subscription, not a resellable asset
    isListed: false,
    notes: `${weeks} week(s) of AI logistics coverage`,
    quantity: 1,
  };

  const ledgerEntry: BudgetLedgerEntry = {
    id: generateId(),
    date: save.station.currentDate,
    category: 'ai-logistics-contract',
    amount: tier.price,
    direction: 'expense',
    ringId: null,
  };

  const purchasedSave: SaveGame = {
    ...save,
    station: { ...save.station, treasury: save.station.treasury - tier.price },
    stationInventory: [...save.stationInventory, item],
    budgetLedger: [...save.budgetLedger, ledgerEntry],
  };
  const milestoneCheck = checkMilestones(purchasedSave);

  return { error: null, save: milestoneCheck.save, newlyUnlocked: milestoneCheck.newlyUnlocked };
}
