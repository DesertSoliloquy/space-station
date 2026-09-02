// Recurring faction events — space-station-content-design.md Part 2, Part
// 4.1, and section 5.5. Feeds the same morning-meeting task queue Phase 5
// built (approve/reject, cost, timeframe); source-specific side effects on
// approve/reject are dispatched by engine/taskSideEffects.ts. Generation
// cadence and dollar ranges not given in the docs are pacing choices (see
// engine/stationNews.ts for the Phase 7a precedent) — noted inline.
import type {
  SaveGame,
  MorningMeetingTask,
  MiningIncident,
  Ship,
  StationLogEntry,
  PendingLogFollowup,
  StationEvent,
  StationInventoryItem,
  BudgetLedgerEntry,
  CrewPool,
  CrewSourceEvent,
  RefugeeGroup,
} from '../types';
import { generateId } from './id';
import { addWeeks } from './gameDate';
import { pickPatentForResearchInterference } from './patents';
import { isMiningShipType } from './mining';
import {
  MEGACORP_HELP_EVENTS,
  MEGACORP_HINDRANCE_EVENTS,
  PIRATE_THEFT_SCENARIOS,
  PIRATE_BLACK_MARKET_SCENARIOS,
  BELTER_FRICTION_SCENARIOS,
} from './factionEventContent';

function pick<T>(pool: T[]): T {
  return pool[Math.floor(Math.random() * pool.length)];
}
function randomInRange([min, max]: [number, number]): number {
  return min + Math.random() * (max - min);
}
function rollChance(probability: number): boolean {
  return Math.random() < probability;
}

// --- Pacing constants (not specified in the docs) ---
const MEGACORP_HELP_CHANCE = 0.05;
const MEGACORP_HINDRANCE_CHANCE = 0.03;
const PIRATE_THEFT_CHANCE = 0.03;
const PIRATE_BLACK_MARKET_CHANCE = 0.03;
const BELTER_FRICTION_CHANCE = 0.03;
const MARTIAN_MINING_INTERFERENCE_CHANCE = 0.04; // Hard difficulty only
const MARTIAN_RESEARCH_INTERFERENCE_CHANCE = 0.03; // Hard difficulty only
// "a few times per game" (5.5), all difficulties.
const SEIZURE_CHANCE_PER_TICK = 0.0015;
// Genuinely rare (Part 4.1's "rare event").
const CATASTROPHIC_FAILURE_CHANCE_PER_TICK = 0.0006;

const MEGACORP_HELP_GRANT_RANGE: [number, number] = [1_000_000, 8_000_000];
const MEGACORP_HINDRANCE_COST_RANGE: [number, number] = [2_000_000, 10_000_000];
const PIRATE_THEFT_SECURITY_COST_RANGE: [number, number] = [500_000, 2_500_000];
// space-station-fix-security-piracy.md — owned security-equipment units
// give the station a chance to repel a theft attempt outright before it
// ever reaches the player, scaling per unit and capped short of 100% so
// security is a strong deterrent, never a guarantee. Not specified in the
// doc — a pacing choice relative to security equipment's $1.1M unit price
// (engine/equipmentCatalog.ts): 6 units (~$6.6M) reaches the cap.
const SECURITY_BLOCK_CHANCE_PER_UNIT = 0.15;
const SECURITY_BLOCK_CHANCE_CAP = 0.85;
const PIRATE_THEFT_LOSS_RANGE: [number, number] = [1_000_000, 6_000_000];
const PIRATE_BLACK_MARKET_COST_RANGE: [number, number] = [800_000, 4_000_000];
const BELTER_FRICTION_COST_RANGE: [number, number] = [1_000_000, 5_000_000];
const BELTER_FRICTION_LOSS_RANGE: [number, number] = [800_000, 3_000_000];
const MARTIAN_DIPLOMATIC_COST_RANGE: [number, number] = [3_000_000, 9_000_000];
// economics.md section 4: mining craft purchase price.
const MINING_CRAFT_VALUE = 120_000_000;
// economics.md section 5: seizure caution period is documented as 20%
// yield reduction, 4-8 weeks — reused for the hindrance interference too
// (undocumented there) for consistency between the two Martian effects.
const YIELD_REDUCTION_PERCENT = 20;

