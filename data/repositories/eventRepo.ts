import type { SqlDatabase } from '../sqlite/types';
import type { StationEvent, EventChoice } from '../../types';

interface EventRow {
  id: string;
  trigger_date: string;
  category: string;
  source_faction_id: string | null;
  description: string;
  choices_json: string;
  resolved: number;
  resolution_choice_id: string | null;
  result_summary: string | null;
}

function fromRow(row: EventRow): StationEvent {
  return {
    id: row.id,
    triggerDate: row.trigger_date,
    category: row.category as StationEvent['category'],
    sourceFactionId: row.source_faction_id,
    description: row.description,
    choices: JSON.parse(row.choices_json) as EventChoice[],
    resolved: row.resolved === 1,
    resolutionChoiceId: row.resolution_choice_id,
    resultSummary: row.result_summary,
  };
}

export async function getAllEvents(db: SqlDatabase): Promise<StationEvent[]> {
  const rows = await db.getAllAsync<EventRow>('SELECT * FROM events ORDER BY trigger_date');
  return rows.map(fromRow);
}

export async function saveEvent(db: SqlDatabase, event: StationEvent): Promise<void> {
  await db.runAsync(
    `INSERT INTO events (
      id, trigger_date, category, source_faction_id, description, choices_json,
      resolved, resolution_choice_id, result_summary
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      trigger_date = excluded.trigger_date,
      category = excluded.category,
      source_faction_id = excluded.source_faction_id,
      description = excluded.description,
      choices_json = excluded.choices_json,
      resolved = excluded.resolved,
      resolution_choice_id = excluded.resolution_choice_id,
      result_summary = excluded.result_summary`,
    [
      event.id,
      event.triggerDate,
      event.category,
      event.sourceFactionId,
      event.description,
      JSON.stringify(event.choices),
      event.resolved ? 1 : 0,
      event.resolutionChoiceId,
      event.resultSummary,
    ]
  );
}
