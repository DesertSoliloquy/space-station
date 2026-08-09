import type { SqlDatabase } from '../sqlite/types';
import type { MiningIncident } from '../../types';

interface MiningIncidentRow {
  id: string;
  trigger_date: string;
  source_faction_id: string;
  craft_lost: number;
  craft_value_lost: number;
  caution_period_weeks: number;
  yield_reduction_percent: number;
  resolved_date: string | null;
}

function fromRow(row: MiningIncidentRow): MiningIncident {
  return {
    id: row.id,
    triggerDate: row.trigger_date,
    sourceFactionId: row.source_faction_id,
    craftLost: row.craft_lost,
    craftValueLost: row.craft_value_lost,
    cautionPeriodWeeks: row.caution_period_weeks,
    yieldReductionPercent: row.yield_reduction_percent,
    resolvedDate: row.resolved_date,
  };
}

export async function getAllMiningIncidents(db: SqlDatabase): Promise<MiningIncident[]> {
  const rows = await db.getAllAsync<MiningIncidentRow>('SELECT * FROM mining_incidents ORDER BY trigger_date');
  return rows.map(fromRow);
}

export async function saveMiningIncident(db: SqlDatabase, incident: MiningIncident): Promise<void> {
  await db.runAsync(
    `INSERT INTO mining_incidents (
      id, trigger_date, source_faction_id, craft_lost, craft_value_lost,
      caution_period_weeks, yield_reduction_percent, resolved_date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      trigger_date = excluded.trigger_date,
      source_faction_id = excluded.source_faction_id,
      craft_lost = excluded.craft_lost,
      craft_value_lost = excluded.craft_value_lost,
      caution_period_weeks = excluded.caution_period_weeks,
      yield_reduction_percent = excluded.yield_reduction_percent,
      resolved_date = excluded.resolved_date`,
    [
      incident.id,
      incident.triggerDate,
      incident.sourceFactionId,
      incident.craftLost,
      incident.craftValueLost,
      incident.cautionPeriodWeeks,
      incident.yieldReductionPercent,
      incident.resolvedDate,
    ]
  );
}
