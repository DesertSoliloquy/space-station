import type { Currency, GameDate } from './common';

export type MorningMeetingTaskStatus = 'pending' | 'approved' | 'rejected' | 'completed';

// space-station-content-design.md section 1.3 / space-station-phase5-crew.md:
// staff bring tasks with a cost/timeframe for the Station Director to
// approve or reject, sorted by duration (shortest first). Real, varied task
// generation arrives with Phase 7/8's actual systems — Phase 5 only needs
// the queue mechanism plus a debug generator to test it.
export interface MorningMeetingTask {
  id: string;
  title: string;
  description: string;
  cost: Currency;
  timeframeWeeks: number;
  createdDate: GameDate;
  status: MorningMeetingTaskStatus;
  approvedDate: GameDate | null;
  resolvedDate: GameDate | null;
}
