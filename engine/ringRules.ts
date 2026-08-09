import type { Ring, RingType } from '../types';
import { MANDATORY_RING_SLOTS } from '../types';

export const MANDATORY_RING_TYPES = Object.keys(MANDATORY_RING_SLOTS) as RingType[];

export const MANDATORY_RING_MIN_TIER = 1;

export function isMandatoryRingType(type: RingType): boolean {
  return (MANDATORY_RING_TYPES as string[]).includes(type);
}

/** Mandatory rings (docking bay, environment/comms, habitation-medical) can never
 * be removed or decommissioned below the minimum tier — see
 * space-station-phase1-data-model.md section 2.2a. */
export function canDecommissionRing(ring: Ring): boolean {
  if (!isMandatoryRingType(ring.type)) return true;
  return ring.tier > MANDATORY_RING_MIN_TIER;
}