function baseTask(
  nextDate: string,
  overrides: Pick<MorningMeetingTask, 'title' | 'description' | 'cost' | 'source'> &
    Partial<Pick<MorningMeetingTask, 'relatedEntityId' | 'rejectionConsequence' | 'timeframeWeeks'>>
): MorningMeetingTask {
  return {
    id: generateId(),
    timeframeWeeks: 1,
    createdDate: nextDate,
    status: 'pending',
    approvedDate: null,
    resolvedDate: null,
    relatedEntityId: null,
    rejectionConsequence: null,
    ...overrides,
  };
}

// --- Megacorp ---

export function rollMegacorpHelp(nextDate: string): MorningMeetingTask | null {
  if (!rollChance(MEGACORP_HELP_CHANCE)) return null;
  const grant = Math.round(randomInRange(MEGACORP_HELP_GRANT_RANGE));
  return baseTask(nextDate, {
    title: 'Megacorp: unexpected windfall',
    description: `${pick(MEGACORP_HELP_EVENTS)} ($${grant.toLocaleString()})`,
    cost: -grant,
    source: 'megacorp-help',
  });
}

export function rollMegacorpHindrance(nextDate: string): MorningMeetingTask | null {
  if (!rollChance(MEGACORP_HINDRANCE_CHANCE)) return null;
  const cost = Math.round(randomInRange(MEGACORP_HINDRANCE_COST_RANGE));
  return baseTask(nextDate, {
    title: 'Megacorp: unwelcome news',
    description: `${pick(MEGACORP_HINDRANCE_EVENTS)} Resolving it now costs $${cost.toLocaleString()}; declining avoids the cost but leaves it unresolved.`,
    cost,
    source: 'megacorp-hindrance',
  });
}

// --- Pirates/Smugglers ---

export interface PirateTheftOutcome {
  /** The usual approve/reject task — null when there's no attempt this
   * week, or when owned security repelled the attempt before it reached
   * the player. */
  task: MorningMeetingTask | null;
  /** space-station-fix-security-piracy.md — set only when an attempt
   * occurred and was blocked by owned security equipment; an
   * informational morning-meeting brief, not a task. */
  repelledEntry: StationLogEntry | null;
}

export function rollPirateTheft(nextDate: string, securityEquipmentOwned: number): PirateTheftOutcome {
  if (!rollChance(PIRATE_THEFT_CHANCE)) return { task: null, repelledEntry: null };

  const blockChance = Math.min(SECURITY_BLOCK_CHANCE_CAP, securityEquipmentOwned * SECURITY_BLOCK_CHANCE_PER_UNIT);
  if (rollChance(blockChance)) {
    return {
      task: null,
      repelledEntry: {
        id: generateId(),
        date: nextDate,
        category: 'pirates-repelled',
        headline: 'Pirates repelled',
        body: `${pick(PIRATE_THEFT_SCENARIOS)} Station security intercepted the attempt before it reached the docking bay — nothing was lost.`,
        relatedEntityId: null,
        imageId: null,
      },
    };
  }

  const securityCost = Math.round(randomInRange(PIRATE_THEFT_SECURITY_COST_RANGE));
  const loss = Math.round(randomInRange(PIRATE_THEFT_LOSS_RANGE));
  return {
    task: baseTask(nextDate, {
      title: 'Pirates/Smugglers: theft risk',
      description: `${pick(PIRATE_THEFT_SCENARIOS)} Deploying security now costs $${securityCost.toLocaleString()} and should prevent it; declining risks a loss of roughly $${loss.toLocaleString()}.`,
      cost: securityCost,
      source: 'pirate-theft',
      rejectionConsequence: { treasuryDelta: -loss, description: 'Pirates made off with station supplies.' },
    }),
    repelledEntry: null,
  };
}

export function rollPirateBlackMarket(nextDate: string): MorningMeetingTask | null {
  if (!rollChance(PIRATE_BLACK_MARKET_CHANCE)) return null;
  const cost = Math.round(randomInRange(PIRATE_BLACK_MARKET_COST_RANGE));
  return baseTask(nextDate, {
    title: 'Pirates/Smugglers: black-market offer',
    description: `${pick(PIRATE_BLACK_MARKET_SCENARIOS)} Price: $${cost.toLocaleString()}, well under market — but the goods are of uncertain quality.`,
    cost,
    source: 'pirate-black-market',
  });
}

