// Aggregates the per-table repositories into whole-save load/persist
// operations. This is the only module the store layer talks to for
// database I/O — screens never touch SQLite directly (per the architecture
// in space-station-phase1-data-model.md section 1).
import type { SqlDatabase } from './sqlite/types';
import type { SaveGame, StationEnergy, Difficulty } from '../types';
import * as repo from './repositories';
import { SCHEMA_STATEMENTS } from './schema';

// Duplicated from engine/energy.ts's STARTING_PV_ARRAY_CAPACITY /
// STARTING_SOLAR_FILL_BY_DIFFICULTY rather than imported — data/ stays
// DB-only with no engine/ dependency, matching this project's one-way
// layering (UI -> store -> data, store -> engine). Only used as a
// fallback for saves that predate the station_energy table; see below.
const FALLBACK_STARTING_PV_ARRAY_CAPACITY = 200;
const FALLBACK_STARTING_SOLAR_FILL_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 0.6,
  moderate: 0.5,
  hard: 0.4,
};

// Same UUID-v4-shaped generator as engine/id.ts's generateId, duplicated
// for the same data/-stays-DB-only reason as the constants above.
function generateFallbackId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const ALL_TABLE_NAMES = SCHEMA_STATEMENTS.map((stmt) => stmt.match(/CREATE TABLE IF NOT EXISTS (\w+)/)?.[1]).filter(
  (name): name is string => !!name
);

/** Wipes every row of every table. `getStation`/`getSpindle`/`getGameClock`
 * each fetch their one row via `SELECT ... LIMIT 1` with no filtering, so
 * starting a new game over an existing save without first clearing every
 * table would leave old and new rows mixed together — which row "wins" for
 * a LIMIT-1 read is undefined, and every other table would show old and
 * new entities (rings, crew, ships, ...) simultaneously. Must run before
 * `persistSaveGame` writes a freshly-created game. */
export async function resetSaveGame(db: SqlDatabase): Promise<void> {
  await db.execAsync('BEGIN');
  try {
    for (const table of ALL_TABLE_NAMES) {
      await db.execAsync(`DELETE FROM ${table}`);
    }
    await db.execAsync('COMMIT');
  } catch (err) {
    await db.execAsync('ROLLBACK');
    throw err;
  }
}

/** Loads the full save file into memory. Returns null if no game has been started yet. */
export async function loadSaveGame(db: SqlDatabase): Promise<SaveGame | null> {
  const station = await repo.getStation(db);
  const spindle = await repo.getSpindle(db);
  const gameClock = await repo.getGameClock(db);
  if (!station || !spindle || !gameClock) return null;

  // station_energy is a brand-new table (space-station-content-design.md
  // Part 3) — an existing on-device save has the table (CREATE TABLE IF
  // NOT EXISTS in schema.ts) but no row in it, since nothing ever wrote
  // one. Unlike station/spindle/gameClock above, a missing row here must
  // NOT be treated as "no save exists" (that would erase existing
  // progress) — fall back to the same starting values a new game would get.
  const loadedStationEnergy = await repo.getStationEnergy(db);
  const stationEnergy: StationEnergy =
    loadedStationEnergy ?? {
      id: generateFallbackId(),
      pvArrayCapacity: FALLBACK_STARTING_PV_ARRAY_CAPACITY,
      pvExpansionsPurchased: 0,
      lagrangeCapacity: 0,
      solarFillPercent: FALLBACK_STARTING_SOLAR_FILL_BY_DIFFICULTY[station.difficulty],
      shortfallPenaltyPercent: 0,
    };

  const [
    rings,
    crewLeaders,
    crewPools,
    crewSourceEvents,
    ships,
    factions,
    budgetLedger,
    mineralMarket,
    supplyContracts,
    miningIncidents,
    stationInventory,
    events,
    milestones,
    stationLog,
    touristReviews,
    morningMeetingTasks,
    orbitalSuites,
    pendingLogFollowups,
    patents,
    refugeeGroups,
    alienDiscoveries,
  ] = await Promise.all([
    repo.getAllRings(db),
    repo.getAllCrewLeaders(db),
    repo.getAllCrewPools(db),
    repo.getAllCrewSourceEvents(db),
    repo.getAllShips(db),
    repo.getAllFactions(db),
    repo.getAllBudgetLedgerEntries(db),
    repo.getAllMineralMarkets(db),
    repo.getAllSupplyContracts(db),
    repo.getAllMiningIncidents(db),
    repo.getAllStationInventoryItems(db),
    repo.getAllEvents(db),
    repo.getAllMilestones(db),
    repo.getAllStationLogEntries(db),
    repo.getAllTouristReviews(db),
    repo.getAllMorningMeetingTasks(db),
    repo.getAllOrbitalSuites(db),
    repo.getAllPendingLogFollowups(db),
    repo.getAllPatents(db),
    repo.getAllRefugeeGroups(db),
    repo.getAllAlienDiscoveries(db),
  ]);

  return {
    station,
    spindle,
    stationEnergy,
    rings,
    crewLeaders,
    crewPools,
    crewSourceEvents,
    ships,
    factions,
    budgetLedger,
    mineralMarket,
    supplyContracts,
    miningIncidents,
    stationInventory,
    events,
    milestones,
    stationLog,
    touristReviews,
    gameClock,
    morningMeetingTasks,
    orbitalSuites,
    pendingLogFollowups,
    patents,
    refugeeGroups,
    alienDiscoveries,
  };
}

