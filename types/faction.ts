import type { GameDate } from './common';

export type FactionName =
  | 'soviet'
  | 'chinese'
  | 'earthling-us'
  | 'european-consortium'
  | 'megacorp'
  | 'lunan'
  | 'belter-collective'
  | 'martian-colonial-authority'
  | 'luddite-enclave'
  | 'automated-ai-station'
  | 'pirates-smugglers'
  | 'space-aliens'
  | 'anti-space-earth-lobby';

export type FactionRelationshipState = 'rival' | 'neutral' | 'ally' | 'mixed';

export interface TradeOffer {
  id: string;
  description: string;
  offeredDate: GameDate;
  expiresDate: GameDate | null;
  terms: Record<string, unknown>;
}

export interface Faction {
  id: string;
  name: FactionName;
  standing: number; // -100 (hostile) to +100 (allied)
  relationshipState: FactionRelationshipState;
  lastInteractionDate: GameDate | null;
  tradeOffersActive: TradeOffer[];
  specialFlags: Record<string, unknown>;
}
