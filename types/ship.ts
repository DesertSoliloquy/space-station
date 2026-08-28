import type { Currency, GameDate } from './common';

export type ShipType =
  | 'local-transport'
  | 'earth-transport'
  | 'luna-transport'
  | 'rescue'
  | 'outer-planet-transport'
  | 'supply-shuttle'
  | 'construction-repair'
  // space-station-mining-operations.md section 4a — "a different
  // purchasable ship type from Luna craft, not the same ship sent to a
  // different place." Replaces the old single generic 'mining' type; a
  // craft's destination is now fixed at purchase time, not chosen per
  // dispatch.
  | 'luna-mining-craft'
  | 'belt-mining-craft';

// space-station-mining-operations.md section 9: mining transports cycle
// through destination-specific phases rather than a single generic
// "in-transit" state, so the ETA and dashboard counts read correctly per
// destination. Non-mining ship types still use the general states.
export type ShipStatus =
  | 'docked'
  | 'in-transit'
  | 'deployed'
  | 'under-repair'
  | 'lost'
  | 'outbound-luna'
  | 'outbound-belt'
  | 'mining-luna'
  | 'mining-belt'
  | 'inbound-luna'
  | 'inbound-belt'
  | 'worn'
  | 'sold'
  // space-station-addendum-docking-bay-capacity.md — a ship that arrived
  // but found the docking bay at capacity. Waits here (never lost, turned
  // away, or force-docked) until a slot frees up.
  | 'waiting-to-dock';

export interface Ship {
  id: string;
  type: ShipType;
  status: ShipStatus;
  location: string; // ring's docking bay id, or a route identifier if in transit
  weeksUntilArrival: number | null; // null when docked
  assignedCrewLeaderId: string | null;
  condition: number; // wear, affects breakdown risk
  cargo: Record<string, unknown>;
  /** space-station-addendum-mining-wear.md — weeks accumulated per
   * completed mining round trip (mining craft only; stays 0 for every
   * other ship type). A flavor/hull-age stat distinct from the ship's real
   * elapsed transit time (engine/mining.ts's LOOP_DURATIONS) — feeds the
   * sell-price age_factor alongside condition. */
  age: number;

  // space-station-mining-operations.md section 9 — mining transports only;
  // meaningless (kept at defaults) for other ship types.
  idInteger: number; // permanent unique ID, never reused
  callsign: string;
  commerceLoopsCompleted: number;
  lifetimeValueDelivered: Currency;
  firstLaunchDate: GameDate | null;
  estimatedCargoValue: Currency | null; // set at mining completion, displayed with cosmetic jitter
  actualCargoValue: Currency | null; // true value, credited on arrival
  fuelConsumedTotal: number; // propellant tanks used, lifetime
}
