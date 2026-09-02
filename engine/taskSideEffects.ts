// Dispatches per-source side effects for morning-meeting task
// approve/reject, beyond the generic treasury cost/rejectionConsequence
// that engine/morningMeeting.ts already handles. A thin leaf module so
// morningMeeting.ts (generic queue mechanics) can depend on it without
// engine/patents.ts or engine/factionEvents.ts needing to depend back.
import type { SaveGame, MorningMeetingTask, StationInventoryItem, StationLogEntry } from '../types';
import { approvePatent, rejectPatent, clearResearchInterference } from './patents';
import { resolveMiningInterferenceEarly, grantBlackMarketGoods } from './factionEvents';
import { dispatchVacation, VACATION_DURATION_WEEKS } from './vacations';
import { generateId } from './id';
import { SELLABLE_ITEM_LABELS } from './inventory';

// space-station-phase8-prospecting-aliens.md — approving "keep the find"
// tasks (Finders Keepers?, Bottled Voices) has no cost/item attached, just
// a reputation bump; the cash alternative lives on rejectionConsequence,
// applied generically by rejectTask already. Only the Foundling's approve
// branch needs a real side effect (granting the equipment item).
function bumpReputation(save: SaveGame, delta: number): SaveGame {
  const reputationGlobal = Math.max(0, Math.min(100, save.station.reputationGlobal + delta));
  return { ...save, station: { ...save.station, reputationGlobal } };
}

function grantFoundlingPod(save: SaveGame, task: MorningMeetingTask): SaveGame {
  const item: StationInventoryItem = {
    id: generateId(),
    category: 'equipment',
    itemType: 'alien-energy-pod',
    acquiredDate: task.createdDate,
    condition: 1,
    purchaseCost: 0,
    currentSellValue: 60_000_000, // matches the trillionaire's rejected offer
    isListed: false,
    notes: 'The Foundling — legendary find, reads at 4x the output of a standard alien energy pod.',
    quantity: 1,
  };
  return { ...save, stationInventory: [...save.stationInventory, item] };
}

// space-station-content-design.md Part 4.0, corrected by space-station-
// fix-vacation-ships.md — puts the requesting leader 'on-vacation' with a
// fixed return date; no ship is chartered (vacation capacity is always
// available, no cost). The return trip is handled separately by
// engine/vacations.ts's advanceVacationingLeaders, called each tick.
function dispatchVacationTask(save: SaveGame, task: MorningMeetingTask): SaveGame {
  const crewLeaders = dispatchVacation(save.crewLeaders, task, save.station.currentDate);
  const leader = crewLeaders.find((l) => l.id === task.relatedEntityId);
  const destinationLabel = task.source === 'vacation-earth' ? 'Earth' : 'Luna';
  const logEntry: StationLogEntry = {
    id: generateId(),
    date: save.station.currentDate,
    category: 'vacation',
    headline: `${leader?.name ?? 'A crew leader'} departs for ${destinationLabel}`,
    body: `${leader?.name ?? 'A crew leader'} has departed on a ${VACATION_DURATION_WEEKS}-week vacation trip to ${destinationLabel}.`,
    relatedEntityId: leader?.id ?? null,
    imageId: null,
  };
  return { ...save, crewLeaders, stationLog: [...save.stationLog, logEntry] };
}

// space-station-fix-expand-sell-screen.md — approving an equipment-sale
// task is when the item actually leaves the station (the treasury credit
// itself is already handled generically by engine/morningMeeting.ts's
// approveTask, same as every other task's cost/income). Zeroed out in
// place rather than removed, same "no entity supports deletion through
// the persistence layer" convention as engine/inventory.ts's
// consumeInventoryQuantity.
function completeEquipmentSale(save: SaveGame, task: MorningMeetingTask): SaveGame {
  const item = save.stationInventory.find((i) => i.id === task.relatedEntityId);
  if (!item) return save;
  const label = SELLABLE_ITEM_LABELS[item.itemType] ?? item.itemType;
  const logEntry: StationLogEntry = {
    id: generateId(),
    date: save.station.currentDate,
    category: 'equipment-sale',
    headline: `${label} sold`,
    body: `The station sold its ${label} for $${Math.round(Math.abs(task.cost)).toLocaleString()}.`,
    relatedEntityId: item.id,
    imageId: null,
  };
  return {
    ...save,
    stationInventory: save.stationInventory.map((i) =>
      i.id === item.id ? { ...i, quantity: 0, purchaseCost: 0, currentSellValue: 0, isListed: false } : i
    ),
    stationLog: [...save.stationLog, logEntry],
  };
}

// Rejecting a sale listing leaves the item on hand — clear isListed so it
// can be listed again later rather than staying permanently "pending."
function clearListedFlag(save: SaveGame, itemId: string): SaveGame {
  return {
    ...save,
    stationInventory: save.stationInventory.map((i) => (i.id === itemId ? { ...i, isListed: false } : i)),
  };
}

export function applyTaskApprovalSideEffects(save: SaveGame, task: MorningMeetingTask): SaveGame {
  switch (task.source) {
    case 'science-patent':
      return approvePatent(save, task);
    case 'martian-mining-interference':
      return task.relatedEntityId ? resolveMiningInterferenceEarly(save, task.relatedEntityId) : save;
    case 'martian-research-interference':
      return task.relatedEntityId ? clearResearchInterference(save, task.relatedEntityId) : save;
    case 'pirate-black-market':
      return grantBlackMarketGoods(save, task);
    case 'prospecting-finders-keepers':
      return bumpReputation(save, 3); // returned the drone for goodwill
    case 'prospecting-bottled-voices':
      return bumpReputation(save, 4); // published the survivor logs respectfully
    case 'prospecting-foundling':
      return grantFoundlingPod(save, task); // kept the pod instead of the payout
    case 'vacation-earth':
    case 'vacation-luna':
      return dispatchVacationTask(save, task);
    case 'equipment-sale':
      return completeEquipmentSale(save, task);
    default:
      return save;
  }
}

export function applyTaskRejectionSideEffects(save: SaveGame, task: MorningMeetingTask): SaveGame {
  switch (task.source) {
    case 'science-patent':
      return rejectPatent(save, task);
    case 'equipment-sale':
      return task.relatedEntityId ? clearListedFlag(save, task.relatedEntityId) : save;
    default:
      return save;
  }
}
