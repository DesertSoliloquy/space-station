import type { Currency, GameDate } from './common';

// space-station-content-design.md Part 4.1 — the neighbor-station
// catastrophic-failure rare event. If funded, refugee headcount/expenses
// are tracked here; refugees become recruitable crew, and funding costs
// are gradually reimbursed over time by Earth government or the disabled
// station.
export interface RefugeeGroup {
  id: string;
  arrivedDate: GameDate;
  headcount: number;
  totalFundingCost: Currency;
  reimbursedSoFar: Currency;
  weeklyReimbursement: Currency;
  reimbursementWeeksRemaining: number;
  /** Refugees join the crew pool gradually, not all at once. */
  crewJoinedSoFar: number;
}
