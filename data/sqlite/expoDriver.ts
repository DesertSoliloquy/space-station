import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import type { SqlDatabase } from './types';
import { SCHEMA_STATEMENTS } from '../schema';

function wrap(raw: SQLiteDatabase): SqlDatabase {
  return {
    execAsync: (source) => raw.execAsync(source),
    runAsync: async (source, params = []) => {
      const result = await raw.runAsync(source, params as never[]);
      return { lastInsertRowId: result.lastInsertRowId, changes: result.changes };
    },
    getAllAsync: (source, params = []) => raw.getAllAsync(source, params as never[]),
    getFirstAsync: (source, params = []) => raw.getFirstAsync(source, params as never[]),
  };
}

let dbInstance: SqlDatabase | null = null;

/** Opens (or returns the already-open) on-device database, with schema applied. */
export async function getDb(): Promise<SqlDatabase> {
  if (dbInstance) return dbInstance;
  const raw = await openDatabaseAsync('space-station.db');
  const db = wrap(raw);
  for (const statement of SCHEMA_STATEMENTS) {
    await db.execAsync(statement);
  }
  dbInstance = db;
  return db;
}