/** Approve-side effect for pirate-black-market: the discounted goods
 * actually land in inventory, at reduced condition reflecting their
 * uncertain quality. */
export function grantBlackMarketGoods(save: SaveGame, task: MorningMeetingTask): SaveGame {
  const condition = 0.4 + Math.random() * 0.3; // 0.4-0.7, "inferior goods"
  const item: StationInventoryItem = {
    id: generateId(),
    category: 'equipment',
    itemType: 'black-market-goods',
    acquiredDate: save.station.currentDate,
    condition,
    purchaseCost: task.cost,
    currentSellValue: task.cost * condition * 0.5,
    isListed: false,
    notes: 'Acquired through black-market channels; quality not guaranteed.',
    quantity: 1,
  };
  return { ...save, stationInventory: [...save.stationInventory, item] };
}

// --- Belter/Asteroid Collective ---

export function rollBelterFriction(nextDate: string): MorningMeetingTask | null {
  if (!rollChance(BELTER_FRICTION_CHANCE)) return null;
  const cost = Math.round(randomInRange(BELTER_FRICTION_COST_RANGE));
  const loss = Math.round(randomInRange(BELTER_FRICTION_LOSS_RANGE));
  return baseTask(nextDate, {
    title: 'Belter/Asteroid Collective: labor friction',
    description: `${pick(BELTER_FRICTION_SCENARIOS)} Paying $${cost.toLocaleString()} now resolves it; declining risks roughly $${loss.toLocaleString()} in shipping delays.`,
    cost,
    source: 'belter-friction',
    rejectionConsequence: { treasuryDelta: -loss, description: 'Belter labor friction delayed station shipments.' },
  });
}

// --- Martian Colonial Authority ---

export interface MiningInterferenceResult {
  incident: MiningIncident;
  task: MorningMeetingTask;
}

/** Hard difficulty only — caller gates on save.station.difficulty. The
 * interference is already "ongoing friction" the moment it appears (the
 * incident starts immediately); the task offers to pay it off early. */
export function rollMartianMiningInterference(save: SaveGame, nextDate: string): MiningInterferenceResult | null {
  if (!rollChance(MARTIAN_MINING_INTERFERENCE_CHANCE)) return null;
  const martianFaction = save.factions.find((f) => f.name === 'martian-colonial-authority');
  if (!martianFaction) return null;

  const cautionPeriodWeeks = 6 + Math.floor(Math.random() * 9); // 6-14 weeks
  const incident: MiningIncident = {
    id: generateId(),
    triggerDate: nextDate,
    sourceFactionId: martianFaction.id,
    craftLost: 0,
    craftValueLost: 0,
    cautionPeriodWeeks,
    yieldReductionPercent: YIELD_REDUCTION_PERCENT,
    resolvedDate: null,
  };
  const diplomaticCost = Math.round(randomInRange(MARTIAN_DIPLOMATIC_COST_RANGE));
  const task = baseTask(nextDate, {
    title: 'Martian Colonial Authority: belt claim dispute',
    description: `The Martian Colonial Authority disputes a belt claim, reducing asteroid-belt mining yield by ${YIELD_REDUCTION_PERCENT}% for up to ${cautionPeriodWeeks} weeks. Paying $${diplomaticCost.toLocaleString()} now resolves the dispute immediately; declining lets it run its course.`,
    cost: diplomaticCost,
    source: 'martian-mining-interference',
    relatedEntityId: incident.id,
  });
  return { incident, task };
}

/** Approve-side effect: resolves the linked interference incident early. */
export function resolveMiningInterferenceEarly(save: SaveGame, incidentId: string): SaveGame {
  const alreadyResolved = save.miningIncidents.find((inc) => inc.id === incidentId)?.resolvedDate !== null;
  if (alreadyResolved) return save;
  const logEntry: StationLogEntry = {
    id: generateId(),
    date: save.station.currentDate,
    category: 'faction-event',
    headline: 'Belt claim dispute resolved',
    body: 'A diplomatic payment has resolved the Martian belt claim dispute early — asteroid-belt mining has resumed at full capacity.',
    relatedEntityId: incidentId,
    imageId: null,
  };
  return {
    ...save,
    miningIncidents: save.miningIncidents.map((inc) =>
      inc.id === incidentId ? { ...inc, resolvedDate: save.station.currentDate } : inc
    ),
    stationLog: [...save.stationLog, logEntry],
  };
}

