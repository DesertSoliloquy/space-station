import type { SqlDatabase } from '../sqlite/types';
import type { Patent } from '../../types';

interface PatentRow {
  id: string;
  discovered_date: string;
  status: string;
  research_cost: number;
  weekly_royalty: number;
  approved_date: string | null;
  royalty_start_date: string | null;
  interference_delay_weeks: number;
}

function fromRow(row: PatentRow): Patent {
  return {
    id: row.id,
    discoveredDate: row.discovered_date,
    status: row.status as Patent['status'],
    researchCost: row.research_cost,
    weeklyRoyalty: row.weekly_royalty,
    approvedDate: row.approved_date,
    royaltyStartDate: row.royalty_start_date,
    interferenceDelayWeeks: row.interference_delay_weeks,
  };
}

export async function getAllPatents(db: SqlDatabase): Promise<Patent[]> {
  const rows = await db.getAllAsync<PatentRow>('SELECT * FROM patents ORDER BY discovered_date');
  return rows.map(fromRow);
}

export async function savePatent(db: SqlDatabase, patent: Patent): Promise<void> {
  await db.runAsync(
    `INSERT INTO patents (
      id, discovered_date, status, research_cost, weekly_royalty, approved_date,
      royalty_start_date, interference_delay_weeks
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      discovered_date = excluded.discovered_date,
      status = excluded.status,
      research_cost = excluded.research_cost,
      weekly_royalty = excluded.weekly_royalty,
      approved_date = excluded.approved_date,
      royalty_start_date = excluded.royalty_start_date,
      interference_delay_weeks = excluded.interference_delay_weeks`,
    [
      patent.id,
      patent.discoveredDate,
      patent.status,
      patent.researchCost,
      patent.weeklyRoyalty,
      patent.approvedDate,
      patent.royaltyStartDate,
      patent.interferenceDelayWeeks,
    ]
  );
}
