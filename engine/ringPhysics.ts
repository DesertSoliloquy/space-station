// Placeholder cosmetic-physics derivations from a ring's slot position.
// Slots run 1 (nearest the docking-bay end) through 8; gravity and rim speed
// both rise with distance from the spindle. This linear approximation is a
// stand-in until the station's real ring-radius layout is designed; nothing
// downstream depends on the exact curve, only that it's monotonic.
import type { RingLevel } from '../types';
import { generateId } from './id';

export function deriveGravityLevel(slotIndex: number): number {
  return Math.min(1, Math.max(0, slotIndex / 8));
}

export function deriveEdgeSpeed(slotIndex: number): number {
  return deriveGravityLevel(slotIndex) * 200; // m/s, placeholder scale
}

// space-station-addendum-energy-completion.md — heat is now derived from a
// ring's actual weekly energy demand (engine/energy.ts's
// deriveRingEnergyDemand) rather than its $ operating cost, so it tracks
// real energy use instead of sitting as a disconnected number. Conversion
// factor is a pacing choice, picked to keep displayed heat in roughly the
// same ~10,000 joules/tick range players already saw pre-addendum.
const HEAT_JOULES_PER_ENERGY_UNIT = 100;

/** Cosmetic heat generation (joules/tick) — see
 * space-station-phase1-data-model.md section 2.1a (thermal display, cosmetic only). */
export function deriveHeatGenerated(energyDemandEU: number): number {
  return energyDemandEU * HEAT_JOULES_PER_ENERGY_UNIT;
}

const RING_LEVEL_COUNT = 3; // precedent: tourist rings have 3 levels (space-station-economics.md section 2)

/** Cosmetic per-level Coriolis deflection figures — section 2.1c. Each level
 * sits at a slightly smaller radius than the one outside it; deflection
 * scales with both edge speed and radial position. */
export function deriveRingLevels(ringId: string, slotIndex: number, edgeSpeed: number): RingLevel[] {
  const baseRadiusMeters = slotIndex * 25;
  return Array.from({ length: RING_LEVEL_COUNT }, (_, i) => {
    const radiusFromHub = baseRadiusMeters - i * 4;
    return {
      id: generateId(),
      ringId,
      radiusFromHub,
      coriolisDeflection: Number((edgeSpeed * (radiusFromHub / baseRadiusMeters) * 0.01).toFixed(3)),
      guestCount: 0,
    };
  });
}

/** Cosmetic mass estimate (metric tons) for a ring, proportional to its
 * build cost — a bigger/more expensive ring is assumed to be heavier. */
export function estimateRingMassTons(totalBuildCost: number): number {
  return Math.round(totalBuildCost / 20_000);
}
