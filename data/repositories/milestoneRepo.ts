import type { SqlDatabase } from '../sqlite/types';
import type { Milestone } from '../../types';

interface MilestoneRow {
  id: string;
  title: string;
  flavor_text: string;
  unlocked_date: string | null;
  trigger_condition: string;
}

function fromRow(row: MilestoneRow): Milestone {
  return {
    id: row.id,
    title: row.title,
    flavorText: row.flavor_text,
    unlockedDate: row.unlocked_date,
    triggerCondition: row.trigger_condition,
  };
}

export async function getAllMilestones(db: SqlDatabase): Promise<Milestone[]> {
  const rows = await db.getAllAsync<MilestoneRow>('SELECT * FROM milestones');
  return rows.map(fromRow);
}

export async function saveMilestone(db: SqlDatabase, milestone: Milestone): Promise<void> {
  await db.runAsync(
    `INSERT INTO milestones (id, title, flavor_text, unlocked_date, trigger_condition)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       title = excluded.title,
       flavor_text = excluded.flavor_text,
       unlocked_date = excluded.unlocked_date,
       trigger_condition = excluded.trigger_condition`,
    [milestone.id, milestone.title, milestone.flavorText, milestone.unlockedDate, milestone.triggerCondition]
  );
}
