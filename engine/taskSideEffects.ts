// Dispatches per-source side effects for morning-meeting task
// approve/reject, beyond the generic treasury cost/rejectionConsequence
// that engine/morningMeeting.ts already handles. A thin leaf module so
// morningMeeting.ts (generic queue mechanics) can depend on it without
// engine/patents.ts or engine/factionEvents.ts needing to depend back.
import type { SaveGame, MorningMeetingTask } from '../types';
import { approvePatent, rejectPatent, clearResearchInterference } from './patents';
import { resolveMiningInterferenceEarly, grantBlackMarketGoods } from './factionEvents';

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
