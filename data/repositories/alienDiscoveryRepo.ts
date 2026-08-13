import type { SqlDatabase } from '../sqlite/types';
import type { AlienDiscovery } from '../../types';

interface AlienDiscoveryRow {
  id: string;
  species_id: string;
  discovered_date: string;
  alive: number;
  lost_date: string | null;
  weekly_research_income: number;
}

function fromRow(row: AlienDiscoveryRow): AlienDiscovery {
  return {
    id: row.id,
    speciesId: row.species_id,
    discoveredDate: row.discovered_date,
    alive: row.alive === 1,
    lostDate: row.lost_date,
    weeklyResearchIncome: row.weekly_research_income,
  };
}

export async function getAllAlienDiscoveries(db: SqlDatabase): Promise<AlienDiscovery[]> {
  const rows = await db.getAllAsync<AlienDiscoveryRow>('SELECT * FROM alien_discoveries ORDER BY discovered_date');
  return rows.map(fromRow);
}

export async function saveAlienDiscovery(db: SqlDatabase, discovery: AlienDiscovery): Promise<void> {
  await db.runAsync(
    `INSERT INTO alien_discoveries (
      id, species_id, discovered_date, alive, lost_date, weekly_research_income
    ) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      species_id = excluded.species_id,
      discovered_date = excluded.discovered_date,
      alive = excluded.alive,
      lost_date = excluded.lost_date,
      weekly_research_income = excluded.weekly_research_income`,
    [
      discovery.id,
      discovery.speciesId,
      discovery.discoveredDate,
      discovery.alive ? 1 : 0,
      discovery.lostDate,
      discovery.weeklyResearchIncome,
    ]
  );
}
