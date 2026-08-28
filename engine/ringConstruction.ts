// Ring construction (Phase 4 — space-station-phase4-rings.md). The 3
// mandatory ring types are already built by newGame.ts; this covers the 5
// open slots the player can build into. Construction duration (26 weeks)
// isn't specified in any design doc — confirmed directly with the project
// owner rather than invented, since the phase doc requires that.
import type { Ring, RingType, SaveGame, BudgetLedgerEntry } from '../types';
import { MANDATORY_RING_SLOTS } from '../types';
import { RING_TOTAL_BUILD_COST, isRestrictedSpending, RESTRICTED_SPENDING_MESSAGE } from './economy';
import { deriveGravityLevel, deriveEdgeSpeed, deriveHeatGenerated, deriveRingLevels } from './ringPhysics';
import { deriveRingEnergyDemand } from './energy';
import { buildEmptyCrewPool } from './crewPool';
import { generateId } from './id';
import { weeksBetween } from './gameDate';

export const BUILDABLE_RING_TYPES: RingType[] = [
  'agriculture',
  'engineering-manufacturing',
  'science-education',
  'entertainment',
  'tourist-arcade',
];

export const CONSTRUCTION_DURATION_WEEKS = 26;

export function isBuildableRingType(type: RingType): boolean {
  return (BUILDABLE_RING_TYPES as string[]).includes(type);
}

export function getOpenSlots(rings: Ring[]): number[] {
  const occupied = new Set(rings.map((r) => r.slotIndex));
  const slots: number[] = [];
  for (let slot = 1; slot <= 8; slot++) {
    if (!occupied.has(slot) && !isFixedMandatorySlot(slot)) slots.push(slot);
  }
  return slots;
}

function isFixedMandatorySlot(slot: number): boolean {
  return (Object.values(MANDATORY_RING_SLOTS) as number[]).includes(slot);
}

function defaultRingName(type: RingType): string {
  switch (type) {
    case 'agriculture':
      return 'Agriculture';
    case 'engineering-manufacturing':
      return 'Engineering & Manufacturing';
    case 'science-education':
      return 'Science & Education';
    case 'entertainment':
      return 'Entertainment';
    case 'tourist-arcade':
      return 'Tourist & Arcade';
    default:
      return type;
  }
}

export interface StartRingConstructionResult {
  save: SaveGame;
  error: string | null;
}

/** Starts construction on an open slot: validates, deducts cost, and adds
 * the new under-construction Ring + its (empty) crew pool. Pure — does not
 * touch SQLite. Returns the save unchanged plus an error message if the
 * request is invalid, rather than throwing, since this is driven directly
 * by a UI confirm action. */
export function startRingConstruction(save: SaveGame, slotIndex: number, ringType: RingType): StartRingConstructionResult {
  if (!isBuildableRingType(ringType)) {
    return { save, error: `${ringType} cannot be built — it is a mandatory ring type.` };
  }
  if (!getOpenSlots(save.rings).includes(slotIndex)) {
    return { save, error: `Slot ${slotIndex} is not an open, buildable slot.` };
  }
  if (isRestrictedSpending(save.station.treasury)) {
    return { save, error: RESTRICTED_SPENDING_MESSAGE };
  }
  const cost = RING_TOTAL_BUILD_COST[ringType];
  if (save.station.treasury < cost) {
    return { save, error: `Cannot afford ${defaultRingName(ringType)} (costs $${cost.toLocaleString()}).` };
  }

  const ringId = generateId();
  const edgeSpeed = deriveEdgeSpeed(slotIndex);
  const heatGenerated = deriveHeatGenerated(deriveRingEnergyDemand());
  const radiatorEfficiency = save.station.massBalance;

  const newRing: Ring = {
    id: ringId,
    name: defaultRingName(ringType),
    slotIndex,
    type: ringType,
    status: 'under-construction',
    tier: 1,
    gravityLevel: deriveGravityLevel(slotIndex),
    constructionStartDate: save.station.currentDate,
    completionDate: null,
    maintenanceDebt: 0,
    capacityWorkers: 50,
    capacityGuests: ringType === 'tourist-arcade' ? 600 : 0,
    assignedLeaderId: null,
    assignedWorkerCount: 0,
    requiredWorkerCount: 10,
    moraleLocal: 75,
    radiationShielding: 1,
    radiationExposureRisk: 0,
    constructionProgressPercent: 0,
    agricultureRingType: ringType === 'agriculture' ? 'solid' : null,
    heatGenerated,
    heatRadiated: heatGenerated * radiatorEfficiency,
    radiatorEfficiency,
    edgeSpeed,
    levels: deriveRingLevels(ringId, slotIndex, edgeSpeed),
  };

  const ledgerEntry: BudgetLedgerEntry = {
    id: generateId(),
    date: save.station.currentDate,
    category: 'ring-construction',
    amount: cost,
    direction: 'expense',
    ringId,
  };

  return {
    error: null,
    save: {
      ...save,
      station: { ...save.station, treasury: save.station.treasury - cost },
      rings: [...save.rings, newRing],
      crewPools: [...save.crewPools, buildEmptyCrewPool(ringId)],
      budgetLedger: [...save.budgetLedger, ledgerEntry],
    },
  };
}

/** Advances every under-construction ring's progress, completing any that
 * reach 100%. Called from the weekly tick. Progress is derived fresh from
 * elapsed weeks (constructionStartDate to currentDate) rather than
 * accumulated by repeated addition, so floating-point drift can't leave a
 * ring stuck at 99.999...% forever. */
export function advanceRingConstruction(rings: Ring[], currentDate: string): Ring[] {
  return rings.map((ring) => {
    if (ring.status !== 'under-construction') return ring;
    const weeksElapsed = weeksBetween(ring.constructionStartDate ?? currentDate, currentDate);
    const nextProgress = Math.min(100, (weeksElapsed / CONSTRUCTION_DURATION_WEEKS) * 100);
    const completed = nextProgress >= 100;
    return {
      ...ring,
      constructionProgressPercent: nextProgress,
      status: completed ? 'active' : ring.status,
      completionDate: completed ? currentDate : ring.completionDate,
    };
  });
}
