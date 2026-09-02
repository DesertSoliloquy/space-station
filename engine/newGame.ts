// Pure, DB-free "new game" initializer — Phase 1 deliverable #5. Produces a
// fully-formed SaveGame in memory; the caller (store layer) is responsible
// for persisting it. See space-station-phase1-data-model.md section 5.
import type {
  SaveGame,
  Ring,
  RingType,
  Faction,
  FactionName,
  StationInventoryItem,
  InventoryItemCategory,
  Difficulty,
  Ship,
  ShipStatus,
  MineralMarket,
  MineralType,
} from '../types';
import { MANDATORY_RING_SLOTS } from '../types';
import { generateId } from './id';
import { deriveGravityLevel, deriveEdgeSpeed, deriveHeatGenerated, deriveRingLevels } from './ringPhysics';
import { addYears, addWeeks } from './gameDate';
import { STARTING_TREASURY_BY_DIFFICULTY, DEBT_INTEREST_RATE_BY_DIFFICULTY } from './economy';
import { UNION_NEGOTIATION_INTERVAL_WEEKS } from './payroll';
import { buildEmptyCrewPool } from './crewPool';
import { buildRingLeader, buildStationWideLeaders, seedRingCrewPool } from './orgChart';
import { LOOP_DURATIONS, rollCargoValue } from './mining';
import { generateShipCallsign } from './shipNames';
import { ALL_SUITE_NUMBERS, STARTING_OCCUPIED_SUITE_COUNT, rollGuestStayWeeks } from './suites';
import { EQUIPMENT_CATALOG } from './equipmentCatalog';
import {
  STARTING_PV_ARRAY_CAPACITY,
  STARTING_SOLAR_FILL_BY_DIFFICULTY,
  deriveRingEnergyDemand,
  GENERATOR_FUEL_ITEM_TYPE,
  GENERATOR_FUEL_UNIT_PRICE,
} from './energy';
import { computeStationPopulation, FOOD_WATER_UNITS_PER_PERSON_PER_WEEK } from './farming';
import type { OrbitalSuite } from '../types';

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
  // space-station-phase9-addendum-safety-net.md Part 2 item 6 — this was
  // hardcoded to 0/0 (unlike startRingConstruction's player-built rings,
  // which correctly call deriveHeatGenerated), so every mandatory ring's
  // detail tab showed no heat at all despite the UI itself being wired up
  // correctly — a data bug, not a display bug.
  const heatGenerated = deriveHeatGenerated(deriveRingEnergyDemand());
  const radiatorEfficiency = 1;
  const ringId = generateId();
  const edgeSpeed = deriveEdgeSpeed(slotIndex);
  return {
    id: ringId,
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
    heatGenerated,
    heatRadiated: heatGenerated * radiatorEfficiency,
    radiatorEfficiency,
    edgeSpeed,
    // Was hardcoded to [] — same class of bug as the heat fix above, found
    // while building tourism occupancy (space-station-economics.md section
    // 2): every ring is supposed to get 3 levels (ringPhysics.ts), but a
    // mandatory ring's detail view showed none at all.
    levels: deriveRingLevels(ringId, slotIndex, edgeSpeed),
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

// space-station-content-design.md Part 3 — "law mandates public financial
// disclosures from all stations." Synthetic, plausible figures for every
// rival faction, generated once at game start rather than a simulated
// rival economy — a comparison display, not a new economic subsystem.
const RIVAL_PUBLISHED_TREASURY_RANGE: [number, number] = [400_000_000, 3_200_000_000];
const RIVAL_PUBLISHED_WEEKLY_INCOME_RANGE: [number, number] = [8_000_000, 60_000_000];

function randomInRange([min, max]: [number, number]): number {
  return min + Math.random() * (max - min);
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
    publishedTreasury: isPlayerFaction ? null : randomInRange(RIVAL_PUBLISHED_TREASURY_RANGE),
    publishedWeeklyIncome: isPlayerFaction ? null : randomInRange(RIVAL_PUBLISHED_WEEKLY_INCOME_RANGE),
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
    quantity: 1,
  }));
}

