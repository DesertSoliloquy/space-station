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
  id_integer: number;
  callsign: string;
  commerce_loops_completed: number;
  lifetime_value_delivered: number;
  first_launch_date: string | null;
  estimated_cargo_value: number | null;
  actual_cargo_value: number | null;
  fuel_consumed_total: number;
  age: number;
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
    idInteger: row.id_integer,
    callsign: row.callsign,
    commerceLoopsCompleted: row.commerce_loops_completed,
    lifetimeValueDelivered: row.lifetime_value_delivered,
    firstLaunchDate: row.first_launch_date,
    estimatedCargoValue: row.estimated_cargo_value,
    actualCargoValue: row.actual_cargo_value,
    fuelConsumedTotal: row.fuel_consumed_total,
    age: row.age,
  };
}

export async function getAllShips(db: SqlDatabase): Promise<Ship[]> {
  const rows = await db.getAllAsync<ShipRow>('SELECT * FROM ships');
  return rows.map(fromRow);
}

export async function saveShip(db: SqlDatabase, ship: Ship): Promise<void> {
  await db.runAsync(
    `INSERT INTO ships (
      id, type, status, location, weeks_until_arrival, assigned_crew_leader_id, condition, cargo_json,
      id_integer, callsign, commerce_loops_completed, lifetime_value_delivered, first_launch_date,
      estimated_cargo_value, actual_cargo_value, fuel_consumed_total, age
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       type = excluded.type,
       status = excluded.status,
       location = excluded.location,
       weeks_until_arrival = excluded.weeks_until_arrival,
       assigned_crew_leader_id = excluded.assigned_crew_leader_id,
       condition = excluded.condition,
       cargo_json = excluded.cargo_json,
       id_integer = excluded.id_integer,
       callsign = excluded.callsign,
       commerce_loops_completed = excluded.commerce_loops_completed,
       lifetime_value_delivered = excluded.lifetime_value_delivered,
       first_launch_date = excluded.first_launch_date,
       estimated_cargo_value = excluded.estimated_cargo_value,
       actual_cargo_value = excluded.actual_cargo_value,
       fuel_consumed_total = excluded.fuel_consumed_total,
       age = excluded.age`,
    [
      ship.id,
      ship.type,
      ship.status,
      ship.location,
      ship.weeksUntilArrival,
      ship.assignedCrewLeaderId,
      ship.condition,
      JSON.stringify(ship.cargo),
      ship.idInteger,
      ship.callsign,
      ship.commerceLoopsCompleted,
      ship.lifetimeValueDelivered,
      ship.firstLaunchDate,
      ship.estimatedCargoValue,
      ship.actualCargoValue,
      ship.fuelConsumedTotal,
      ship.age,
    ]
  );
}
