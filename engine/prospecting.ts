// Grubstaking — prospector-discoveries.md sections 1-5 (grubstake tiers,
// odds, and the common/uncommon/rare/legendary discovery tables) plus
// section 7 (the alien species discovery roster, replacing section 6's
// retired alien-pets concept — nothing here ever reads from section 6).
// Pure, DB-free, same style as the rest of engine/. Resolves immediately
// on purchase rather than through the weekly tick, same shape as
// engine/purchasing.ts's buyEquipment/buySuite.
import type {
  SaveGame,
  StationLogEntry,
  BudgetLedgerEntry,
  StationInventoryItem,
  Patent,
  MorningMeetingTask,
} from '../types';
import { generateId } from './id';
import { EQUIPMENT_CATALOG } from './equipmentCatalog';
import { pickUndiscoveredSpecies, makeAlienDiscovery, getAlienSpecies, alienImageId } from './alienSpecies';

export type GrubstakeTier = 'basic' | 'standard' | 'premium';
export type GrubstakeOutcomeTier = 'nothing' | 'common' | 'uncommon' | 'rare' | 'legendary';

export interface GrubstakeTierOdds {
  nothing: number;
  common: number;
  uncommon: number;
  rare: number;
  legendary: number;
}

export interface GrubstakeTierInfo {
  tier: GrubstakeTier;
  label: string;
  cost: number;
  odds: GrubstakeTierOdds;
}

// prospector-discoveries.md section 1 — the exact odds table. Costs are
// "priced to taste... tune freely" per the doc's own note (no numbers
// given), picked relative to the existing equipment price scale
// ($7K-$38M — engine/equipmentCatalog.ts) so a grubstake is a repeatable
// gamble, not a rare splurge.
export const GRUBSTAKE_TIERS: Record<GrubstakeTier, GrubstakeTierInfo> = {
  basic: {
    tier: 'basic',
    label: 'Basic Grubstake',
    cost: 500_000,
    odds: { nothing: 0.55, common: 0.35, uncommon: 0.08, rare: 0.018, legendary: 0.002 },
  },
  standard: {
    tier: 'standard',
    label: 'Standard Grubstake',
    cost: 2_000_000,
    odds: { nothing: 0.4, common: 0.38, uncommon: 0.16, rare: 0.05, legendary: 0.01 },
  },
  premium: {
    tier: 'premium',
    label: 'Premium Grubstake',
    cost: 8_000_000,
    odds: { nothing: 0.25, common: 0.35, uncommon: 0.25, rare: 0.12, legendary: 0.03 },
  },
};

function randomInRange([min, max]: [number, number]): number {
  return Math.round(min + Math.random() * (max - min));
}

