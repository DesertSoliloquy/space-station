import type { SqlDatabase } from '../sqlite/types';
import type { CrewLeader } from '../../types';

interface CrewLeaderRow {
  id: string;
  name: string;
  role: string;
  skill_level: number;
  age: number;
  status: string;
  assigned_ring_id: string | null;
  morale: number;
  traits_json: string;
  tenure_weeks: number;
  vacation_return_date: string | null;
}

function fromRow(row: CrewLeaderRow): CrewLeader {
  return {
    id: row.id,
    name: row.name,
    role: row.role as CrewLeader['role'],
    skillLevel: row.skill_level,
    age: row.age,
    status: row.status as CrewLeader['status'],
    assignedRingId: row.assigned_ring_id,
    morale: row.morale,
    traits: JSON.parse(row.traits_json) as string[],
    tenureWeeks: row.tenure_weeks,
    vacationReturnDate: row.vacation_return_date,
  };
}

export async function getAllCrewLeaders(db: SqlDatabase): Promise<CrewLeader[]> {
  const rows = await db.getAllAsync<CrewLeaderRow>('SELECT * FROM crew_leaders');
  return rows.map(fromRow);
}

export async function saveCrewLeader(db: SqlDatabase, leader: CrewLeader): Promise<void> {
  await db.runAsync(
    `INSERT INTO crew_leaders (id, name, role, skill_level, age, status, assigned_ring_id, morale, traits_json, tenure_weeks, vacation_return_date)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       role = excluded.role,
       skill_level = excluded.skill_level,
       age = excluded.age,
       status = excluded.status,
       assigned_ring_id = excluded.assigned_ring_id,
       morale = excluded.morale,
       traits_json = excluded.traits_json,
       tenure_weeks = excluded.tenure_weeks,
       vacation_return_date = excluded.vacation_return_date`,
    [
      leader.id,
      leader.name,
      leader.role,
      leader.skillLevel,
      leader.age,
      leader.status,
      leader.assignedRingId,
      leader.morale,
      JSON.stringify(leader.traits),
      leader.tenureWeeks,
      leader.vacationReturnDate,
    ]
  );
}
