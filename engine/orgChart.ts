// The org chart — space-station-content-design.md section 1.1 and
// space-station-phase5-crew.md. 8 department heads are tied to a specific
// ring (medical → habitation-medical, agriculture → agriculture ring, and
// so on); 7 are station-wide and never tied to any ring slot.
import type { CrewLeader, CrewLeaderRole, CrewPool, Ring, RingType } from '../types';
import { generateId } from './id';
import { generateCrewLeaderName } from './names';

export const STATION_WIDE_ROLES: CrewLeaderRole[] = [
  'commerce',
  'security',
  'transportation',
  'it',
  'hr',
  'logistics',
  'ai-systems',
];

// space-station-economics.md section 3 — approximate departmental headcount,
// used to seed each ring's CrewPool once it's built. habitation-medical
// combines the Habitation support (250) and Medical (200) line items since
// they share one ring.
export const RING_TYPICAL_HEADCOUNT: Record<RingType, number> = {
  'habitation-medical': 450,
  agriculture: 300,
  'engineering-manufacturing': 500,
  'science-education': 250,
  entertainment: 200,
  'environment-comms': 200,
  'docking-bay': 250,
  'tourist-arcade': 400,
};

function randomAge(): number {
  return 35 + Math.floor(Math.random() * 20);
}

/** Builds the named department head for a ring — reused both at game start
 * (the 3 mandatory rings) and whenever Phase 4's construction completes a
 * new one, so a finished ring always grows the leadership roster. */
export function buildRingLeader(ring: Ring): CrewLeader {
  return {
    id: generateId(),
    name: generateCrewLeaderName(),
    role: ring.type as CrewLeaderRole,
    skillLevel: 0.5,
    age: randomAge(),
    status: 'active',
    assignedRingId: ring.id,
    morale: 75,
    traits: [],
    tenureWeeks: 0,
    vacationReturnDate: null,
  };
}

export function buildStationWideLeader(role: CrewLeaderRole): CrewLeader {
  return {
    id: generateId(),
    name: generateCrewLeaderName(),
    role,
    skillLevel: 0.5,
    age: randomAge(),
    status: 'active',
    assignedRingId: null,
    morale: 75,
    traits: [],
    tenureWeeks: 0,
    vacationReturnDate: null,
  };
}

export function buildStationWideLeaders(): CrewLeader[] {
  return STATION_WIDE_ROLES.map(buildStationWideLeader);
}

/** Fills in a ring's (previously empty) crew pool once construction
 * completes — "someone actually moves in" alongside the new named leader. */
export function seedRingCrewPool(pool: CrewPool, ringType: RingType): CrewPool {
  const count = RING_TYPICAL_HEADCOUNT[ringType];
  return {
    ...pool,
    count,
    averageSkill: 0.5,
    vacancyCount: 0,
  };
}
