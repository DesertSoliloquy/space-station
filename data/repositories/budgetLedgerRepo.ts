import type { SqlDatabase } from '../sqlite/types';
import type { BudgetLedgerEntry } from '../../types';

interface BudgetLedgerRow {
  id: string;
  date: string;
  category: string;
  amount: number;
  direction: string;
  ring_id: string | null;
}

function fromRow(row: BudgetLedgerRow): BudgetLedgerEntry {
  return {
    id: row.id,
    date: row.date,
    category: row.category,
    amount: row.amount,
    direction: row.direction as BudgetLedgerEntry['direction'],
    ringId: row.ring_id,
  };
}

export async function getAllBudgetLedgerEntries(db: SqlDatabase): Promise<BudgetLedgerEntry[]> {
  const rows = await db.getAllAsync<BudgetLedgerRow>('SELECT * FROM budget_ledger ORDER BY date');
  return rows.map(fromRow);
}

export async function insertBudgetLedgerEntry(db: SqlDatabase, entry: BudgetLedgerEntry): Promise<void> {
  await db.runAsync(
    `INSERT INTO budget_ledger (id, date, category, amount, direction, ring_id) VALUES (?, ?, ?, ?, ?, ?)`,
    [entry.id, entry.date, entry.category, entry.amount, entry.direction, entry.ringId]
  );
}