// space-station-fix-display-starting-values-difficulty.md — food/water,
// fuel canisters, and generator fuel previously started at zero (only
// buildComicInventoryItems ran), scaled by difficulty the same way
// treasury already is.
//
// Food & water: space-station-economics.md section 7's "90 days of
// food/water/supplies stockpile" is the pre-existing (flat, not
// difficulty-scaled) anchor — moderate's 13 weeks lands close to that
// figure; easy/hard spread outward from it the same way the starting
// fleet counts do. space-station-fix-resource-consumption-farming.md wires
// up real population-scaled weekly consumption (engine/farming.ts); the
// starting quantity below multiplies these weeks by the real starting
// population rather than a flat per-week unit count, so the "N weeks of
// buffer" promise stays accurate against the new real consumption rate.
const FOOD_WATER_STARTING_WEEKS_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 20,
  moderate: 13,
  hard: 7,
};

// Fuel canisters have no documented starting quantity or consumption
// rate anywhere — a "few weeks' worth" pacing choice per the addendum's
// own instruction, scaled the same easy > moderate > hard way.
const FUEL_CANISTER_STARTING_COUNT_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 10,
  moderate: 6,
  hard: 3,
};

// Generator fuel is sized against the real post-energy-completion math,
// not guessed: the 3 mandatory rings now demand a flat 300 EU/week
// combined (RING_ENERGY_DEMAND_EU × 3), while starting PV supply alone
// (STARTING_PV_ARRAY_CAPACITY × STARTING_SOLAR_FILL_BY_DIFFICULTY ×
// PV_CONVERSION_EFFICIENCY) covers only ~89/74/59 EU of that at
// easy/moderate/hard — without a starting fuel buffer every new game
// would open in an immediate, unavoidable energy shortfall. These
// quantities give roughly 17/11/6 weeks of coverage at each difficulty's
// starting gap, tapering hard's buffer to just above
// ENERGY_WARNING_WEEKS_OF_RUNWAY (4) rather than below it.
const GENERATOR_FUEL_STARTING_COUNT_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 12,
  moderate: 8,
  hard: 5,
};

function buildStartingConsumableItem(
  itemType: string,
  category: InventoryItemCategory,
  unitPrice: number,
  quantity: number,
  acquiredDate: string
): StationInventoryItem {
  const purchaseCost = unitPrice * quantity;
  return {
    id: generateId(),
    category,
    itemType,
    acquiredDate,
    condition: 1,
    purchaseCost,
    currentSellValue: purchaseCost * 0.85,
    isListed: false,
    notes: `Quantity: ${quantity}`,
    quantity,
  };
}

function catalogPrice(slug: string): number {
  const entry = EQUIPMENT_CATALOG.find((e) => e.slug === slug);
  if (!entry) throw new Error(`Unknown equipment catalog slug "${slug}".`);
  return entry.unitPrice;
}

function buildStartingConsumables(
  difficulty: Difficulty,
  acquiredDate: string,
  startingPopulation: number
): StationInventoryItem[] {
  return [
    buildStartingConsumableItem(
      'food-water',
      'consumable-durable',
      catalogPrice('food-water'),
      Math.round(
        FOOD_WATER_STARTING_WEEKS_BY_DIFFICULTY[difficulty] * startingPopulation * FOOD_WATER_UNITS_PER_PERSON_PER_WEEK
      ),
      acquiredDate
    ),
    buildStartingConsumableItem(
      'fuel-canister',
      'equipment',
      catalogPrice('fuel-canister'),
      FUEL_CANISTER_STARTING_COUNT_BY_DIFFICULTY[difficulty],
      acquiredDate
    ),
    buildStartingConsumableItem(
      GENERATOR_FUEL_ITEM_TYPE,
      'equipment',
      GENERATOR_FUEL_UNIT_PRICE,
      GENERATOR_FUEL_STARTING_COUNT_BY_DIFFICULTY[difficulty],
      acquiredDate
    ),
  ];
}