function clampReputation(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function rollOutcomeTier(odds: GrubstakeTierOdds): GrubstakeOutcomeTier {
  const roll = Math.random();
  let cumulative = 0;
  cumulative += odds.nothing;
  if (roll < cumulative) return 'nothing';
  cumulative += odds.common;
  if (roll < cumulative) return 'common';
  cumulative += odds.uncommon;
  if (roll < cumulative) return 'uncommon';
  cumulative += odds.rare;
  if (roll < cumulative) return 'rare';
  return 'legendary';
}

function pick<T>(pool: T[]): T {
  return pool[Math.floor(Math.random() * pool.length)];
}

function makeLogEntry(
  date: string,
  headline: string,
  body: string,
  imageId: StationLogEntry['imageId'] = null,
  category: StationLogEntry['category'] = 'prospecting'
): StationLogEntry {
  return { id: generateId(), date, category, headline, body, relatedEntityId: null, imageId };
}

/** A small immediately-approved Patent, for the discovery outcomes framed as
 * "science/patent windfall" — reuses engine/patents.ts's exact record shape
 * so it flows through the existing weekly royalty machinery with no special
 * casing, just at a smaller/larger scale than the recurring patent roll. */
function makeInstantPatent(nextDate: string, weeklyRoyaltyRange: [number, number]): Patent {
  return {
    id: generateId(),
    discoveredDate: nextDate,
    status: 'approved',
    researchCost: 0,
    weeklyRoyalty: randomInRange(weeklyRoyaltyRange),
    approvedDate: nextDate,
    royaltyStartDate: nextDate,
    interferenceDelayWeeks: 0,
  };
}

function makeChoiceTask(
  nextDate: string,
  source: MorningMeetingTask['source'],
  title: string,
  description: string,
  rejectionConsequence: MorningMeetingTask['rejectionConsequence']
): MorningMeetingTask {
  return {
    id: generateId(),
    title,
    description,
    cost: 0,
    timeframeWeeks: 1,
    createdDate: nextDate,
    status: 'pending',
    approvedDate: null,
    resolvedDate: null,
    source,
    relatedEntityId: null,
    rejectionConsequence,
  };
}

export interface GrubstakeResult {
  save: SaveGame;
  error: string | null;
  outcomeTier: GrubstakeOutcomeTier | null;
  headline: string | null;
}

export function grubstakeProspector(save: SaveGame, tier: GrubstakeTier): GrubstakeResult {
  const info = GRUBSTAKE_TIERS[tier];
  if (save.station.treasury < info.cost) {
    return {
      save,
      error: `Cannot afford a ${info.label} (costs $${info.cost.toLocaleString()}).`,
      outcomeTier: null,
      headline: null,
    };
  }

  const nextDate = save.station.currentDate;
  const outcomeTier = rollOutcomeTier(info.odds);

  const ledgerEntry: BudgetLedgerEntry = {
    id: generateId(),
    date: nextDate,
    category: 'grubstake',
    amount: info.cost,
    direction: 'expense',
    ringId: null,
  };

  let working: SaveGame = {
    ...save,
    station: { ...save.station, treasury: save.station.treasury - info.cost },
    budgetLedger: [...save.budgetLedger, ledgerEntry],
  };

  const resolved = resolveOutcome(working, outcomeTier, nextDate);
  working = resolved.save;

  return { save: working, error: null, outcomeTier, headline: resolved.headline };
}

function addTreasury(save: SaveGame, amount: number, category: string): SaveGame {
  const ledgerEntry: BudgetLedgerEntry = {
    id: generateId(),
    date: save.station.currentDate,
    category,
    amount,
    direction: 'income',
    ringId: null,
  };
  return {
    ...save,
    station: { ...save.station, treasury: save.station.treasury + amount },
    budgetLedger: [...save.budgetLedger, ledgerEntry],
  };
}

function addLog(save: SaveGame, entry: StationLogEntry): SaveGame {
  return { ...save, stationLog: [...save.stationLog, entry] };
}

function resolveOutcome(save: SaveGame, outcomeTier: GrubstakeOutcomeTier, nextDate: string): { save: SaveGame; headline: string } {
  switch (outcomeTier) {
    case 'nothing':
      return resolveNothing(save, nextDate);
    case 'common':
      return resolveCommon(save, nextDate);
    case 'uncommon':
      return resolveUncommon(save, nextDate);
    case 'rare':
      return resolveRare(save, nextDate);
    case 'legendary':
      return resolveLegendary(save, nextDate);
  }
}

function resolveNothing(save: SaveGame, nextDate: string): { save: SaveGame; headline: string } {
  const headline = 'Nothing But Stars';
  const entry = makeLogEntry(nextDate, headline, 'The prospector came home empty-handed — nothing but stars out there this trip.');
  return { save: addLog(save, entry), headline };
}

function resolveCommon(save: SaveGame, nextDate: string): { save: SaveGame; headline: string } {
  const outcome = pick(['just-ice', 'vein-of-hope', 'space-junk-jackpot', 'ping-from-the-past'] as const);
  switch (outcome) {
    case 'just-ice': {
      const amount = randomInRange([150_000, 400_000]);
      const headline = 'Just Ice';
      const entry = makeLogEntry(nextDate, headline, `An ordinary ice deposit — a modest one-time bonus to water/ice yield, worth $${amount.toLocaleString()}.`);
      return { save: addLog(addTreasury(save, amount, 'prospecting-find'), entry), headline };
    }
    case 'vein-of-hope': {
      const amount = randomInRange([200_000, 500_000]);
      const headline = 'Vein of Hope';
      const entry = makeLogEntry(nextDate, headline, `A small iron or copper vein — a one-time bonus ore delivery worth $${amount.toLocaleString()}.`);
      return { save: addLog(addTreasury(save, amount, 'prospecting-find'), entry), headline };
    }
    case 'space-junk-jackpot': {
      const amount = randomInRange([50_000, 150_000]);
      const headline = 'Space Junk Jackpot';
      const entry = makeLogEntry(nextDate, headline, `Salvageable debris, tagged "unidentified manufacturer" — sold for a flat $${amount.toLocaleString()}.`);
      return { save: addLog(addTreasury(save, amount, 'prospecting-find'), entry), headline };
    }
    case 'ping-from-the-past': {
      const headline = 'Ping from the Past';
      const entry = makeLogEntry(nextDate, headline, 'An old, dead survey beacon — no material value, but a minor reputation mention in the newspaper.');
      return {
        save: addLog(
          { ...save, station: { ...save.station, reputationGlobal: clampReputation(save.station.reputationGlobal + 1) } },
          entry
        ),
        headline,
      };
    }
  }
}

function resolveUncommon(save: SaveGame, nextDate: string): { save: SaveGame; headline: string } {
  const outcome = pick(['mother-lode-minor', 'grandpas-rig', 'silent-watcher', 'comet-compost', 'finders-keepers'] as const);
  switch (outcome) {
    case 'mother-lode-minor': {
      const amount = randomInRange([800_000, 2_000_000]);
      const headline = 'Mother Lode Minor';
      const entry = makeLogEntry(nextDate, headline, `A rich mineral pocket — well above average ore yield for the trip, worth $${amount.toLocaleString()}.`);
      return { save: addLog(addTreasury(save, amount, 'prospecting-find'), entry), headline };
    }
    case 'grandpas-rig': {
      // Excludes the alien energy pod slug — that's reserved for the
      // Foundling's legendary-tier moment, not an "abandoned rig" find.
      const catalogEntry = pick(EQUIPMENT_CATALOG.filter((e) => e.slug !== 'alien-energy-pod'));
      const item: StationInventoryItem = {
        id: generateId(),
        category: catalogEntry.inventoryCategory,
        itemType: catalogEntry.slug,
        acquiredDate: nextDate,
        condition: 0.6,
        purchaseCost: 0,
        currentSellValue: catalogEntry.unitPrice * 0.5,
        isListed: false,
        notes: "Grandpa's Rig — abandoned pre-Belter equipment, salvaged secondhand.",
        quantity: 1,
      };
      const headline = "Grandpa's Rig";
      const entry = makeLogEntry(nextDate, headline, `An abandoned pre-Belter mining rig, mostly scrap — but the ${catalogEntry.label} inside still works. Added to inventory.`);
      return { save: addLog({ ...save, stationInventory: [...save.stationInventory, item] }, entry), headline };
    }
    case 'silent-watcher': {
      const patent = makeInstantPatent(nextDate, [50_000, 150_000]);
      const headline = 'Silent Watcher';
      const entry = makeLogEntry(nextDate, headline, `A derelict, decades-old unmanned Earth probe — a minor science bump, now paying roughly $${patent.weeklyRoyalty.toLocaleString()}/week.`);
      return { save: addLog({ ...save, patents: [...save.patents, patent] }, entry), headline };
    }
    case 'comet-compost': {
      const amount = randomInRange([300_000, 700_000]);
      const headline = 'Comet Compost';
      const entry = makeLogEntry(nextDate, headline, `A comet fragment unusually rich in organics — a modest agriculture/life-support bonus worth $${amount.toLocaleString()}.`);
      return { save: addLog(addTreasury(save, amount, 'prospecting-find'), entry), headline };
    }
    case 'finders-keepers': {
      const headline = 'Finders Keepers?';
      const task = makeChoiceTask(
        nextDate,
        'prospecting-finders-keepers',
        headline,
        "Another station's lost mining drone turned up in the haul. Return it for goodwill (approve), or strip it for parts and keep the value (reject) — never both.",
        { treasuryDelta: randomInRange([250_000, 600_000]), description: 'Stripped the drone for parts.' }
      );
      const entry = makeLogEntry(nextDate, headline, "Another station's lost mining drone turned up in the haul. The Station Director will decide what to do with it.");
      return { save: addLog({ ...save, morningMeetingTasks: [...save.morningMeetingTasks, task] }, entry), headline };
    }
  }
}

function resolveRare(save: SaveGame, nextDate: string): { save: SaveGame; headline: string } {
  const outcome = pick(['rivals-ruin', 'sputniks-cousin', 'vein-of-kings', 'the-long-silence', 'bottled-voices'] as const);
  switch (outcome) {
    case 'rivals-ruin': {
      const amount = randomInRange([3_000_000, 6_000_000]);
      const headline = "Rival's Ruin";
      const entry = makeLogEntry(nextDate, headline, `A wrecked rival-station mining craft, cargo mostly intact — a decent payday of $${amount.toLocaleString()}, though the rival isn't thrilled.`);
      const withCash = addTreasury(save, amount, 'prospecting-find');
      return {
        save: addLog({ ...withCash, station: { ...withCash.station, reputationGlobal: clampReputation(withCash.station.reputationGlobal - 2) } }, entry),
        headline,
      };
    }
    case 'sputniks-cousin': {
      const patent = makeInstantPatent(nextDate, [200_000, 400_000]);
      const headline = "Sputnik's Cousin";
      const entry = makeLogEntry(nextDate, headline, `An intact pre-collapse Earth satellite, tumbling quietly for a century — a notable science windfall, now paying roughly $${patent.weeklyRoyalty.toLocaleString()}/week.`);
      return { save: addLog({ ...save, patents: [...save.patents, patent] }, entry), headline };
    }
    case 'vein-of-kings': {
      const amount = randomInRange([2_000_000, 5_000_000]);
      const headline = 'Vein of Kings';
      const entry = makeLogEntry(nextDate, headline, `A pocket of unusually pure, rare minerals, worth $${amount.toLocaleString()} — selling it sends a brief ripple through the local market.`);
      return { save: addLog(addTreasury(save, amount, 'prospecting-find'), entry), headline };
    }
    case 'the-long-silence': {
      const headline = 'The Long Silence';
      const entry = makeLogEntry(nextDate, headline, 'Human remains and personal effects from a decades-lost expedition. No material reward — the crew holds a quiet memorial before recording the find and moving on.');
      return { save: addLog(save, entry), headline };
    }
    case 'bottled-voices': {
      const headline = 'Bottled Voices';
      const task = makeChoiceTask(
        nextDate,
        'prospecting-bottled-voices',
        headline,
        'A data core from another failed vessel carries survivor logs. Publish the story respectfully for the reputation (approve), or sell it for profit (reject) — never both.',
        { treasuryDelta: randomInRange([1_500_000, 3_000_000]), description: 'Sold the survivor logs for profit.' }
      );
      const entry = makeLogEntry(nextDate, headline, 'A data core from another failed vessel carries survivor logs. The Station Director will decide how to handle it.');
      return { save: addLog({ ...save, morningMeetingTasks: [...save.morningMeetingTasks, task] }, entry), headline };
    }
  }
}

function resolveLegendary(save: SaveGame, nextDate: string): { save: SaveGame; headline: string } {
  const outcome = pick(['the-foundling', 'riddle-in-the-rock', 'genesis-stone', 'ghost-in-the-machine', 'alien-discovery'] as const);
  if (outcome === 'alien-discovery') {
    const species = pickUndiscoveredSpecies(save.alienDiscoveries);
    // All 10 already found — fall back to a different legendary outcome
    // rather than a dead roll.
    if (!species) return resolveLegendaryNonAlien(save, nextDate);
    const discovery = makeAlienDiscovery(species.id, nextDate);
    const headline = `New species: ${species.commonName}`;
    const entry = makeLogEntry(
      nextDate,
      headline,
      `${species.binomialName} ("${species.commonName}") — ${species.journalBlurb} Fossil evidence suggests the clade moved to land roughly ${species.landedMillionYearsAgo} million years ago. Now living on-station, alive and undissected, generating research income of roughly $${discovery.weeklyResearchIncome.toLocaleString()}/week.`,
      alienImageId(species.id),
      'alien-discovery'
    );
    return { save: addLog({ ...save, alienDiscoveries: [...save.alienDiscoveries, discovery] }, entry), headline };
  }
  return resolveLegendaryOutcome(save, nextDate, outcome);
}

function resolveLegendaryNonAlien(save: SaveGame, nextDate: string): { save: SaveGame; headline: string } {
  const outcome = pick(['the-foundling', 'riddle-in-the-rock', 'genesis-stone', 'ghost-in-the-machine'] as const);
  return resolveLegendaryOutcome(save, nextDate, outcome);
}

function resolveLegendaryOutcome(
  save: SaveGame,
  nextDate: string,
  outcome: 'the-foundling' | 'riddle-in-the-rock' | 'genesis-stone' | 'ghost-in-the-machine'
): { save: SaveGame; headline: string } {
  switch (outcome) {
    case 'the-foundling': {
      const headline = 'The Foundling';
      const foundlingOffer = 60_000_000; // "an absurd price" — well above a normal pod's $22M catalog price.
      const task = makeChoiceTask(
        nextDate,
        'prospecting-foundling',
        headline,
        `The prospector returns with an intact alien energy pod — organic-looking, bent and twisted, a blinding gold starburst at its core. It reads at 4x the output of a standard pod. A trillionaire collector offers $${foundlingOffer.toLocaleString()} for it, no questions asked. Keep the power (approve), or take the money (reject) — never both.`,
        { treasuryDelta: foundlingOffer, description: 'Sold the Foundling to the trillionaire collector.' }
      );
      const entry = makeLogEntry(nextDate, headline, 'The prospector returns with something extraordinary: an intact alien energy pod, far beyond anything in the catalog. The Station Director will decide its fate.');
      return { save: addLog({ ...save, morningMeetingTasks: [...save.morningMeetingTasks, task] }, entry), headline };
    }
    case 'riddle-in-the-rock': {
      // Simplified from the doc's "research storyline spanning several
      // morning meetings" to a single resolution with an ongoing research
      // payout — the storyline arc itself is out of scope for this pass.
      const patent = makeInstantPatent(nextDate, [400_000, 700_000]);
      const headline = 'Riddle in the Rock';
      const entry = makeLogEntry(nextDate, headline, `An intact alien artifact of unknown function. Its purpose may never be known, but studying it alone is worth roughly $${patent.weeklyRoyalty.toLocaleString()}/week in ongoing research funding.`);
      return { save: addLog({ ...save, patents: [...save.patents, patent] }, entry), headline };
    }
    case 'genesis-stone': {
      // Simplified from the doc's Earth-political-mood branching (funding
      // boost vs. anti-science backlash) to a flat payout + reputation
      // bump — out of scope for this pass.
      const amount = randomInRange([15_000_000, 30_000_000]);
      const patent = makeInstantPatent(nextDate, [500_000, 900_000]);
      const headline = 'Genesis Stone';
      const withCash = addTreasury(save, amount, 'prospecting-find');
      const withPatent = { ...withCash, patents: [...withCash.patents, patent] };
      const entry = makeLogEntry(nextDate, headline, `A geological formation suggesting ancient extraterrestrial life predates humanity. A huge one-time payout of $${amount.toLocaleString()}, a wave of newspaper coverage, and roughly $${patent.weeklyRoyalty.toLocaleString()}/week in ongoing research funding.`);
      return {
        save: addLog({ ...withPatent, station: { ...withPatent.station, reputationGlobal: clampReputation(withPatent.station.reputationGlobal + 5) } }, entry),
        headline,
      };
    }
    case 'ghost-in-the-machine': {
      // Simplified: the org chart has no generic "extra recruit" slot for
      // a station-wide role (crew pools are keyed per-ring, not per
      // station-wide leader — see types/crew.ts), so this resolves as a
      // one-time efficiency windfall from the AI core's help rather than
      // adding a literal headcount.
      const amount = randomInRange([5_000_000, 10_000_000]);
      const headline = 'Ghost in the Machine';
      const withCash = addTreasury(save, amount, 'prospecting-find');
      const entry = makeLogEntry(nextDate, headline, `A non-hostile rogue AI core, found drifting, offers to join station IT/AI operations — no payroll, no bunk. Its efficiency improvements are worth roughly $${amount.toLocaleString()} this quarter.`);
      return {
        save: addLog({ ...withCash, station: { ...withCash.station, reputationGlobal: clampReputation(withCash.station.reputationGlobal + 2) } }, entry),
        headline,
      };
    }
  }
}
