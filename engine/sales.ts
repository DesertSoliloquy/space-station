// The general Sell screen — space-station-fix-expand-sell-screen.md /
// space-station-economics.md section 14. "Staff meeting approval is
// required before selling," so listing an item creates a pending
// MorningMeetingTask (source: 'equipment-sale', negative cost — approving
// grants the sale proceeds, the same "negative cost = income" idiom
// already used for Megacorp help) rather than selling immediately. The
// actual inventory removal and station log entry happen on approval, in
// engine/taskSideEffects.ts, mirroring every other task-driven side
// effect in this codebase.
import type { SaveGame, MorningMeetingTask } from '../types';
import { generateId } from './id';
import { computeStationInventoryItemSellValue, isSellableItemType, SELLABLE_ITEM_LABELS } from './inventory';

// Short — this is a listing request, not a multi-week negotiation; the
// approve/reject decision itself is what the player is actually waiting
// on, not the timeframe countdown.
const SELL_TASK_TIMEFRAME_WEEKS = 1;

export interface ListForSaleResult {
  save: SaveGame;
  error: string | null;
}

/** Creates a pending equipment-sale task for one station-inventory row.
 * Rejects if the item isn't a recognized sellable type, is already listed
 * (one pending sale task per item at a time), or has nothing on hand. */
export function listItemForSale(save: SaveGame, itemId: string): ListForSaleResult {
  const item = save.stationInventory.find((i) => i.id === itemId);
  if (!item) return { save, error: 'Item not found.' };
  if (!isSellableItemType(item.itemType)) return { save, error: 'This item is not sellable.' };
  if (item.quantity <= 0) return { save, error: 'This item is no longer on hand.' };
  if (item.isListed) return { save, error: 'This item is already listed for sale.' };

  const label = SELLABLE_ITEM_LABELS[item.itemType] ?? item.itemType;
  const sellValue = computeStationInventoryItemSellValue(item, save.station.currentDate);

  const task: MorningMeetingTask = {
    id: generateId(),
    title: `Sell: ${label}`,
    description: `Commerce recommends listing the ${label} for sale — approving credits $${Math.round(sellValue).toLocaleString()} to the treasury and removes it from inventory.`,
    cost: -sellValue,
    timeframeWeeks: SELL_TASK_TIMEFRAME_WEEKS,
    createdDate: save.station.currentDate,
    status: 'pending',
    approvedDate: null,
    resolvedDate: null,
    source: 'equipment-sale',
    relatedEntityId: item.id,
    rejectionConsequence: null,
  };

  return {
    error: null,
    save: {
      ...save,
      stationInventory: save.stationInventory.map((i) => (i.id === itemId ? { ...i, isListed: true } : i)),
      morningMeetingTasks: [...save.morningMeetingTasks, task],
    },
  };
}
