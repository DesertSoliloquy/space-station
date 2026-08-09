import type { SqlDatabase } from '../sqlite/types';
import type { CrewSourceEvent } from '../../types';

interface CrewSourceEventRow {
  id: string;
  type: string;
  date: string;
  count: number;
  ring_id: string | null;
  note: string;
}

function fromRow(row: CrewSourceEventRow): CrewSourceEvent {
  return {
    id: row.id,
    type: row.type as CrewSourceEvent['type'],
    date: row.date,
    count: row.count,
    ringId: row.ring_id,
    note: row.note,
  };
}

export async function getAllCrewSourceEvents(db: SqlDatabase): Promise<CrewSourceEvent[]> {
  const rows = await db.getAllAsync<CrewSourceEventRow>('SELECT * FROM crew_source_events ORDER BY date');
  return rows.map(fromRow);
}

export async function insertCrewSourceEvent(db: SqlDatabase, event: CrewSourceEvent): Promise<void> {
  await db.runAsync(
    `INSERT INTO crew_source_events (id, type, date, count, ring_id, note) VALUES (?, ?, ?, ?, ?, ?)`,
    [event.id, event.type, event.date, event.count, event.ringId, event.note]
  );
}
