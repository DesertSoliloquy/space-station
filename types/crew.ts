import type { Currency, GameDate } from './common';

// space-station-content-design.md section 1.1 — the full org chart. The
// first 8 map 1:1 to ring types (department head tied to that ring); the
// remaining 7 are station-wide, not tied to any ring slot.
export type CrewLeaderRole =
  | 'habitation-medical'
  | 'agriculture'
  | 'engineering-manufacturing'
  | 'science-education'
  | 'entertainment'
  | 'environment-comms'
  | 'docking-bay'
  | 'tourist-arcade'
  | 'commerce'
  | 'security'
  | 'transportation'
  | 'it'
  | 'hr'
  | 'logistics'
  | 'ai-systems';

export type CrewLeaderStatus = 'active' | 'on-vacation' | 'retired' | 'deceased' | 'reassigned';

export interface CrewLeader {
  id: string;
  name: string;
  role: CrewLeaderRole;
  skillLevel: number;
  age: number;
  status: CrewLeaderStatus;
  assignedRingId: string | null;
  morale: number;
  traits: string[];
  /** Game-weeks served in the current role; advances by 1 each weekly tick (Phase 2). */
  tenureWeeks: number;
  /** space-station-fix-vacation-ships.md — set when status is 'on-vacation'
   * (approving a vacation request), cleared back to null on return. Vacation
   * capacity is always available — no ship or fleet-capacity involved. */
  vacationReturnDate: GameDate | null;
}

export type RealWageTrend = 'gaining' | 'holding' | 'falling';

/** Anonymous bulk crew pool, aggregated per ring. */
export interface CrewPool {
  ringId: string;
  count: number;
  averageSkill: number;
  moraleAverage: number;
  vacancyCount: number;
  wageIndex: number;
  realWageTrend: RealWageTrend;
}

export type CrewSourceEventType =
  | 'immigration-hire'
  | 'birth'
  | 'death'
  | 'retirement'
  | 'accident'
  | 'departure-by-choice';

/** Log entry recording hires/births/deaths, not a live entity. */
export interface CrewSourceEvent {
  id: string;
  type: CrewSourceEventType;
  date: GameDate;
  count: number;
  ringId: string | null;
  note: string;
}
