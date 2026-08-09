// Placeholder cosmetic-physics derivations from a ring's slot position.
// Slots run 1 (nearest the docking-bay end) through 8; gravity and rim speed
// both rise with distance from the spindle. This linear approximation is a
// stand-in until the station's real ring-radius layout is designed (Phase 4);
// nothing downstream depends on the exact curve, only that it's monotonic.

export function deriveGravityLevel(slotIndex: number): number {
  return Math.min(1, Math.max(0, slotIndex / 8));
}

export function deriveEdgeSpeed(slotIndex: number): number {
  return deriveGravityLevel(slotIndex) * 200; // m/s, placeholder scale
}
