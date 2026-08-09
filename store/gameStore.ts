// Zustand store skeleton (Phase 1 deliverable #4): holds the "live" game
// state in memory, hydrated from SQLite on load and flushed back on save.
// No game logic lives here — that's the simulation engine's job (Phase 2+).
// Screens read from this store and dispatch actions; they never talk to
// SQLite directly (space-station-phase1-data-model.md section 1).
import { create } from 'zustand';
import type { SqlDatabase } from '../data/sqlite/types';
import { loadSaveGame, persistSaveGame } from '../data/saveGame';
import { createNewGame, type NewGameOptions } from '../engine/newGame';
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
}));
