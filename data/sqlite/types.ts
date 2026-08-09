// Minimal async SQLite surface the repository layer depends on. Shaped to
// match expo-sqlite's SQLiteDatabase methods exactly, so the production
// driver (expoDriver.ts) is a passthrough. A second adapter
// (nodeSqliteDriver.ts, wrapping Node's built-in node:sqlite) implements the
// same shape for the verification script and future tests, since expo-sqlite
// itself only runs inside an Expo/native runtime.

export interface SqlDatabase {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, params?: unknown[]): Promise<{ lastInsertRowId: number; changes: number }>;
  getAllAsync<T>(source: string, params?: unknown[]): Promise<T[]>;
  getFirstAsync<T>(source: string, params?: unknown[]): Promise<T | null>;
}