// space-station-mining-operations.md section 6 — starting fleet by difficulty.
const STARTING_FLEET_COUNTS: Record<
  Difficulty,
  { docked: number; outboundLuna: number; outboundBelt: number; inboundLuna: number; inboundBelt: number }
> = {
  easy: { docked: 6, outboundLuna: 3, outboundBelt: 2, inboundLuna: 3, inboundBelt: 2 },
  moderate: { docked: 4, outboundLuna: 2, outboundBelt: 1, inboundLuna: 2, inboundBelt: 1 },
  hard: { docked: 2, outboundLuna: 1, outboundBelt: 0, inboundLuna: 1, inboundBelt: 0 },
};

const ALL_MINERAL_TYPES: MineralType[] = [
  'gold',
  'silver',
  'copper',
  'nickel',
  'zinc',
  'aluminum',
  'iron',
  'rare-earths',
];

// space-station-mining-operations.md section 6's note on the craft-type
// split: "the 'Docked' row... doesn't say how many of the docked craft are
// Luna-type versus Belt-type. A roughly even split is reasonable... but
// Claude Code should confirm this rather than assume if it matters for
// save-compatibility" — no real player saves exist yet to be compatible
// with, so proceeding with the doc's own suggested even split (alternating
// by index) rather than pausing to ask.
function buildStartingMiningFleet(difficulty: Difficulty, gameStartDate: string): Ship[] {
  const counts = STARTING_FLEET_COUNTS[difficulty];
  const ships: Ship[] = [];
  let nextIdInteger = 1;

  const addShip = (
    type: 'luna-mining-craft' | 'belt-mining-craft',
    status: ShipStatus,
    weeksUntilArrival: number | null,
    cargoValue: number | null
  ) => {
    ships.push({
      id: generateId(),
      type,
      status,
      location: status === 'docked' ? 'docking-bay' : 'mining-route',
      weeksUntilArrival,
      assignedCrewLeaderId: null,
      condition: 1,
      cargo: {},
      idInteger: nextIdInteger++,
      callsign: generateShipCallsign(),
      commerceLoopsCompleted: 0,
      lifetimeValueDelivered: 0,
      firstLaunchDate: status === 'docked' ? null : gameStartDate,
      estimatedCargoValue: cargoValue,
      actualCargoValue: cargoValue,
      fuelConsumedTotal: status === 'docked' ? 0 : 2,
      age: 0,
    });
  };

  for (let i = 0; i < counts.docked; i++) {
    addShip(i % 2 === 0 ? 'luna-mining-craft' : 'belt-mining-craft', 'docked', null, null);
  }
  for (let i = 0; i < counts.outboundLuna; i++) addShip('luna-mining-craft', 'outbound-luna', LOOP_DURATIONS.luna.outbound, null);
  for (let i = 0; i < counts.outboundBelt; i++) addShip('belt-mining-craft', 'outbound-belt', LOOP_DURATIONS.belt.outbound, null);

  // space-station-mining-operations.md section 6: "Inbound transports on
  // Easy and Moderate start at random points along their return journey."
  for (let i = 0; i < counts.inboundLuna; i++) {
    const weeksUntilArrival = 1 + Math.floor(Math.random() * LOOP_DURATIONS.luna.inbound);
    addShip('luna-mining-craft', 'inbound-luna', weeksUntilArrival, rollCargoValue('luna', difficulty));
  }
  for (let i = 0; i < counts.inboundBelt; i++) {
    const weeksUntilArrival = 1 + Math.floor(Math.random() * LOOP_DURATIONS.belt.inbound);
    addShip('belt-mining-craft', 'inbound-belt', weeksUntilArrival, rollCargoValue('belt', difficulty));
  }

  return ships;
}

