import type { GameDate } from './common';

export interface StationLogEntry {
  id: string;
  date: GameDate;
  headline: string;
  body: string;
  relatedEntityId: string | null;
}
