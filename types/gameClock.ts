import type { GameDate } from './common';

export interface GameClock {
  id: string;
  realMinutesPerGameWeek: number; // default 20, could be a settings option
  gameStartDate: GameDate;
  gameCurrentDate: GameDate;
  gameEndDate: GameDate; // start + 100 years; game likely doesn't hard-stop here
}
