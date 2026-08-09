// Zustand store: holds the "live" game state in memory, hydrated from
// SQLite on load and flushed back on save/tick. No game logic lives here —
// ticks are delegated to the simulation engine (engine/tick.ts). Screens
// read from this store and dispatch actions; they never talk to SQLite
// directly (space-station-phase1-data-model.md section 1).
import { create } from 'zustand';
import type { SqlDatabase } from '../data/sqlite/types';
import { loadSaveGame, persistSaveGame } from '../data/saveGame';
import { createNewGame, type NewGameOptions } from '../engine/newGame';
import { runWeeklyTick } from '../engine/tick';
import type { SaveGame } from '../types';

interface GameStore {
  save: SaveGame | null;
  isLoaded: boolean;

  /** Hydrates the store from an existing save file, if one exists. */
  loadFromDb: (db: SqlDatabase) => Promise<void>;

  /** Flushes the current in-memory state back to SQLite. */
  saveToDb: (db: SqlDatabase) => Promise<void>;

  /** Creates a brand-new game, writes it to SQLite, and loads it into the store. */
  startNewGame: (db: SqlDatabase, options: NewGameOptions) => Promise<void>;

  /** Runs exactly one weekly tick (manual button or the 20-real-minute timer) and persists it. */
  advanceOneWeek: (db: SqlDatabase) => Promise<void>;
}

export const useGameStore = create<GameStore>((set, get) => ({
  save: null,
  isLoaded: false,

  loadFromDb: async (db) => {
    const save = await loadSaveGame(db);
    set({ save, isLoaded: true });
  },

  saveToDb: async (db) => {
    const { save } = get();
    if (!save) return;
    await persistSaveGame(db, save);
  },

  startNewGame: async (db, options) => {
    const save = createNewGame(options);
    await persistSaveGame(db, save);
    set({ save, isLoaded: true });
  },

  advanceOneWeek: async (db) => {
    const { save } = get();
    if (!save) return;
    const nextSave = runWeeklyTick(save);
    await persistSaveGame(db, nextSave);
    set({ save: nextSave });
  },
}));
