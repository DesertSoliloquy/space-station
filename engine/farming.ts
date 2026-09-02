// space-station-fix-resource-consumption-farming.md — food/water was never
// actually deducted week to week (the Stores card's "weeks of food & water"
// was a static quantity/52 with no real weekly draw behind it), and farming
// equipment purchases had no effect on anything. This wires both up: a real
// per-person weekly consumption, farming equipment offsetting it as a
// production rate, and a warn-first/never-instant consequence ramp for
// stores actually running out, mirroring engine/energy.ts's shortfall
// philosophy (see SHORTFALL_PENALTY_* there for the precedent).
import type { CrewLeader, CrewPool, Ring, OrbitalSuite, StationInventoryItem, StationLogEntry } from '../types';
import { generateId } from './id';
import { getInventoryQuantity, drainInventoryQuantity, growInventoryQuantity } from './inventory';
import { getTotalTouristsOnStation } from './tourism';

export const FOOD_WATER_ITEM_TYPE = 'food-water';
export const FARMING_EQUIPMENT_ITEM_TYPE = 'farming-equipment';

// Not specified in the doc — a pacing choice. One unit per person per week
// keeps the "unit" concept intuitive (roughly one person's weekly ration)
// and makes population itself the consumption figure, no hidden multiplier.
export const FOOD_WATER_UNITS_PER_PERSON_PER_WEEK = 1;

// engine/equipmentCatalog.ts's food-water unitPrice ($6,800) — used to
// price farm-grown stock the same way store-bought stock is priced, so
// station worth accounts for it consistently either direction.
export const FOOD_WATER_UNIT_PRICE = 6_800;

// Suites don't track a per-suite guest count (OrbitalSuite.occupied is a
// bool) — a typical high-end suite party size, undocumented pacing choice.
export const GUESTS_PER_OCCUPIED_SUITE = 2;

// engine/equipmentCatalog.ts's farming-equipment unitPrice ($2M) — 20
// units/week per purchase means ~45 units (~$90M) would fully offset a
// freshly-built 3-mandatory-ring station's starting population (~900),
// a real but achievable investment at this game's economy scale, matching
// the doc's "offsets consumption" framing rather than "replaces it outright
// for pocket change."
export const FARMING_PRODUCTION_PER_UNIT_PER_WEEK = 20;

// Mirrors ENERGY_WARNING_WEEKS_OF_RUNWAY / FINANCIAL_WARNING_WEEKS_OF_RUNWAY
// (engine/energy.ts, engine/tick.ts) — warn before the crisis, not at it.
export const FOOD_WATER_WARNING_WEEKS_OF_RUNWAY = 4;

// Consequence ramp while stores sit at zero — a fraction of current
// tourists/crew leave each week the shortage continues, capped so it's
// never an instant mass exodus in one tick even after a long shortage.
// Crew loss is deliberately gentler than tourist loss: tourists are a
// fast-churning population that notices immediately, crew are a much
// costlier, slower-to-replace loss.
const TOURIST_LOSS_FRACTION_PER_SHORTAGE_WEEK = 0.15;
const CREW_LOSS_FRACTION_PER_SHORTAGE_WEEK = 0.05;
const MAX_LOSS_FRACTION_PER_WEEK = 0.5;

export function computeStationPopulation(
  crewLeaders: CrewLeader[],
  crewPools: CrewPool[],
  rings: Ring[],
  orbitalSuites: OrbitalSuite[]
): number {
  const crew = crewLeaders.length + crewPools.reduce((sum, p) => sum + p.count, 0);
  const tourists = getTotalTouristsOnStation(rings);
  const suiteGuests = orbitalSuites.filter((s) => s.occupied).length * GUESTS_PER_OCCUPIED_SUITE;
  return crew + tourists + suiteGuests;
}

export function computeWeeklyFoodWaterConsumption(population: number): number {
  return population * FOOD_WATER_UNITS_PER_PERSON_PER_WEEK;
}

export function computeWeeklyFoodWaterProduction(farmingEquipmentOwned: number): number {
  return farmingEquipmentOwned * FARMING_PRODUCTION_PER_UNIT_PER_WEEK;
}

export interface FoodWaterTickResult {
  stationInventory: StationInventoryItem[];
  foodShortageWeeks: number;
  rings: Ring[];
  crewPools: CrewPool[];
  logEntries: StationLogEntry[];
}

/** Draws real weekly consumption (population-scaled) down from farming
 * production, drains/grows the food-water stockpile by the net, and — only
 * once stores actually hit zero — starts ramping consequences (tourists and
 * crew leaving) that scale with how many consecutive weeks the shortage
 * continues. Recovers (consequence ramp resets, warning clears) the moment
 * stores are non-zero again. */