// space-station-phase6a-addendum-suites.md: starting suites are
// pre-owned AND occupied (a player never starts owning an unoccupied
// suite for free) — the first N suite numbers in order, per difficulty.
function buildStartingOrbitalSuites(difficulty: Difficulty, gameStartDate: string): OrbitalSuite[] {
  const count = STARTING_OCCUPIED_SUITE_COUNT[difficulty];
  return ALL_SUITE_NUMBERS.slice(0, count).map((suiteNumber) => ({
    id: generateId(),
    suiteNumber,
    purchasedDate: gameStartDate,
    condition: 1,
    occupied: true,
    weeksRemaining: rollGuestStayWeeks(),
    weeksUntilReRentalRoll: null,
  }));
}

function buildStartingMineralMarket(): MineralMarket[] {
  return ALL_MINERAL_TYPES.map((mineralType) => ({
    mineralType,
    currentPrice: 1,
    priceHistory: [],
  }));
}

export function createNewGame(options: NewGameOptions): SaveGame {
  const { stationName, stationDirectorName, factionAffiliation, difficulty, gameStartDate } = options;

  const rings: Ring[] = (
    Object.entries(MANDATORY_RING_SLOTS) as [keyof typeof MANDATORY_RING_SLOTS, number][]
  ).map(([type, slotIndex]) => buildMandatoryRing(type as RingType, slotIndex, gameStartDate));

  // The 3 mandatory rings are already active at game start, so they're
  // immediately staffed (real headcount), not left at an empty pool
  // waiting on construction the way a player-built ring would be. Computed
  // here (rather than inline below) so buildStartingConsumables can size
  // starting food/water stock against the real starting population —
  // space-station-fix-resource-consumption-farming.md.
  const crewLeaders = [...rings.map(buildRingLeader), ...buildStationWideLeaders()];
  const crewPools = rings.map((r) => seedRingCrewPool(buildEmptyCrewPool(r.id), r.type));
  const startingPopulation = computeStationPopulation(crewLeaders, crewPools, rings, []);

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
      wageMultiplier: 1,
      reputationGlobal: 50,
      hubFlyingLessonsUnlocked: false,
      massBalance: 1,
      totalAngularMomentum: 0,
      orbitalAltitude: STARTING_ALTITUDE_KM,
      orbitalPeriod: 92.5, // minutes, roughly matching 400km LEO
      orbitalDecayRate: 0.001,
      towelReviewStoryFired: false,
      fidgewickToxicDiscoveryFired: false,
      celebrityReviewShuffleQueue: [],
      touristReviewShuffleQueue: [],
      nextUnionNegotiationDate: addWeeks(gameStartDate, UNION_NEGOTIATION_INTERVAL_WEEKS),
      megacorpRefusalWeeksRemaining: 0,
      foodShortageWeeks: 0,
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
    stationEnergy: {
      id: generateId(),
      pvArrayCapacity: STARTING_PV_ARRAY_CAPACITY,
      pvExpansionsPurchased: 0,
      lagrangeCapacity: 0,
      solarFillPercent: STARTING_SOLAR_FILL_BY_DIFFICULTY[difficulty],
      shortfallPenaltyPercent: 0,
    },
    rings,
    crewLeaders,
    crewPools,
    crewSourceEvents: [],
    ships: buildStartingMiningFleet(difficulty, gameStartDate),
    factions: ALL_FACTION_NAMES.map((name) => buildFaction(name, factionAffiliation)),
    budgetLedger: [],
    mineralMarket: buildStartingMineralMarket(),
    supplyContracts: [],
    miningIncidents: [],
    stationInventory: [
      ...buildComicInventoryItems(gameStartDate),
      ...buildStartingConsumables(difficulty, gameStartDate, startingPopulation),
    ],
    events: [],
    milestones: [],
    stationLog: [],
    touristReviews: [],
    morningMeetingTasks: [],
    orbitalSuites: buildStartingOrbitalSuites(difficulty, gameStartDate),
    pendingLogFollowups: [],
    patents: [],
    refugeeGroups: [],
    alienDiscoveries: [],
    gameClock: {
      id: generateId(),
      realMinutesPerGameWeek: 20,
      gameStartDate,
      gameCurrentDate: gameStartDate,
      gameEndDate: addYears(gameStartDate, 100),
    },
  };
}
