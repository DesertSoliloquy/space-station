import type { GameDate } from './common';

export interface Milestone {
  id: string;
  title: string;
  flavorText: string;
  unlockedDate: GameDate | null;
  triggerCondition: string; // evaluated by the simulation engine, not stored as logic here
}
