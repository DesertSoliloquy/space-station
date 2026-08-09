import type { SqlDatabase } from '../sqlite/types';
import type { Spindle } from '../../types';

interface SpindleRow {
  id: string;
  heat_generated: number;
  heat_radiated: number;
  radiator_efficiency: number;
  newtons_required: number;
  newtons_applied: number;
  newtons_remainder: number;
}

function fromRow(row: SpindleRow): Spindle {
  return {
    id: row.id,
    heatGenerated: row.heat_generated,
    heatRadiated: row.heat_radiated,
    radiatorEfficiency: row.radiator_efficiency,
    newtonsRequired: row.newtons_required,
    newtonsApplied: row.newtons_applied,
    newtonsRemainder: row.newtons_remainder,
  };
}

export async function getSpindle(db: SqlDatabase): Promise<Spindle | null> {
  const row = await db.getFirstAsync<SpindleRow>('SELECT * FROM spindle LIMIT 1');
  return row ? fromRow(row) : null;
}

export async function saveSpindle(db: SqlDatabase, spindle: Spindle): Promise<void> {
  await db.runAsync(
    `INSERT INTO spindle (
      id, heat_generated, heat_radiated, radiator_efficiency,
      newtons_required, newtons_applied, newtons_remainder
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      heat_generated = excluded.heat_generated,
      heat_radiated = excluded.heat_radiated,
      radiator_efficiency = excluded.radiator_efficiency,
      newtons_required = excluded.newtons_required,
      newtons_applied = excluded.newtons_applied,
      newtons_remainder = excluded.newtons_remainder`,
    [
      spindle.id,
      spindle.heatGenerated,
      spindle.heatRadiated,
      spindle.radiatorEfficiency,
      spindle.newtonsRequired,
      spindle.newtonsApplied,
      spindle.newtonsRemainder,
    ]
  );
}
