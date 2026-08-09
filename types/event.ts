import type { Currency, GameDate } from './common';

export type EventCategory =
  | 'meteor'
  | 'distress-call'
  | 'political'
  | 'faction'
  | 'crew-accident'
  | 'market'
  | 'milestone'
  | 'tourist';

export interface EventChoiceConsequence {
  treasuryDelta: Currency | null;
  moraleDelta: number | null;
  factionStandingDelta: number | null;
  description: string;
}

export interface EventChoice {
  id: string;
  label: string;
  cost: Currency | null;
  consequence: EventChoiceConsequence;
}

export interface StationEvent {
  id: string;
  triggerDate: GameDate;
  category: EventCategory;
  sourceFactionId: string | null;
  description: string;
  choices: EventChoice[];
  resolved: boolean;
  resolutionChoiceId: string | null;
  resultSummary: string | null;
}
