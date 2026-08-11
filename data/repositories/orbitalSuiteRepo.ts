import type { SqlDatabase } from '../sqlite/types';
import type { OrbitalSuite } from '../../types';

interface OrbitalSuiteRow {
  id: string;
  suite_number: number;
  purchased_date: string;
  condition: number;
  occupied: number;
  weeks_remaining: number | null;
  weeks_until_re_rental_roll: number | null;
}

function fromRow(row: OrbitalSuiteRow): OrbitalSuite {
  return {
    id: row.id,
    suiteNumber: row.suite_number as OrbitalSuite['suiteNumber'],
    purchasedDate: row.purchased_date,
    condition: row.condition,
    occupied: row.occupied === 1,
    weeksRemaining: row.weeks_remaining,
    weeksUntilReRentalRoll: row.weeks_until_re_rental_roll,
  };
}

export async function getAllOrbitalSuites(db: SqlDatabase): Promise<OrbitalSuite[]> {
  const rows = await db.getAllAsync<OrbitalSuiteRow>('SELECT * FROM orbital_suites');
  return rows.map(fromRow);
}

export async function saveOrbitalSuite(db: SqlDatabase, suite: OrbitalSuite): Promise<void> {
  await db.runAsync(
    `INSERT INTO orbital_suites (id, suite_number, purchased_date, condition, occupied, weeks_remaining, weeks_until_re_rental_roll)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       suite_number = excluded.suite_number,
       purchased_date = excluded.purchased_date,
       condition = excluded.condition,
       occupied = excluded.occupied,
       weeks_remaining = excluded.weeks_remaining,
       weeks_until_re_rental_roll = excluded.weeks_until_re_rental_roll`,
    [
      suite.id,
      suite.suiteNumber,
      suite.purchasedDate,
      suite.condition,
      suite.occupied ? 1 : 0,
      suite.weeksRemaining,
      suite.weeksUntilReRentalRoll,
    ]
  );
}
