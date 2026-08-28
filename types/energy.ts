// space-station-content-design.md Part 3 — station energy production,
// consumption, and display. One row per station (same pattern as Spindle).
// Alien quark-gluon battery contribution and generator fuel stock are
// deliberately NOT fields here — they reuse the existing stationInventory
// stockpile (alien-energy-pod, generator-fuel) rather than duplicating a
// count the inventory system already tracks (engine/inventory.ts).
export interface StationEnergy {
  id: string;
  pvArrayCapacity: number; // EU nameplate capacity, grows with purchased expansions
  /** How many PV array expansion units have been purchased — tracked
   * separately from pvArrayCapacity (space-station-addendum-energy-
   * completion.md) so the Status screen can display a count that survives
   * any future retuning of PV_ARRAY_EXPANSION_EU without going stale. */
  pvExpansionsPurchased: number;
  lagrangeCapacity: number; // EU nameplate capacity, grows with purchased expansions
  /** 0.00-1.00, shared by PV output — drifts to represent solar/orbital
   * conditions (engine/energy.ts driftSolarFill). The Lagrange utility is
   * deliberately NOT scaled by this — its off-station placement is the
   * whole point of paying more for it, so it reads as flat, steady output. */
  solarFillPercent: number;
  /** 0.00 up to SHORTFALL_PENALTY_CAP — a mild, recoverable reduction to
   * tourism/mining income while supply can't keep up with demand, per
   * content-design.md's "never a hard blackout" instruction. Rises when
   * there's an uncovered energy gap, decays back to 0 once supply catches
   * up again. */
  shortfallPenaltyPercent: number;
}
