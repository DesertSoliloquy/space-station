import type { SqlDatabase } from '../sqlite/types';
import type { StationEnergy } from '../../types';

interface StationEnergyRow {
  id: string;
  pv_array_capacity: number;
  pv_expansions_purchased: number;
  lagrange_capacity: number;
  solar_fill_percent: number;
  shortfall_penalty_percent: number;
}

function fromRow(row: StationEnergyRow): StationEnergy {
  return {
    id: row.id,
    pvArrayCapacity: row.pv_array_capacity,
    pvExpansionsPurchased: row.pv_expansions_purchased,
    lagrangeCapacity: row.lagrange_capacity,
    solarFillPercent: row.solar_fill_percent,
    shortfallPenaltyPercent: row.shortfall_penalty_percent,
  };
}

export async function getStationEnergy(db: SqlDatabase): Promise<StationEnergy | null> {
  const row = await db.getFirstAsync<StationEnergyRow>('SELECT * FROM station_energy LIMIT 1');
  return row ? fromRow(row) : null;
}

export async function saveStationEnergy(db: SqlDatabase, stationEnergy: StationEnergy): Promise<void> {
  await db.runAsync(
    `INSERT INTO station_energy (
      id, pv_array_capacity, pv_expansions_purchased, lagrange_capacity, solar_fill_percent, shortfall_penalty_percent
    ) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      pv_array_capacity = excluded.pv_array_capacity,
      pv_expansions_purchased = excluded.pv_expansions_purchased,
      lagrange_capacity = excluded.lagrange_capacity,
      solar_fill_percent = excluded.solar_fill_percent,
      shortfall_penalty_percent = excluded.shortfall_penalty_percent`,
    [
      stationEnergy.id,
      stationEnergy.pvArrayCapacity,
      stationEnergy.pvExpansionsPurchased,
      stationEnergy.lagrangeCapacity,
      stationEnergy.solarFillPercent,
      stationEnergy.shortfallPenaltyPercent,
    ]
  );
}
