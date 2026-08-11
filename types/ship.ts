import type { Currency, GameDate } from './common';

export type ShipType =
  | 'local-transport'
  | 'earth-transport'
  | 'luna-transport'
  | 'rescue'
  | 'outer-planet-transport'
  | 'supply-shuttle'
  | 'construction-repair'
  | 'mining';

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
  | 'sold';

export interface Ship {
  id: string;
  type: ShipType;
  status: ShipStatus;
  location: string; // ring's docking bay id, or a route identifier if in transit
  weeksUntilArrival: number | null; // null when docked
  assignedCrewLeaderId: string | null;
  condition: number; // wear, affects breakdown risk
  cargo: Record<string, unknown>;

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
