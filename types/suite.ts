import type { GameDate } from './common';

// space-station-economics.md section 19 — one suite per variant, max 4.
export type SuiteNumber = 1 | 2 | 3 | 4;

export interface OrbitalSuite {
  id: string;
  suiteNumber: SuiteNumber;
  purchasedDate: GameDate;
  condition: number; // 0.0-1.0
  occupied: boolean;
  weeksRemaining: number | null; // null when vacant
  /** space-station-phase7a-addendum-suite-rerental.md — null while
   * occupied. While vacant: a positive count is the short pseudorandom
   * wait before the suite becomes eligible for a re-rental roll; 0 means
   * eligible now (retried every week after a failed roll). */
  weeksUntilReRentalRoll: number | null;
}
