import type { SqlDatabase } from '../sqlite/types';
import type { MorningMeetingTask } from '../../types';

interface MorningMeetingTaskRow {
  id: string;
  title: string;
  description: string;
  cost: number;
  timeframe_weeks: number;
  created_date: string;
  status: string;
  approved_date: string | null;
  resolved_date: string | null;
}

function fromRow(row: MorningMeetingTaskRow): MorningMeetingTask {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    cost: row.cost,
    timeframeWeeks: row.timeframe_weeks,
    createdDate: row.created_date,
    status: row.status as MorningMeetingTask['status'],
    approvedDate: row.approved_date,
    resolvedDate: row.resolved_date,
  };
}

export async function getAllMorningMeetingTasks(db: SqlDatabase): Promise<MorningMeetingTask[]> {
  const rows = await db.getAllAsync<MorningMeetingTaskRow>('SELECT * FROM morning_meeting_tasks ORDER BY created_date');
  return rows.map(fromRow);
}

export async function saveMorningMeetingTask(db: SqlDatabase, task: MorningMeetingTask): Promise<void> {
  await db.runAsync(
    `INSERT INTO morning_meeting_tasks (
      id, title, description, cost, timeframe_weeks, created_date, status, approved_date, resolved_date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      description = excluded.description,
      cost = excluded.cost,
      timeframe_weeks = excluded.timeframe_weeks,
      created_date = excluded.created_date,
      status = excluded.status,
      approved_date = excluded.approved_date,
      resolved_date = excluded.resolved_date`,
    [
      task.id,
      task.title,
      task.description,
      task.cost,
      task.timeframeWeeks,
      task.createdDate,
      task.status,
      task.approvedDate,
      task.resolvedDate,
    ]
  );
}
