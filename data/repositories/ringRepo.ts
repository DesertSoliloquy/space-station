import type { SqlDatabase } from '../sqlite/types';
import type { Ring, RingLevel } from '../../types';

interface RingRow {
  id: string;
  name: string;
  slot_index: number;
  type: string;
  status: string;
  tier: number;
  gravity_level: number;
  construction_start_date: string | null;
  completion_date: string | null;
  maintenance_debt: number;
  capacity_workers: number;
  capacity_guests: number;
  assigned_leader_id: string | null;
  assigned_worker_count: number;
  required_worker_count: number;
  morale_local: number;
  radiation_shielding: number;
  radiation_exposure_risk: number;
  construction_progress_percent: number;
  agriculture_ring_type: string | null;
  heat_generated: number;
  heat_radiated: number;
  radiator_efficiency: number;
  edge_speed: number;
  levels_json: string;
}

function fromRow(row: RingRow): Ring {
  return {
    id: row.id,
    name: row.name,
    slotIndex: row.slot_index,
    type: row.type as Ring['type'],
    status: row.status as Ring['status'],
    tier: row.tier,
    gravityLevel: row.gravity_level,
    constructionStartDate: row.construction_start_date,
    completionDate: row.completion_date,
    maintenanceDebt: row.maintenance_debt,
    capacityWorkers: row.capacity_workers,
    capacityGuests: row.capacity_guests,
    assignedLeaderId: row.assigned_leader_id,
    assignedWorkerCount: row.assigned_worker_count,
    requiredWorkerCount: row.required_worker_count,
    moraleLocal: row.morale_local,
    radiationShielding: row.radiation_shielding,
    radiationExposureRisk: row.radiation_exposure_risk,
    constructionProgressPercent: row.construction_progress_percent,
    agricultureRingType: row.agriculture_ring_type as Ring['agricultureRingType'],
    heatGenerated: row.heat_generated,
    heatRadiated: row.heat_radiated,
    radiatorEfficiency: row.radiator_efficiency,
    edgeSpeed: row.edge_speed,
    levels: JSON.parse(row.levels_json) as RingLevel[],
  };
}

export async function getAllRings(db: SqlDatabase): Promise<Ring[]> {
  const rows = await db.getAllAsync<RingRow>('SELECT * FROM rings ORDER BY slot_index');
  return rows.map(fromRow);
}

export async function getRingById(db: SqlDatabase, id: string): Promise<Ring | null> {
  const row = await db.getFirstAsync<RingRow>('SELECT * FROM rings WHERE id = ?', [id]);
  return row ? fromRow(row) : null;
}

export async function saveRing(db: SqlDatabase, ring: Ring): Promise<void> {
  await db.runAsync(
    `INSERT INTO rings (
      id, name, slot_index, type, status, tier, gravity_level,
      construction_start_date, completion_date, maintenance_debt,
      capacity_workers, capacity_guests, assigned_leader_id,
      assigned_worker_count, required_worker_count, morale_local,
      radiation_shielding, radiation_exposure_risk, construction_progress_percent,
      agriculture_ring_type, heat_generated, heat_radiated, radiator_efficiency,
      edge_speed, levels_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      slot_index = excluded.slot_index,
      type = excluded.type,
      status = excluded.status,
      tier = excluded.tier,
      gravity_level = excluded.gravity_level,
      construction_start_date = excluded.construction_start_date,
      completion_date = excluded.completion_date,
      maintenance_debt = excluded.maintenance_debt,
      capacity_workers = excluded.capacity_workers,
      capacity_guests = excluded.capacity_guests,
      assigned_leader_id = excluded.assigned_leader_id,
      assigned_worker_count = excluded.assigned_worker_count,
      required_worker_count = excluded.required_worker_count,
      morale_local = excluded.morale_local,
      radiation_shielding = excluded.radiation_shielding,
      radiation_exposure_risk = excluded.radiation_exposure_risk,
      construction_progress_percent = excluded.construction_progress_percent,
      agriculture_ring_type = excluded.agriculture_ring_type,
      heat_generated = excluded.heat_generated,
      heat_radiated = excluded.heat_radiated,
      radiator_efficiency = excluded.radiator_efficiency,
      edge_speed = excluded.edge_speed,
      levels_json = excluded.levels_json`,
    [
      ring.id,
      ring.name,
      ring.slotIndex,
      ring.type,
      ring.status,
      ring.tier,
      ring.gravityLevel,
      ring.constructionStartDate,
      ring.completionDate,
      ring.maintenanceDebt,
      ring.capacityWorkers,
      ring.capacityGuests,
      ring.assignedLeaderId,
      ring.assignedWorkerCount,
      ring.requiredWorkerCount,
      ring.moraleLocal,
      ring.radiationShielding,
      ring.radiationExposureRisk,
      ring.constructionProgressPercent,
      ring.agricultureRingType,
      ring.heatGenerated,
      ring.heatRadiated,
      ring.radiatorEfficiency,
      ring.edgeSpeed,
      JSON.stringify(ring.levels),
    ]
  );
}
