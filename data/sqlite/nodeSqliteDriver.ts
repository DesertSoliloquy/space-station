// Test/verification-only adapter: wraps Node's built-in node:sqlite
// (synchronous) behind the same async SqlDatabase surface expo-sqlite
// exposes at runtime, so the repository layer can be exercised with plain
// `node` — no Expo/native runtime needed. Never imported by app code.
import { DatabaseSync } from 'node:sqlite';
import type { SqlDatabase } from './types';
import { SCHEMA_STATEMENTS } from '../schema';

export async function openNodeSqliteDb(path: string): Promise<SqlDatabase> {
  const raw = new DatabaseSync(path);

  const db: SqlDatabase = {
    async execAsync(source) {
      raw.exec(source);
    },
    async runAsync(source, params = []) {
      const stmt = raw.prepare(source);
      const result = stmt.run(...(params as never[]));
      return {
        lastInsertRowId: Number(result.lastInsertRowid),
        changes: Number(result.changes),
      };
    },
    async getAllAsync<T>(source: string, params: unknown[] = []) {
      const stmt = raw.prepare(source);
      return stmt.all(...(params as never[])) as T[];
    },
    async getFirstAsync<T>(source: string, params: unknown[] = []) {
      const stmt = raw.prepare(source);
      const row = stmt.get(...(params as never[]));
      return (row ?? null) as T | null;
    },
  };

  for (const statement of SCHEMA_STATEMENTS) {
    await db.execAsync(statement);
  }

  return db;
}
