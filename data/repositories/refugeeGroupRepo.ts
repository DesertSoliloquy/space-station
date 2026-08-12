import type { SqlDatabase } from '../sqlite/types';
import type { RefugeeGroup } from '../../types';

interface RefugeeGroupRow {
  id: string;
  arrived_date: string;
  headcount: number;
  total_funding_cost: number;
  reimbursed_so_far: number;
  weekly_reimbursement: number;
  reimbursement_weeks_remaining: number;
  crew_joined_so_far: number;
}

function fromRow(row: RefugeeGroupRow): RefugeeGroup {
  return {
    id: row.id,
    arrivedDate: row.arrived_date,
    headcount: row.headcount,
    totalFundingCost: row.total_funding_cost,
    reimbursedSoFar: row.reimbursed_so_far,
    weeklyReimbursement: row.weekly_reimbursement,
    reimbursementWeeksRemaining: row.reimbursement_weeks_remaining,
    crewJoinedSoFar: row.crew_joined_so_far,
  };
}

export async function getAllRefugeeGroups(db: SqlDatabase): Promise<RefugeeGroup[]> {
  const rows = await db.getAllAsync<RefugeeGroupRow>('SELECT * FROM refugee_groups ORDER BY arrived_date');
  return rows.map(fromRow);
}

export async function saveRefugeeGroup(db: SqlDatabase, group: RefugeeGroup): Promise<void> {
  await db.runAsync(
    `INSERT INTO refugee_groups (
      id, arrived_date, headcount, total_funding_cost, reimbursed_so_far,
      weekly_reimbursement, reimbursement_weeks_remaining, crew_joined_so_far
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      arrived_date = excluded.arrived_date,
      headcount = excluded.headcount,
      total_funding_cost = excluded.total_funding_cost,
      reimbursed_so_far = excluded.reimbursed_so_far,
      weekly_reimbursement = excluded.weekly_reimbursement,
      reimbursement_weeks_remaining = excluded.reimbursement_weeks_remaining,
      crew_joined_so_far = excluded.crew_joined_so_far`,
    [
      group.id,
      group.arrivedDate,
      group.headcount,
      group.totalFundingCost,
      group.reimbursedSoFar,
      group.weeklyReimbursement,
      group.reimbursementWeeksRemaining,
      group.crewJoinedSoFar,
    ]
  );
}
