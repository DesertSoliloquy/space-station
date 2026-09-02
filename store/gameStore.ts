// Zustand store: holds the "live" game state in memory, hydrated from
// SQLite on load and flushed back on save/tick. No game logic lives here —
// ticks are delegated to the simulation engine (engine/tick.ts). Screens
// read from this store and dispatch actions; they never talk to SQLite
// directly (space-station-phase1-data-model.md section 1).
import { create } from 'zustand';
import type { SqlDatabase } from '../data/sqlite/types';
import { loadSaveGame, persistSaveGame, resetSaveGame } from '../data/saveGame';
import { createNewGame, type NewGameOptions } from '../engine/newGame';
import { runWeeklyTick } from '../engine/tick';
import { startRingConstruction as startRingConstructionEngine } from '../engine/ringConstruction';
import { generateTestTask, approveTask as approveTaskEngine, rejectTask as rejectTaskEngine } from '../engine/morningMeeting';
import { buyEquipment as buyEquipmentEngine, buyAiLogistics as buyAiLogisticsEngine } from '../engine/purchasing';
import { offerRaise as offerRaiseEngine } from '../engine/payroll';
import {
  dispatchShip as dispatchShipEngine,
  buyMiningCraft as buyMiningCraftEngine,
  sellMiningCraft as sellMiningCraftEngine,
  type MiningDestination,
} from '../engine/mining';
import { buySuite as buySuiteEngine } from '../engine/suites';
import { resolveNeighborStationFailure as resolveNeighborStationFailureEngine } from '../engine/factionEvents';
import { grubstakeProspector as grubstakeProspectorEngine, type GrubstakeTier } from '../engine/prospecting';
import {
  buyPvArrayExpansion as buyPvArrayExpansionEngine,
  buyLagrangeExpansion as buyLagrangeExpansionEngine,
  buyGeneratorFuel as buyGeneratorFuelEngine,
} from '../engine/energy';
import { expandDockingBay as expandDockingBayEngine } from '../engine/dockingBay';
import { listItemForSale as listItemForSaleEngine } from '../engine/sales';
import type { AiLogisticsTier } from '../engine/equipmentCatalog';
import type { SaveGame, RingType, SuiteNumber } from '../types';

interface GameStore {
  save: SaveGame | null;
  isLoaded: boolean;
  /** True while advanceOneWeek's tick+persist is in flight — guards against
   * a second call (rapid button taps, or the manual button racing the
   * 20-real-minute auto-advance timer) starting a second SQLite
   * transaction before the first one commits. */
  isAdvancingWeek: boolean;

  /** space-station-addendum-acknowledged-button.md — keys (StationLogEntry
   * id, TouristReview id, or the fixed Transportation Director briefing
   * key) of this week's informational briefing items the player has
   * tapped "Acknowledged" on. UI-only, never written to SQLite — surviving
   * tab navigation only requires living in the store, not the save file —
   * and cleared every tick so new items always start unacknowledged. */
  acknowledgedBriefIds: Set<string>;

  /** Hydrates the store from an existing save file, if one exists. */
  loadFromDb: (db: SqlDatabase) => Promise<void>;

  /** Flushes the current in-memory state back to SQLite. */
  saveToDb: (db: SqlDatabase) => Promise<void>;

  /** Creates a brand-new game, writes it to SQLite, and loads it into the store. */
  startNewGame: (db: SqlDatabase, options: NewGameOptions) => Promise<void>;

  /** Permanently erases the current save and clears the store back to
   * `save: null`, so the app falls back to the Start screen's existing
   * new-game flow — used by the in-game "Start a New Game" button. */
  resetGame: (db: SqlDatabase) => Promise<void>;

  /** Runs exactly one weekly tick (manual button or the 20-real-minute timer) and persists it. */
  advanceOneWeek: (db: SqlDatabase) => Promise<void>;

  /** Marks an informational briefing item as acknowledged for the current week. */
  acknowledgeBrief: (id: string) => void;

  /** Starts construction on an open slot. Returns an error message on failure, null on success. */
  startRingConstruction: (db: SqlDatabase, slotIndex: number, ringType: RingType) => Promise<string | null>;

  /** Debug-only: adds one placeholder task to the morning-meeting queue. */
  generateTestTask: (db: SqlDatabase) => Promise<void>;

  /** Approves a pending task, deducting its cost. Returns an error message on failure, null on success. */
  approveTask: (db: SqlDatabase, taskId: string) => Promise<string | null>;

  /** Rejects a pending task with no cost. Returns an error message on failure, null on success. */
  rejectTask: (db: SqlDatabase, taskId: string) => Promise<string | null>;

