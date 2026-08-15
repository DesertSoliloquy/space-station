import type { GameDate } from './common';

export type RingType =
  | 'habitation-medical'
  | 'agriculture'
  | 'engineering-manufacturing'
  | 'science-education'
  | 'entertainment'
  | 'environment-comms'
  | 'docking-bay'
  | 'tourist-arcade';

export type RingStatus =
  | 'unbuilt'
  | 'under-construction'
  | 'active'
  | 'damaged'
  | 'decommissioned';

export type AgricultureRingType =
  | 'solid'
  | 'glass-landscape'
  | 'glass-hub-spoke';

/** One internal floor/level within a ring, at its own distance from the hub.
 * Every ring gets exactly 3 (RING_LEVEL_COUNT), matching the tourist-ring
 * structure in space-station-economics.md section 2 (0.4g/0.7g/1.0g, 200
 * rooms each) — guestCount is only ever nonzero for a tourist-arcade ring's
 * levels; every other ring type's levels stay at 0. */
export interface RingLevel {
  id: string;
  ringId: string;
  radiusFromHub: number;
  coriolisDeflection: number; // cosmetic, derived from radiusFromHub + ring rotation speed
  guestCount: number; // 0-200, tourist-arcade rings only
}

/** Fixed slot positions for the three mandatory rings (see 2.2a). */
export const MANDATORY_RING_SLOTS: Record<'docking-bay' | 'environment-comms' | 'habitation-medical', number> = {
  'docking-bay': 1,
  'environment-comms': 8,
  'habitation-medical': 4,
};

export interface Ring {
  id: string;
  name: string;
  slotIndex: number; // 1-8
  type: RingType;
  status: RingStatus;
  tier: number;
  gravityLevel: number;
  constructionStartDate: GameDate | null;
  completionDate: GameDate | null;
  maintenanceDebt: number;
  capacityWorkers: number;
  capacityGuests: number;
  assignedLeaderId: string | null;
  assignedWorkerCount: number;
  requiredWorkerCount: number;
  moraleLocal: number;
  radiationShielding: number;
  radiationExposureRisk: number;
  constructionProgressPercent: number; // 0-100, meaningful only while under-construction
  agricultureRingType: AgricultureRingType | null;
  heatGenerated: number; // joules/tick, cosmetic
  heatRadiated: number; // joules/tick, cosmetic
  radiatorEfficiency: number; // 0.00-1.00, cosmetic
  edgeSpeed: number; // cosmetic
  levels: RingLevel[]; // cosmetic
}