export function advanceFoodWaterStores(
  crewLeaders: CrewLeader[],
  crewPools: CrewPool[],
  rings: Ring[],
  orbitalSuites: OrbitalSuite[],
  stationInventory: StationInventoryItem[],
  foodShortageWeeksBefore: number,
  nextDate: string
): FoodWaterTickResult {
  const population = computeStationPopulation(crewLeaders, crewPools, rings, orbitalSuites);
  const consumption = computeWeeklyFoodWaterConsumption(population);
  const farmingOwned = getInventoryQuantity(stationInventory, FARMING_EQUIPMENT_ITEM_TYPE);
  const production = computeWeeklyFoodWaterProduction(farmingOwned);
  const net = consumption - production;

  let nextInventory = stationInventory;
  let storesAtZero = false;
  if (net > 0) {
    const onHandBefore = getInventoryQuantity(stationInventory, FOOD_WATER_ITEM_TYPE);
    const drain = drainInventoryQuantity(stationInventory, FOOD_WATER_ITEM_TYPE, net);
    nextInventory = drain.items;
    storesAtZero = onHandBefore - drain.drained <= 0;
  } else if (net < 0) {
    nextInventory = growInventoryQuantity(stationInventory, FOOD_WATER_ITEM_TYPE, -net, FOOD_WATER_UNIT_PRICE, nextDate);
  } else {
    storesAtZero = getInventoryQuantity(stationInventory, FOOD_WATER_ITEM_TYPE) <= 0;
  }

  const logEntries: StationLogEntry[] = [];
  let nextRings = rings;
  let nextCrewPools = crewPools;
  let foodShortageWeeks = 0;

  if (storesAtZero) {
    foodShortageWeeks = foodShortageWeeksBefore + 1;
    const touristLossFraction = Math.min(MAX_LOSS_FRACTION_PER_WEEK, foodShortageWeeks * TOURIST_LOSS_FRACTION_PER_SHORTAGE_WEEK);
    const crewLossFraction = Math.min(MAX_LOSS_FRACTION_PER_WEEK, foodShortageWeeks * CREW_LOSS_FRACTION_PER_SHORTAGE_WEEK);

    let touristsLost = 0;
    nextRings = rings.map((ring) => {
      if (ring.type !== 'tourist-arcade' || ring.status !== 'active') return ring;
      const levels = ring.levels.map((level) => {
        const lost = Math.floor(level.guestCount * touristLossFraction);
        touristsLost += lost;
        return lost > 0 ? { ...level, guestCount: level.guestCount - lost } : level;
      });
      return { ...ring, levels };
    });

    let crewLost = 0;
    nextCrewPools = crewPools.map((pool) => {
      const lost = Math.floor(pool.count * crewLossFraction);
      if (lost <= 0) return pool;
      crewLost += lost;
      return { ...pool, count: pool.count - lost, vacancyCount: pool.vacancyCount + lost };
    });

    logEntries.push({
      id: generateId(),
      date: nextDate,
      category: 'food-warning',
      headline: 'Food and water stores exhausted',
      body:
        touristsLost > 0 || crewLost > 0
          ? `Station Director — food and water reserves ran out this week. ${touristsLost.toLocaleString()} tourist(s) departed and ${crewLost.toLocaleString()} crew member(s) left the station as a result. Restock immediately or expand farming equipment to offset consumption.`
          : `Station Director — food and water reserves ran out this week. Restock immediately or expand farming equipment to offset consumption before it costs us tourists and crew.`,
      relatedEntityId: null,
      imageId: null,
    });
  } else {
    const onHandAfter = getInventoryQuantity(nextInventory, FOOD_WATER_ITEM_TYPE);
    const netForRunway = Math.max(0, consumption - production);
    const weeksOfRunway = netForRunway > 0 ? onHandAfter / netForRunway : Infinity;
    if (weeksOfRunway < FOOD_WATER_WARNING_WEEKS_OF_RUNWAY) {
      logEntries.push({
        id: generateId(),
        date: nextDate,
        category: 'food-warning',
        headline: 'Food and water reserves running low',
        body: `Station Director — at current consumption, food and water reserves are projected to run out in about ${Math.max(1, Math.floor(weeksOfRunway)).toLocaleString()} week(s). Recommend restocking or buying farming equipment soon.`,
        relatedEntityId: null,
        imageId: null,
      });
    }
  }

  return { stationInventory: nextInventory, foodShortageWeeks, rings: nextRings, crewPools: nextCrewPools, logEntries };
}