  /** Lists a station-inventory item for sale, creating a pending morning-meeting
   * task (approving credits the sale, per economics.md section 14's approval
   * requirement). Returns an error message on failure, null on success. */
  listItemForSale: (db: SqlDatabase, itemId: string) => Promise<string | null>;

  /** Buys `quantity` of a catalog item's variant. Returns an error message on failure, null on success. */
  buyEquipment: (db: SqlDatabase, slug: string, variantIndex: number, quantity: number) => Promise<string | null>;

  /** Buys a tier of AI logistics coverage. Returns an error message on failure, null on success. */
  buyAiLogistics: (db: SqlDatabase, weeks: AiLogisticsTier['weeks']) => Promise<string | null>;

  /** Offers a raise beyond inflation. Returns an error message on failure, null on success. */
  offerRaise: (db: SqlDatabase, raisePercent: number) => Promise<string | null>;

  /** Dispatches a docked mining ship — destination is fixed by its type. Returns an error message on failure, null on success. */
  dispatchShip: (db: SqlDatabase, shipId: string) => Promise<string | null>;

  /** Buys a new Luna or Belt mining craft (capital purchase). Returns an error message on failure, null on success. */
  buyMiningCraft: (db: SqlDatabase, destination: MiningDestination) => Promise<string | null>;

  /** Sells a worn mining craft at its depreciated value. Returns an error message on failure, null on success. */
  sellMiningCraft: (db: SqlDatabase, shipId: string) => Promise<string | null>;

  /** Expands the docking bay's capacity by one tier (capital purchase). Returns an error message on failure, null on success. */
  expandDockingBay: (db: SqlDatabase) => Promise<string | null>;

  /** Buys an orbital suite (capital purchase, one at a time). Returns an error message on failure, null on success. */
  buySuite: (db: SqlDatabase, suiteNumber: SuiteNumber) => Promise<string | null>;

  /** Resolves a neighbor-station catastrophic-failure event (fund/decline). Returns an error message on failure, null on success. */
  resolveStationEvent: (db: SqlDatabase, eventId: string, choiceId: string) => Promise<string | null>;

  /** Grubstakes a prospector at the given tier, resolving the outcome immediately. Returns an error message on failure, null on success. */
  grubstakeProspector: (db: SqlDatabase, tier: GrubstakeTier) => Promise<string | null>;

  /** Buys a repeatable PV array capacity expansion. Returns an error message on failure, null on success. */
  buyPvArrayExpansion: (db: SqlDatabase) => Promise<string | null>;

  /** Buys a repeatable Lagrange solar utility capacity expansion. Returns an error message on failure, null on success. */
  buyLagrangeExpansion: (db: SqlDatabase) => Promise<string | null>;

  /** Buys `quantity` units of generator fuel. Returns an error message on failure, null on success. */
  buyGeneratorFuel: (db: SqlDatabase, quantity: number) => Promise<string | null>;
}