export interface ResearchInterferenceResult {
  task: MorningMeetingTask;
  patentId: string;
}

/** Hard difficulty only. Returns null if there's no pending or
 * not-yet-paying patent to target — a legitimate "nothing to interfere
 * with" outcome, not an error. */
export function rollMartianResearchInterference(
  save: SaveGame,
  nextDate: string,
  delayWeeks: number
): ResearchInterferenceResult | null {
  if (!rollChance(MARTIAN_RESEARCH_INTERFERENCE_CHANCE)) return null;
  const target = pickPatentForResearchInterference(save.patents, nextDate);
  if (!target) return null;

  const cost = Math.round(randomInRange(MARTIAN_DIPLOMATIC_COST_RANGE));
  const task = baseTask(nextDate, {
    title: 'Martian Colonial Authority: research interference',
    description: `Competing Martian claims delay a pending Science & Education patent by ${delayWeeks} weeks. Paying $${cost.toLocaleString()} now cancels the delay; declining lets it stand.`,
    cost,
    source: 'martian-research-interference',
    relatedEntityId: target.id,
  });
  return { task, patentId: target.id };
}

// --- Mining craft seizure (all difficulties, section 5.5) ---

export interface SeizureResult {
  ships: Ship[];
  incident: MiningIncident;
  logEntry: StationLogEntry;
  followup: PendingLogFollowup;
}

/** No player decision at all, per the doc — this fires and resolves on
 * its own. Only seizes docked ("unmanned," in port) mining craft, to
 * avoid disrupting a ship mid-loop. Reuses Phase 7a's paired-entry
 * mechanism for the seizure-then-resumed-capacity news pair. */
export function rollMiningCraftSeizure(save: SaveGame, nextDate: string): SeizureResult | null {
  if (!rollChance(SEIZURE_CHANCE_PER_TICK)) return null;
  const martianFaction = save.factions.find((f) => f.name === 'martian-colonial-authority');
  if (!martianFaction) return null;
  const dockedMiningShips = save.ships.filter((s) => isMiningShipType(s.type) && s.status === 'docked');
  if (dockedMiningShips.length === 0) return null;

  const craftLost = Math.min(dockedMiningShips.length, Math.random() < 0.7 ? 1 : 2);
  const seizedIds = new Set(dockedMiningShips.slice(0, craftLost).map((s) => s.id));
  const ships = save.ships.map((s) => (seizedIds.has(s.id) ? { ...s, status: 'lost' as const } : s));
  const craftValueLost = craftLost * MINING_CRAFT_VALUE;
  const cautionPeriodWeeks = 4 + Math.floor(Math.random() * 5); // economics.md section 5: 4-8 weeks

  const incident: MiningIncident = {
    id: generateId(),
    triggerDate: nextDate,
    sourceFactionId: martianFaction.id,
    craftLost,
    craftValueLost,
    cautionPeriodWeeks,
    yieldReductionPercent: YIELD_REDUCTION_PERCENT,
    resolvedDate: null,
  };
  const logEntry: StationLogEntry = {
    id: generateId(),
    date: nextDate,
    category: 'faction-event',
    headline: 'Martian Colonial Authority seizes mining craft',
    body: `The Martian Colonial Authority has seized ${craftLost} unmanned mining transport${craftLost > 1 ? 's' : ''} over a disputed belt claim. Expect a mining slowdown of roughly ${YIELD_REDUCTION_PERCENT}% while the station operates more cautiously for the next ${cautionPeriodWeeks} weeks.`,
    relatedEntityId: incident.id,
    imageId: null,
  };
  const followup: PendingLogFollowup = {
    id: generateId(),
    publishDate: addWeeks(nextDate, cautionPeriodWeeks),
    category: 'faction-event',
    headline: 'Asteroid-belt mining resumes at full capacity',
    body: "The caution period following the Martian Colonial Authority's mining craft seizure has ended — asteroid-belt mining has resumed at full capacity.",
    relatedEntityId: incident.id,
  };
  return { ships, incident, logEntry, followup };
}

