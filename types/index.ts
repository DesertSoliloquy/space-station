export * from './common';
export * from './station';
export * from './ring';
export * from './crew';
export * from './ship';
export * from './faction';
export * from './economy';
export * from './event';
export * from './milestone';
export * from './stationLog';
export * from './touristReview';
export * from './gameClock';
export * from './morningMeeting';
export * from './suite';
export * from './patent';
export * from './refugee';
export * from './alienDiscovery';
export * from './energy';

import type { Station, Spindle } from './station';
import type { StationEnergy } from './energy';
import type { Ring } from './ring';
import type { CrewLeader, CrewPool, CrewSourceEvent } from './crew';
import type { Ship } from './ship';
import type { Faction } from './faction';
import type {
  BudgetLedgerEntry,
  MineralMarket,
  SupplyContract,
  MiningIncident,
  StationInventoryItem,
} from './economy';
import type { StationEvent } from './event';
import type { Milestone } from './milestone';
import type { StationLogEntry, PendingLogFollowup } from './stationLog';
import type { TouristReview } from './touristReview';
import type { GameClock } from './gameClock';
import type { MorningMeetingTask } from './morningMeeting';
import type { OrbitalSuite } from './suite';
import type { Patent } from './patent';
import type { RefugeeGroup } from './refugee';
import type { AlienDiscovery } from './alienDiscovery';

/** The full in-memory shape of a save file — everything the game tracks. */
export interface SaveGame {
  station: Station;
  spindle: Spindle;
  stationEnergy: StationEnergy;
  rings: Ring[];
  crewLeaders: CrewLeader[];
  crewPools: CrewPool[];
  crewSourceEvents: CrewSourceEvent[];
  ships: Ship[];
  factions: Faction[];
  budgetLedger: BudgetLedgerEntry[];
  mineralMarket: MineralMarket[];
  supplyContracts: SupplyContract[];
  miningIncidents: MiningIncident[];
  stationInventory: StationInventoryItem[];
  events: StationEvent[];
  milestones: Milestone[];
  stationLog: StationLogEntry[];
  touristReviews: TouristReview[];
  gameClock: GameClock;
  morningMeetingTasks: MorningMeetingTask[];
  orbitalSuites: OrbitalSuite[];
  pendingLogFollowups: PendingLogFollowup[];
  patents: Patent[];
  refugeeGroups: RefugeeGroup[];
  alienDiscoveries: AlienDiscovery[];
}
