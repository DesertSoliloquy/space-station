import type { SqlDatabase } from '../sqlite/types';
import type { CrewPool } from '../../types';

interface CrewPoolRow {
  ring_id: string;
  count: number;
  average_skill: number;
  morale_average: number;
  vacancy_count: number;
  wage_index: number;
  real_wage_trend: string;
}

function fromRow(row: CrewPoolRow): CrewPool {
  return {
    ringId: row.ring_id,
    count: row.count,
    averageSkill: row.average_skill,
    moraleAverage: row.morale_average,
    vacancyCount: row.vacancy_count,
    wageIndex: row.wage_index,
    realWageTrend: row.real_wage_trend as CrewPool['realWageTrend'],
  };
}

export async function getAllCrewPools(db: SqlDatabase): Promise<CrewPool[]> {
  const rows = await db.getAllAsync<CrewPoolRow>('SELECT * FROM crew_pools');
  return rows.map(fromRow);
}

export async function saveCrewPool(db: SqlDatabase, pool: CrewPool): Promise<void> {
  await db.runAsync(
    `INSERT INTO crew_pools (ring_id, count, average_skill, morale_average, vacancy_count, wage_index, real_wage_trend)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(ring_id) DO UPDATE SET
       count = excluded.count,
       average_skill = excluded.average_skill,
       morale_average = excluded.morale_average,
       vacancy_count = excluded.vacancy_count,
       wage_index = excluded.wage_index,
       real_wage_trend = excluded.real_wage_trend`,
    [
      pool.ringId,
      pool.count,
      pool.averageSkill,
      pool.moraleAverage,
      pool.vacancyCount,
      pool.wageIndex,
      pool.realWageTrend,
    ]
  );
}
