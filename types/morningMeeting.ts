import type { Currency, GameDate } from './common';

export type MorningMeetingTaskStatus = 'pending' | 'approved' | 'rejected' | 'completed';

// space-station-phase7b-events-factions.md — where a task came from,
// so approve/reject can dispatch source-specific side effects (e.g.
// resolving a linked MiningIncident or Patent) beyond the generic
// cost deduction. 'debug' is Phase 5's placeholder generator.
export type MorningMeetingTaskSource =
  | 'debug'
  | 'megacorp-help'
  | 'megacorp-hindrance'
  | 'pirate-theft'
  | 'pirate-black-market'
  | 'belter-friction'
  | 'martian-mining-interference'
  | 'martian-research-interference'
  | 'science-patent'
  // space-station-phase8-prospecting-aliens.md — the three grubstake
  // outcomes explicitly framed as an either/or choice ("never both"),
  // reusing the existing approve/reject task queue instead of a bespoke
  // choice UI: approving is always the "keep the find" branch, rejecting
  // is always the "take the payout" branch.
  | 'prospecting-finders-keepers'
  | 'prospecting-bottled-voices'
  | 'prospecting-foundling'
  // space-station-content-design.md Part 4.0 — a named CrewLeader requests
  // an Earth or Luna vacation trip. Approving dispatches an Earth/Luna
  // transport (ship types priced in economics.md section 4 but otherwise
  // never given a gameplay function until this).
  | 'vacation-earth'
  | 'vacation-luna'
  // space-station-fix-expand-sell-screen.md — "Staff meeting approval is
  // required before selling" (economics.md section 14): listing an item
  // on the Sell screen creates a pending task with a negative cost
  // (approving grants the sale proceeds), rather than selling immediately.
  | 'equipment-sale';

// space-station-content-design.md section 1.3 / space-station-phase5-crew.md:
// staff bring tasks with a cost/timeframe for the Station Director to
// approve or reject, sorted by duration (shortest first). Real, varied task
// generation arrives with Phase 7's actual systems — Phase 5 only needs
// the queue mechanism plus a debug generator to test it.
export interface MorningMeetingTask {
  id: string;
  title: string;
  description: string;
  cost: Currency; // negative means approving grants money rather than costing it
  timeframeWeeks: number;
  createdDate: GameDate;
  status: MorningMeetingTaskStatus;
  approvedDate: GameDate | null;
  resolvedDate: GameDate | null;
  source: MorningMeetingTaskSource;
  /** Links to the entity this task resolves (MiningIncident, Patent), if any. */
  relatedEntityId: string | null;
  /** space-station-phase7b-events-factions.md — some tasks (pirate theft,
   * Belter friction) have a real cost to declining, not just "free no".
   * Applied on reject in addition to the normal zero-cost default. */
  rejectionConsequence: { treasuryDelta: Currency; description: string } | null;
}