// --- Shared mining-incident bookkeeping ---

/** Sum of yieldReductionPercent across every currently-unresolved
 * incident — applied as a belt-yield multiplier in engine/mining.ts. */
export function computeActiveBeltYieldReductionPercent(incidents: MiningIncident[]): number {
  return incidents.reduce((total, inc) => (inc.resolvedDate === null ? total + inc.yieldReductionPercent : total), 0);
}

export interface MiningIncidentTickResult {
  incidents: MiningIncident[];
  logEntries: StationLogEntry[];
}

/** Auto-resolves incidents whose natural caution period has elapsed and
 * weren't already resolved early. Seizure incidents' "resumed" news
 * comes from their pre-scheduled PendingLogFollowup, so only hindrance
 * incidents (craftLost === 0) need a resumed-capacity entry emitted here. */
export function advanceMiningIncidents(incidents: MiningIncident[], nextDate: string): MiningIncidentTickResult {
  const logEntries: StationLogEntry[] = [];
  const nextIncidents = incidents.map((inc) => {
    if (inc.resolvedDate !== null) return inc;
    const naturalEndDate = addWeeks(inc.triggerDate, inc.cautionPeriodWeeks);
    if (nextDate < naturalEndDate) return inc;
    if (inc.craftLost === 0) {
      logEntries.push({
        id: generateId(),
        date: nextDate,
        category: 'faction-event',
        headline: 'Asteroid-belt mining resumes at full capacity',
        body: "The Martian Colonial Authority's belt claim dispute has run its course — asteroid-belt mining has resumed at full capacity.",
        relatedEntityId: inc.id,
        imageId: null,
      });
    }
    return { ...inc, resolvedDate: nextDate };
  });
  return { incidents: nextIncidents, logEntries };
}

// --- Neighbor-station catastrophic failure (Part 4.1) ---

const REFUGEE_HEADCOUNT_RANGE: [number, number] = [15, 60];
const FUNDING_COST_PER_REFUGEE = 400_000;
const REIMBURSEMENT_WEEKS = 30;
const REPUTATION_BOOST_IF_FUNDED = 8;
const REPUTATION_PENALTY_IF_DECLINED = 12;
const REFUGEE_CREW_JOIN_RATE = 0.1; // ~10% of remaining refugees join crew per week

export function rollNeighborStationFailure(nextDate: string): StationEvent | null {
  if (!rollChance(CATASTROPHIC_FAILURE_CHANCE_PER_TICK)) return null;
  const headcount = Math.round(randomInRange(REFUGEE_HEADCOUNT_RANGE));
  const fundingCost = headcount * FUNDING_COST_PER_REFUGEE;
  return {
    id: generateId(),
    triggerDate: nextDate,
    category: 'distress-call',
    sourceFactionId: null,
    description: `A neighboring station has suffered a catastrophic failure. Roughly ${headcount} people need emergency evacuation and temporary housing. Funding the rescue costs $${fundingCost.toLocaleString()} but earns real goodwill and gradual reimbursement over time; declining avoids the cost but damages the station's reputation.`,
    choices: [
      {
        id: 'fund',
        label: `Fund the evacuation ($${fundingCost.toLocaleString()})`,
        cost: fundingCost,
        consequence: {
          treasuryDelta: -fundingCost,
          moraleDelta: 3,
          factionStandingDelta: null,
          description: 'The station funded the evacuation. Refugees are en route and reputation has risen.',
        },
      },
      {
        id: 'decline',
        label: 'Decline',
        cost: null,
        consequence: {
          treasuryDelta: null,
          moraleDelta: -5,
          factionStandingDelta: null,
          description: 'The station declined to help. Reputation has suffered and some crew are unsettled.',
        },
      },
    ],
    resolved: false,
    resolutionChoiceId: null,
    resultSummary: null,
  };
}

export interface EventResolutionResult {
  save: SaveGame;
  error: string | null;
}

