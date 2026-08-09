// Pure, DB-free "new game" initializer — Phase 1 deliverable #5. Produces a
// fully-formed SaveGame in memory; the caller (store layer) is responsible
// for persisting it. See space-station-phase1-data-model.md section 5.
import type {
  SaveGame,
  Ring,
  RingType,
  CrewPool,
  CrewLeader,
  CrewLeaderRole,
  Faction,
  FactionName,
  StationInventoryItem,
  Difficulty,
} from '../types';
import { MANDATORY_RING_SLOTS } from '../types';
import { generateId } from './id';
import { deriveGravityLevel, deriveEdgeSpeed } from './ringPhysics';
import { generateCrewLeaderName } from './names';
import { addYears } from './gameDate';
import { STARTING_TREASURY_BY_DIFFICULTY, DEBT_INTEREST_RATE_BY_DIFFICULTY } from './economy';

const ALL_FACTION_NAMES: FactionName[] = [
  'soviet',
  'chinese',
  'earthling-us',
  'european-consortium',
  'megacorp',
  'lunan',
  'belter-collective',
  'martian-colonial-authority',
  'luddite-enclave',
  'automated-ai-station',
  'pirates-smugglers',
  'space-aliens',
  'anti-space-earth-lobby',
];

const STARTING_ALTITUDE_KM = 400;

export interface NewGameOptions {
  stationName: string;
  stationDirectorName: string;
  factionAffiliation: FactionName;
  difficulty: Difficulty;
  gameStartDate: string; // ISO date
}

function buildMandatoryRing(type: RingType, slotIndex: number, foundedDate: string): Ring {
  return {
    id: generateId(),
    name: defaultRingName(type),
    slotIndex,
    type,
    status: 'active',
    tier: 1,
    gravityLevel: deriveGravityLevel(slotIndex),
    constructionStartDate: foundedDate,
    completionDate: foundedDate,
    maintenanceDebt: 0,
    capacityWorkers: 50,
    capacityGuests: type === 'habitation-medical' ? 200 : 0,
    assignedLeaderId: null,
    assignedWorkerCount: 0,
    requiredWorkerCount: 10,
    moraleLocal: 75,
    radiationShielding: 1,
    radiationExposureRisk: 0,
    constructionProgressPercent: 100,
    agricultureRingType: null,
    heatGenerated: 0,
    heatRadiated: 0,
    radiatorEfficiency: 1,
    edgeSpeed: deriveEdgeSpeed(slotIndex),
    levels: [],
  };
}

function defaultRingName(type: RingType): string {
  switch (type) {
    case 'docking-bay':
      return 'Docking Bay';
    case 'environment-comms':
      return 'Environment & Comms';
    case 'habitation-medical':
      return 'Habitation & Medical';
    default:
      return type;
  }
}

function buildEmptyCrewPool(ringId: string): CrewPool {
  return {
    ringId,
    count: 0,
    averageSkill: 0,
    moraleAverage: 75,
    vacancyCount: 10,
    wageIndex: 1,
    realWageTrend: 'holding',
  };
}

// One named department head per mandatory ring at game start, so crew
// tenure (Phase 2) has something real to advance from week one.
function buildStartingCrewLeader(ring: Ring): CrewLeader {
  return {
    id: generateId(),
    name: generateCrewLeaderName(),
    role: ring.type as CrewLeaderRole,
    skillLevel: 0.5,
    age: 35 + Math.floor(Math.random() * 20),
    status: 'active',
    assignedRingId: ring.id,
    morale: 75,
    traits: [],
    tenureWeeks: 0,
  };
}

function buildFaction(name: FactionName, playerFaction: FactionName): Faction {
  const isPlayerFaction = name === playerFaction;
  return {
    id: generateId(),
    name,
    standing: isPlayerFaction ? 100 : 0,
    relationshipState: isPlayerFaction ? 'ally' : 'neutral',
    lastInteractionDate: null,
    tradeOffersActive: [],
    specialFlags: {},
  };
}

// Comic flavor items, pre-seeded at game start (section 2.6): low dollar
// value, but they generate wry station-log entries when eventually sold.
const COMIC_INVENTORY_ITEM_TYPES = ['doughnut-machine', 'pizza-oven', 'nonfunctional-refrigeration-module'];

function buildComicInventoryItems(acquiredDate: string): StationInventoryItem[] {
  return COMIC_INVENTORY_ITEM_TYPES.map((itemType) => ({
    id: generateId(),
    category: 'equipment',
    itemType,
    acquiredDate,
    condition: 1,
    purchaseCost: 500,
    currentSellValue: 500 * 0.85, // conditionFactor at "lightly used" upper bound
    isListed: false,
    notes: '',
  }));
}

export function createNewGame(options: NewGameOptions): SaveGame {
  const { stationName, stationDirectorName, factionAffiliation, difficulty, gameStartDate } = options;

  const rings: Ring[] = (
    Object.entries(MANDATORY_RING_SLOTS) as [keyof typeof MANDATORY_RING_SLOTS, number][]
  ).map(([type, slotIndex]) => buildMandatoryRing(type as RingType, slotIndex, gameStartDate));

  return {
    station: {
      id: generateId(),
      name: stationName,
      stationDirectorName,
      foundedDate: gameStartDate,
      currentDate: gameStartDate,
      factionAffiliation,
      difficulty,
      treasury: STARTING_TREASURY_BY_DIFFICULTY[difficulty],
      debtInterestRate: DEBT_INTEREST_RATE_BY_DIFFICULTY[difficulty],
      inflationIndex: 1,
      reputationGlobal: 50,
      hubFlyingLessonsUnlocked: false,
      massBalance: 1,
      totalAngularMomentum: 0,
      orbitalAltitude: STARTING_ALTITUDE_KM,
      orbitalPeriod: 92.5, // minutes, roughly matching 400km LEO
      orbitalDecayRate: 0.001,
    },
    spindle: {
      id: generateId(),
      heatGenerated: 0,
      heatRadiated: 0,
      radiatorEfficiency: 1,
      newtonsRequired: 0,
      newtonsApplied: 0,
      newtonsRemainder: 0,
    },
    rings,
    crewLeaders: rings.map(buildStartingCrewLeader),
    crewPools: rings.map((r) => buildEmptyCrewPool(r.id)),
    crewSourceEvents: [],
    ships: [],
    factions: ALL_FACTION_NAMES.map((name) => buildFaction(name, factionAffiliation)),
    budgetLedger: [],
    mineralMarket: [],
    supplyContracts: [],
    miningIncidents: [],
    stationInventory: buildComicInventoryItems(gameStartDate),
    events: [],
    milestones: [],
    stationLog: [],
    touristReviews: [],
    gameClock: {
      id: generateId(),
      realMinutesPerGameWeek: 20,
      gameStartDate,
      gameCurrentDate: gameStartDate,
      gameEndDate: addYears(gameStartDate, 100),
    },
  };
}
