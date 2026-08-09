import type { SqlDatabase } from '../sqlite/types';
import type { StationLogEntry } from '../../types';

interface StationLogRow {
  id: string;
  date: string;
  headline: string;
  body: string;
  related_entity_id: string | null;
}

function fromRow(row: StationLogRow): StationLogEntry {
  return {
    id: row.id,
    date: row.date,
    headline: row.headline,
    body: row.body,
    relatedEntityId: row.related_entity_id,
  };
}

export async function getAllStationLogEntries(db: SqlDatabase): Promise<StationLogEntry[]> {
  const rows = await db.getAllAsync<StationLogRow>('SELECT * FROM station_log ORDER BY date');
  return rows.map(fromRow);
}

export async function insertStationLogEntry(db: SqlDatabase, entry: StationLogEntry): Promise<void> {
  await db.runAsync(
    `INSERT INTO station_log (id, date, headline, body, related_entity_id) VALUES (?, ?, ?, ?, ?)`,
    [entry.id, entry.date, entry.headline, entry.body, entry.relatedEntityId]
  );
}