/** Writes the full in-memory save state back to SQLite. */
export async function persistSaveGame(db: SqlDatabase, save: SaveGame): Promise<void> {
  // Every call re-writes every row of every table (dozens to hundreds of
  // individual statements once a game has run for a while), plus a few
  // full-table SELECTs for the append-only log tables. Without an explicit
  // transaction, each statement is its own implicit commit — on real
  // on-device SQLite (unlike the fast local node:sqlite used by the
  // verify:phaseN scripts) that's a real fsync per statement, so this grows
  // from instant to multi-second as the save accumulates data. Wrapping the
  // whole thing in one transaction turns that into a single commit.
  await db.execAsync('BEGIN');
  try {
    await persistSaveGameUnwrapped(db, save);
    await db.execAsync('COMMIT');
  } catch (err) {
    await db.execAsync('ROLLBACK');
    throw err;
  }
}

async function persistSaveGameUnwrapped(db: SqlDatabase, save: SaveGame): Promise<void> {
  await repo.saveStation(db, save.station);
  await repo.saveSpindle(db, save.spindle);
  await repo.saveStationEnergy(db, save.stationEnergy);
  await repo.saveGameClock(db, save.gameClock);

  for (const ring of save.rings) await repo.saveRing(db, ring);
  for (const leader of save.crewLeaders) await repo.saveCrewLeader(db, leader);
  for (const pool of save.crewPools) await repo.saveCrewPool(db, pool);
  for (const ship of save.ships) await repo.saveShip(db, ship);
  for (const faction of save.factions) await repo.saveFaction(db, faction);
  for (const market of save.mineralMarket) await repo.saveMineralMarket(db, market);
  for (const contract of save.supplyContracts) await repo.saveSupplyContract(db, contract);
  for (const incident of save.miningIncidents) await repo.saveMiningIncident(db, incident);
  for (const item of save.stationInventory) await repo.saveStationInventoryItem(db, item);
  for (const event of save.events) await repo.saveEvent(db, event);
  for (const milestone of save.milestones) await repo.saveMilestone(db, milestone);
  for (const task of save.morningMeetingTasks) await repo.saveMorningMeetingTask(db, task);
  for (const suite of save.orbitalSuites) await repo.saveOrbitalSuite(db, suite);
  for (const patent of save.patents) await repo.savePatent(db, patent);
  for (const group of save.refugeeGroups) await repo.saveRefugeeGroup(db, group);
  for (const discovery of save.alienDiscoveries) await repo.saveAlienDiscovery(db, discovery);

  // Log-style tables are append-only from the store's perspective; only rows
  // not yet in the DB get inserted, keyed by id.
  const existingCrewEventIds = new Set((await repo.getAllCrewSourceEvents(db)).map((e) => e.id));
  for (const e of save.crewSourceEvents) if (!existingCrewEventIds.has(e.id)) await repo.insertCrewSourceEvent(db, e);

  const existingLedgerIds = new Set((await repo.getAllBudgetLedgerEntries(db)).map((e) => e.id));
  for (const e of save.budgetLedger) if (!existingLedgerIds.has(e.id)) await repo.insertBudgetLedgerEntry(db, e);

  const existingLogIds = new Set((await repo.getAllStationLogEntries(db)).map((e) => e.id));
  for (const e of save.stationLog) if (!existingLogIds.has(e.id)) await repo.insertStationLogEntry(db, e);

  const existingReviewIds = new Set((await repo.getAllTouristReviews(db)).map((e) => e.id));
  for (const e of save.touristReviews) if (!existingReviewIds.has(e.id)) await repo.insertTouristReview(db, e);

  // Pending followups are a scheduling queue, not a log: new ones get
  // inserted, and any no longer present in-memory (because the tick engine
  // published and removed them) get deleted rather than left orphaned.
  const existingFollowups = await repo.getAllPendingLogFollowups(db);
  const currentFollowupIds = new Set(save.pendingLogFollowups.map((f) => f.id));
  const existingFollowupIds = new Set(existingFollowups.map((f) => f.id));
  for (const f of save.pendingLogFollowups) if (!existingFollowupIds.has(f.id)) await repo.insertPendingLogFollowup(db, f);
  for (const f of existingFollowups) if (!currentFollowupIds.has(f.id)) await repo.deletePendingLogFollowup(db, f.id);
}