export function resolveNeighborStationFailure(save: SaveGame, eventId: string, choiceId: string): EventResolutionResult {
  const event = save.events.find((e) => e.id === eventId);
  if (!event || event.resolved) return { save, error: 'That event is no longer pending.' };
  const choice = event.choices.find((c) => c.id === choiceId);
  if (!choice) return { save, error: 'Invalid choice.' };
  if (choice.cost !== null && save.station.treasury < choice.cost) {
    return { save, error: `Cannot afford this (costs $${choice.cost.toLocaleString()}).` };
  }

  const resolvedEvent: StationEvent = {
    ...event,
    resolved: true,
    resolutionChoiceId: choiceId,
    resultSummary: choice.consequence.description,
  };

  const treasuryDelta = choice.consequence.treasuryDelta ?? 0;
  const reputationDelta = choiceId === 'fund' ? REPUTATION_BOOST_IF_FUNDED : -REPUTATION_PENALTY_IF_DECLINED;

  let refugeeGroups = save.refugeeGroups;
  const ledgerEntries: BudgetLedgerEntry[] = [];
  if (choiceId === 'fund' && choice.cost !== null) {
    ledgerEntries.push({
      id: generateId(),
      date: save.station.currentDate,
      category: 'refugee-funding',
      amount: choice.cost,
      direction: 'expense',
      ringId: null,
    });
    const headcount = Math.round(choice.cost / FUNDING_COST_PER_REFUGEE);
    const group: RefugeeGroup = {
      id: generateId(),
      arrivedDate: save.station.currentDate,
      headcount,
      totalFundingCost: choice.cost,
      reimbursedSoFar: 0,
      weeklyReimbursement: choice.cost / REIMBURSEMENT_WEEKS,
      reimbursementWeeksRemaining: REIMBURSEMENT_WEEKS,
      crewJoinedSoFar: 0,
    };
    refugeeGroups = [...refugeeGroups, group];
  }

  return {
    error: null,
    save: {
      ...save,
      events: save.events.map((e) => (e.id === eventId ? resolvedEvent : e)),
      station: {
        ...save.station,
        treasury: save.station.treasury + treasuryDelta,
        reputationGlobal: save.station.reputationGlobal + reputationDelta,
      },
      budgetLedger: [...save.budgetLedger, ...ledgerEntries],
      refugeeGroups,
    },
  };
}

export interface RefugeeTickResult {
  refugeeGroups: RefugeeGroup[];
  crewPools: CrewPool[];
  crewSourceEvents: CrewSourceEvent[];
  reimbursementIncome: number;
}

/** Weekly reimbursement accrual and gradual crew integration for funded
 * refugee groups. Refugees join `targetRingId`'s crew pool — the caller
 * picks a real ring (habitation-medical is the natural fit). */
export function advanceRefugeeGroups(
  refugeeGroups: RefugeeGroup[],
  crewPools: CrewPool[],
  targetRingId: string | null,
  nextDate: string
): RefugeeTickResult {
  let reimbursementIncome = 0;
  const crewSourceEvents: CrewSourceEvent[] = [];
  let nextCrewPools = crewPools;

  const nextGroups = refugeeGroups.map((group): RefugeeGroup => {
    let updated = { ...group };
    if (updated.reimbursementWeeksRemaining > 0) {
      reimbursementIncome += updated.weeklyReimbursement;
      updated = {
        ...updated,
        reimbursedSoFar: updated.reimbursedSoFar + updated.weeklyReimbursement,
        reimbursementWeeksRemaining: updated.reimbursementWeeksRemaining - 1,
      };
    }

    const remaining = updated.headcount - updated.crewJoinedSoFar;
    if (remaining > 0 && targetRingId) {
      const joining = Math.min(remaining, Math.max(1, Math.round(remaining * REFUGEE_CREW_JOIN_RATE)));
      updated = { ...updated, crewJoinedSoFar: updated.crewJoinedSoFar + joining };
      nextCrewPools = nextCrewPools.map((p) => (p.ringId === targetRingId ? { ...p, count: p.count + joining } : p));
      crewSourceEvents.push({
        id: generateId(),
        type: 'immigration-hire',
        date: nextDate,
        count: joining,
        ringId: targetRingId,
        note: 'Refugees from a neighboring station joined the crew pool.',
      });
    }

    return updated;
  });

  return { refugeeGroups: nextGroups, crewPools: nextCrewPools, crewSourceEvents, reimbursementIncome };
}
