export type ShipType =
  | 'local-transport'
  | 'earth-transport'
  | 'luna-transport'
  | 'rescue'
  | 'outer-planet-transport'
  | 'supply-shuttle'
  | 'construction-repair'
  | 'mining';

export type ShipStatus = 'docked' | 'in-transit' | 'deployed' | 'under-repair' | 'lost';

export interface Ship {
  id: string;
  type: ShipType;
  status: ShipStatus;
  location: string; // ring's docking bay id, or a route identifier if in transit
  weeksUntilArrival: number | null; // null when docked
  assignedCrewLeaderId: string | null;
  condition: number; // wear, affects breakdown risk
  cargo: Record<string, unknown>;
}
