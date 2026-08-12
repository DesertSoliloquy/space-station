import type { SqlDatabase } from '../sqlite/types';
import type { StationLogEntry, PendingLogFollowup } from '../../types';

interface StationLogRow {
  id: string;
  date: string;
  category: string;
  headline: string;
  body: string;
  related_entity_id: string | null;
  image_id: string | null;
}

function fromRow(row: StationLogRow): StationLogEntry {
  return {
    id: row.id,
    date: row.date,
    category: row.category as StationLogEntry['category'],
    headline: row.headline,
    body: row.body,
    relatedEntityId: row.related_entity_id,
    imageId: row.image_id as StationLogEntry['imageId'],
  };
}

export async function getAllStationLogEntries(db: SqlDatabase): Promise<StationLogEntry[]> {
  const rows = await db.getAllAsync<StationLogRow>('SELECT * FROM station_log ORDER BY date');
  return rows.map(fromRow);
}

export async function insertStationLogEntry(db: SqlDatabase, entry: StationLogEntry): Promise<void> {
  await db.runAsync(
    `INSERT INTO station_log (id, date, category, headline, body, related_entity_id, image_id) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [entry.id, entry.date, entry.category, entry.headline, entry.body, entry.relatedEntityId, entry.imageId]
  );
}

interface PendingLogFollowupRow {
  id: string;
  publish_date: string;
  category: string;
  headline: string;
  body: string;
  related_entity_id: string | null;
}

function followupFromRow(row: PendingLogFollowupRow): PendingLogFollowup {
  return {
    id: row.id,
    publishDate: row.publish_date,
    category: row.category as PendingLogFollowup['category'],
    headline: row.headline,
    body: row.body,
    relatedEntityId: row.related_entity_id,
  };
}

export async function getAllPendingLogFollowups(db: SqlDatabase): Promise<PendingLogFollowup[]> {
  const rows = await db.getAllAsync<PendingLogFollowupRow>('SELECT * FROM pending_log_followups');
  return rows.map(followupFromRow);
}

export async function insertPendingLogFollowup(db: SqlDatabase, followup: PendingLogFollowup): Promise<void> {
  await db.runAsync(
    `INSERT INTO pending_log_followups (id, publish_date, category, headline, body, related_entity_id) VALUES (?, ?, ?, ?, ?, ?)`,
    [followup.id, followup.publishDate, followup.category, followup.headline, followup.body, followup.relatedEntityId]
  );
}

export async function deletePendingLogFollowup(db: SqlDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM pending_log_followups WHERE id = ?', [id]);
}
