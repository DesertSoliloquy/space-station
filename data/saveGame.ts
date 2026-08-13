// Aggregates the per-table repositories into whole-save load/persist
// operations. This is the only module the store layer talks to for
// database I/O — screens never touch SQLite directly (per the architecture
// in space-station-phase1-data-model.md section 1).
import type { SqlDatabase } from './sqlite/types';
import type { SaveGame } from '../types';
import * as repo from './repositories';

/** Loads the full save file into memory. Returns null if no game has been started yet. */
export async function loadSaveGame(db: SqlDatabase): Promise<SaveGame | null> {
  const station = await repo.getStation(db);
  const spindle = await repo.getSpindle(db);
  const gameClock = await repo.getGameClock(db);
  if (!station || !spindle || !gameClock) return null;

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
  await repo.saveStation(db, save.station);
  await repo.saveSpindle(db, save.spindle);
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