export const useGameStore = create<GameStore>((set, get) => ({
  save: null,
  isLoaded: false,
  isAdvancingWeek: false,
  acknowledgedBriefIds: new Set(),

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
    // Wipe first: this is also called to start over on top of an existing
    // save (the in-game "Start a New Game" button), and every table's
    // single-row reads (station/spindle/gameClock) assume exactly one row —
    // inserting a new one without clearing the old leaves two, with which
    // one "wins" undefined, and every other table would mix old and new
    // entities together. See resetSaveGame in data/saveGame.ts.
    await resetSaveGame(db);
    const save = createNewGame(options);
    await persistSaveGame(db, save);
    set({ save, isLoaded: true });
  },

  resetGame: async (db) => {
    await resetSaveGame(db);
    set({ save: null });
  },

  advanceOneWeek: async (db) => {
    const { save, isAdvancingWeek } = get();
    if (!save || isAdvancingWeek) return;
    set({ isAdvancingWeek: true });
    try {
      const nextSave = runWeeklyTick(save);
      await persistSaveGame(db, nextSave);
      set({ save: nextSave, acknowledgedBriefIds: new Set() });
    } finally {
      set({ isAdvancingWeek: false });
    }
  },

  acknowledgeBrief: (id) => {
    set((state) => ({ acknowledgedBriefIds: new Set(state.acknowledgedBriefIds).add(id) }));
  },

  startRingConstruction: async (db, slotIndex, ringType) => {
    const { save } = get();
    if (!save) return 'No active game.';
    const result = startRingConstructionEngine(save, slotIndex, ringType);
    if (result.error) return result.error;
    await persistSaveGame(db, result.save);
    set({ save: result.save });
    return null;
  },

  generateTestTask: async (db) => {
    const { save } = get();
    if (!save) return;
    const task = generateTestTask(save.station.currentDate);
    const nextSave: SaveGame = { ...save, morningMeetingTasks: [...save.morningMeetingTasks, task] };
    await persistSaveGame(db, nextSave);
    set({ save: nextSave });
  },

  approveTask: async (db, taskId) => {
    const { save } = get();
    if (!save) return 'No active game.';
    const result = approveTaskEngine(save, taskId);
    if (result.error) return result.error;
    await persistSaveGame(db, result.save);
    set({ save: result.save });
    return null;
  },

  rejectTask: async (db, taskId) => {
    const { save } = get();
    if (!save) return 'No active game.';
    const result = rejectTaskEngine(save, taskId);
    if (result.error) return result.error;
    await persistSaveGame(db, result.save);
    set({ save: result.save });
    return null;
  },

  listItemForSale: async (db, itemId) => {
    const { save } = get();
    if (!save) return 'No active game.';
    const result = listItemForSaleEngine(save, itemId);
    if (result.error) return result.error;
    await persistSaveGame(db, result.save);
    set({ save: result.save });
    return null;
  },

  buyEquipment: async (db, slug, variantIndex, quantity) => {
    const { save } = get();
    if (!save) return 'No active game.';
    const result = buyEquipmentEngine(save, slug, variantIndex, quantity);
    if (result.error) return result.error;
    await persistSaveGame(db, result.save);
    set({ save: result.save });
    return null;
  },

  buyAiLogistics: async (db, weeks) => {
    const { save } = get();
    if (!save) return 'No active game.';
    const result = buyAiLogisticsEngine(save, weeks);
    if (result.error) return result.error;
    await persistSaveGame(db, result.save);
    set({ save: result.save });
    return null;
  },

  offerRaise: async (db, raisePercent) => {
    const { save } = get();
    if (!save) return 'No active game.';
    const result = offerRaiseEngine(save, raisePercent);
    if (result.error) return result.error;
    await persistSaveGame(db, result.save);
    set({ save: result.save });
    return null;
  },

  dispatchShip: async (db, shipId) => {
    const { save } = get();
    if (!save) return 'No active game.';
    const result = dispatchShipEngine(save, shipId);
    if (result.error) return result.error;
    await persistSaveGame(db, result.save);
    set({ save: result.save });
    return null;
  },

  buySuite: async (db, suiteNumber) => {
    const { save } = get();
    if (!save) return 'No active game.';
    const result = buySuiteEngine(save, suiteNumber);
    if (result.error) return result.error;
    await persistSaveGame(db, result.save);
    set({ save: result.save });
    return null;
  },

  resolveStationEvent: async (db, eventId, choiceId) => {
    const { save } = get();
    if (!save) return 'No active game.';
    const result = resolveNeighborStationFailureEngine(save, eventId, choiceId);
    if (result.error) return result.error;
    await persistSaveGame(db, result.save);
    set({ save: result.save });
    return null;
  },

  grubstakeProspector: async (db, tier) => {
    const { save } = get();
    if (!save) return 'No active game.';
    const result = grubstakeProspectorEngine(save, tier);
    if (result.error) return result.error;
    await persistSaveGame(db, result.save);
    set({ save: result.save });
    return null;
  },

  buyPvArrayExpansion: async (db) => {
    const { save } = get();
    if (!save) return 'No active game.';
    const result = buyPvArrayExpansionEngine(save);
    if (result.error) return result.error;
    await persistSaveGame(db, result.save);
    set({ save: result.save });
    return null;
  },

  buyLagrangeExpansion: async (db) => {
    const { save } = get();
    if (!save) return 'No active game.';
    const result = buyLagrangeExpansionEngine(save);
    if (result.error) return result.error;
    await persistSaveGame(db, result.save);
    set({ save: result.save });
    return null;
  },

  buyGeneratorFuel: async (db, quantity) => {
    const { save } = get();
    if (!save) return 'No active game.';
    const result = buyGeneratorFuelEngine(save, quantity);
    if (result.error) return result.error;
    await persistSaveGame(db, result.save);
    set({ save: result.save });
    return null;
  },

  buyMiningCraft: async (db, destination) => {
    const { save } = get();
    if (!save) return 'No active game.';
    const result = buyMiningCraftEngine(save, destination);
    if (result.error) return result.error;
    await persistSaveGame(db, result.save);
    set({ save: result.save });
    return null;
  },

  sellMiningCraft: async (db, shipId) => {
    const { save } = get();
    if (!save) return 'No active game.';
    const result = sellMiningCraftEngine(save, shipId);
    if (result.error) return result.error;
    await persistSaveGame(db, result.save);
    set({ save: result.save });
    return null;
  },

  expandDockingBay: async (db) => {
    const { save } = get();
    if (!save) return 'No active game.';
    const result = expandDockingBayEngine(save);
    if (result.error) return result.error;
    await persistSaveGame(db, result.save);
    set({ save: result.save });
    return null;
  },
}));
