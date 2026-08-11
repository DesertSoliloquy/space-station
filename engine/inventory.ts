// Shared stockpile helpers for StationInventoryItem — Phase 6b needs a real
// "how many do we have" count for stackable consumables (propellant tanks)
// rather than just a row's presence/absence. Purchases can create several
// rows of the same itemType over time (one per purchase transaction); these
// helpers treat all matching rows as one combined stockpile.
import type { StationInventoryItem } from '../types';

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
