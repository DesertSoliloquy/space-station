// Shared stockpile helpers for StationInventoryItem — Phase 6b needs a real
// "how many do we have" count for stackable consumables (propellant tanks)
// rather than just a row's presence/absence. Purchases can create several
// rows of the same itemType over time (one per purchase transaction); these
// helpers treat all matching rows as one combined stockpile.
import type { StationInventoryItem } from '../types';
import { computeSellValue } from './economy';
import { weeksBetween } from './gameDate';
import { generateId } from './id';

// space-station-fix-expand-sell-screen.md — space-station-economics.md
// section 14's sellable item pool, restricted to itemTypes that actually
// exist as purchasable/ownable StationInventoryItem rows in this codebase.
// Two of the doc's named categories ("docking bay pod," "entire
// entertainment module") don't correspond to any purchasable item or
// ring-decommission mechanic anywhere in the codebase — no such item type
// exists to sell, so they're left out rather than invented. Operational
// consumables the station still needs (food-water, fuel-canister,
// generator-fuel, propellant, medical supplies, small-craft-bay) are
// deliberately excluded too, matching the doc's own curated pool rather
// than "sell everything you own."
export const SELLABLE_ITEM_LABELS: Record<string, string> = {
  'alien-energy-pod': 'Alien Energy Pod',
  'battery-pack': 'Battery Pack',
  'doughnut-machine': 'Doughnut Making Machine',
  'pizza-oven': 'Brick Pizza Oven',
  'nonfunctional-refrigeration-module': 'Refrigeration Module',
  'farming-equipment': 'Farming Equipment',
  'it-server-set': 'IT Server Hardware',
  'security-equipment': 'Security Equipment',
  'repair-parts-package': 'Repair Parts Package',
  'construction-materials-package': 'Construction Materials',
  'regolith-shielding-shipment': 'Regolith Shielding',
};

export function isSellableItemType(itemType: string): boolean {
  return itemType in SELLABLE_ITEM_LABELS;
}

/** space-station-economics.md section 14 — feeds the shared sell-price
 * formula (engine/economy.ts) with this item's own purchaseCost/condition
 * (already quantity-scaled — see buyEquipment's "one row per purchase"
 * idiom) and its real elapsed age (acquiredDate to the current game date),
 * unlike Ship, which tracks age as an accumulated per-event stat instead. */
export function computeStationInventoryItemSellValue(item: StationInventoryItem, currentDate: string): number {
  const ageWeeks = weeksBetween(item.acquiredDate, currentDate);
  return computeSellValue(item.purchaseCost, item.condition, ageWeeks);
}

export function getInventoryQuantity(items: StationInventoryItem[], itemType: string): number {
  return items.filter((i) => i.itemType === itemType).reduce((sum, i) => sum + i.quantity, 0);
}

export interface ConsumeResult {
  items: StationInventoryItem[];
  success: boolean;
}

/** Draws down `amount` units of `itemType`, oldest rows first. Partially-
 * consumed rows have purchaseCost/currentSellValue scaled proportionally
 * to their new quantity, so station worth (treasury + summed sell value)
 * stays accurate rather than overstating what's left. Fully-consumed rows
 * are zeroed out in place rather than removed — no entity in this codebase
 * supports deletion through the persistence layer, so this keeps things
 * consistent rather than adding a one-off exception. */
export function consumeInventoryQuantity(
  items: StationInventoryItem[],
  itemType: string,
  amount: number
): ConsumeResult {
  if (getInventoryQuantity(items, itemType) < amount) {
    return { items, success: false };
  }

  let remaining = amount;
  const matchingIdsOldestFirst = items
    .filter((i) => i.itemType === itemType && i.quantity > 0)
    .slice()
    .sort((a, b) => a.acquiredDate.localeCompare(b.acquiredDate))
    .map((i) => i.id);

  const nextItems = items.map((item) => ({ ...item }));
  for (const id of matchingIdsOldestFirst) {
    if (remaining <= 0) break;
    const item = nextItems.find((i) => i.id === id)!;
    const take = Math.min(item.quantity, remaining);
    const newQuantity = item.quantity - take;
    const scale = item.quantity > 0 ? newQuantity / item.quantity : 0;
    item.purchaseCost = item.purchaseCost * scale;
    item.currentSellValue = item.currentSellValue * scale;
    item.quantity = newQuantity;
    remaining -= take;
  }

  return { items: nextItems, success: true };
}

/** space-station-fix-resource-consumption-farming.md — draws down up to
 * `amount` units of `itemType`, oldest rows first, never failing and never
 * going negative: floors at whatever's actually on hand. Distinct from
 * consumeInventoryQuantity's all-or-nothing purchase-gate semantics, which
 * exist for point purchases (propellant per launch) that must fully clear
 * or not happen at all — this is for continuous weekly drain (food/water),
 * which should keep draining down to exactly zero and stay there, not
 * block. Returns how much was actually drawn down, so the caller can tell
 * a real shortfall (drained < amount) from a fully-covered week. */
export function drainInventoryQuantity(
  items: StationInventoryItem[],
  itemType: string,
  amount: number
): { items: StationInventoryItem[]; drained: number } {
  const onHand = getInventoryQuantity(items, itemType);
  const drained = Math.min(amount, onHand);
  if (drained <= 0) return { items, drained: 0 };
  return { items: consumeInventoryQuantity(items, itemType, drained).items, drained };
}

/** space-station-fix-resource-consumption-farming.md — adds `amount` units
 * of `itemType` (farming production), added to the oldest matching row
 * (reused even if it's been fully drained to 0 — consumeInventoryQuantity
 * zeroes rows out in place rather than removing them, so there's normally
 * already one to grow back into) or a fresh row if none exists at all.
 * `unitValue` prices the addition the same way a purchase would, so
 * currentSellValue/purchaseCost (and station worth) reflect farm-grown
 * stock consistently with store-bought stock rather than appearing free. */
export function growInventoryQuantity(
  items: StationInventoryItem[],
  itemType: string,
  amount: number,
  unitValue: number,
  acquiredDate: string
): StationInventoryItem[] {
  if (amount <= 0) return items;
  const addedValue = amount * unitValue;
  const existingIndex = items.findIndex((i) => i.itemType === itemType);
  if (existingIndex === -1) {
    return [
      ...items,
      {
        id: generateId(),
        category: 'consumable-durable',
        itemType,
        acquiredDate,
        condition: 1,
        purchaseCost: addedValue,
        currentSellValue: addedValue,
        isListed: false,
        notes: '',
        quantity: amount,
      },
    ];
  }
  return items.map((item, i) =>
    i !== existingIndex
      ? item
      : {
          ...item,
          quantity: item.quantity + amount,
          purchaseCost: item.purchaseCost + addedValue,
          currentSellValue: item.currentSellValue + addedValue,
        }
  );
}
