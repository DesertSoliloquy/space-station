import type { SqlDatabase } from '../sqlite/types';
import type { Ship } from '../../types';

interface ShipRow {
  id: string;
  type: string;
  status: string;
  location: string;
  weeks_until_arrival: number | null;
  assigned_crew_leader_id: string | null;
  condition: number;
  cargo_json: string;
}

function fromRow(row: ShipRow): Ship {
  return {
    id: row.id,
    type: row.type as Ship['type'],
    status: row.status as Ship['status'],
    location: row.location,
    weeksUntilArrival: row.weeks_until_arrival,
    assignedCrewLeaderId: row.assigned_crew_leader_id,
    condition: row.condition,
    cargo: JSON.parse(row.cargo_json) as Record<string, unknown>,
  };
}

export async function getAllShips(db: SqlDatabase): Promise<Ship[]> {
  const rows = await db.getAllAsync<ShipRow>('SELECT * FROM ships');
  return rows.map(fromRow);
}

export async function saveShip(db: SqlDatabase, ship: Ship): Promise<void> {
  await db.runAsync(
    `INSERT INTO ships (id, type, status, location, weeks_until_arrival, assigned_crew_leader_id, condition, cargo_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       type = excluded.type,
       status = excluded.status,
       location = excluded.location,
       weeks_until_arrival = excluded.weeks_until_arrival,
       assigned_crew_leader_id = excluded.assigned_crew_leader_id,
       condition = excluded.condition,
       cargo_json = excluded.cargo_json`,
    [
      ship.id,
      ship.type,
      ship.status,
      ship.location,
      ship.weeksUntilArrival,
      ship.assignedCrewLeaderId,
      ship.condition,
      JSON.stringify(ship.cargo),
    ]
  );
}
