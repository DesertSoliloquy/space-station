// Dispatches per-source side effects for morning-meeting task
// approve/reject, beyond the generic treasury cost/rejectionConsequence
// that engine/morningMeeting.ts already handles. A thin leaf module so
// morningMeeting.ts (generic queue mechanics) can depend on it without
// engine/patents.ts or engine/factionEvents.ts needing to depend back.
import type { SaveGame, MorningMeetingTask, StationInventoryItem, StationLogEntry } from '../types';
import { approvePatent, rejectPatent, clearResearchInterference } from './patents';
import { resolveMiningInterferenceEarly, grantBlackMarketGoods } from './factionEvents';
import { dispatchVacation } from './vacations';
import { formatShipDisplayName } from './shipNames';
import { generateId } from './id';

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

// space-station-content-design.md Part 4.0 — dispatches the Earth/Luna
// transport and puts the requesting leader 'on-vacation'; the return trip
// is handled separately by engine/vacations.ts's advanceVacationShips,
// called each tick.
function dispatchVacationTask(save: SaveGame, task: MorningMeetingTask): SaveGame {
  const { ships, crewLeaders } = dispatchVacation(save.ships, save.crewLeaders, task, save.station.currentDate);
  const newShip = ships[ships.length - 1];
  const leader = crewLeaders.find((l) => l.id === task.relatedEntityId);
  const destinationLabel = task.source === 'vacation-earth' ? 'Earth' : 'Luna';
  const logEntry: StationLogEntry = {
    id: generateId(),
    date: save.station.currentDate,
    category: 'vacation',
    headline: `${formatShipDisplayName(newShip.idInteger, newShip.callsign)} departs for ${destinationLabel}`,
    body: `${leader?.name ?? 'A crew leader'} has departed on a vacation trip to ${destinationLabel}.`,
    relatedEntityId: newShip.id,
    imageId: null,
  };
  return { ...save, ships, crewLeaders, stationLog: [...save.stationLog, logEntry] };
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
    default:
      return save;
  }
}

export function applyTaskRejectionSideEffects(save: SaveGame, task: MorningMeetingTask): SaveGame {
  switch (task.source) {
    case 'science-patent':
      return rejectPatent(save, task);
    default:
      return save;
  }
}
