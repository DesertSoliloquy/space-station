import type { Currency, GameDate } from './common';

// space-station-content-design.md 5.1 — Science & Education patents. A
// discovery is surfaced at the morning meeting; if approved (a modest
// research-continuation cost), it resolves into recurring royalty income.
// Martian research interference (5.5) can push back when royalties start.
export type PatentStatus = 'pending' | 'approved' | 'rejected';

export interface Patent {
  id: string;
  discoveredDate: GameDate;
  status: PatentStatus;
  researchCost: Currency;
  weeklyRoyalty: Currency;
  approvedDate: GameDate | null;
  /** When royalty accrual actually starts — normally approvedDate, but
   * Martian research interference can push it later. Null until approved. */
  royaltyStartDate: GameDate | null;
  /** Extra weeks of delay added by interference, applied when computing
   * royaltyStartDate. Tracked separately so a pending patent that gets
   * interfered with before it's even decided still carries the delay
   * forward once approved. */
  interferenceDelayWeeks: number;
}
