import type { Currency, GameDate } from './common';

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
  /** space-station-content-design.md Part 3 — "law mandates public
   * financial disclosures from all stations, viewable by the player for
   * comparison against rivals." Null for the player's own faction, whose
   * real numbers are used instead. A lightweight comparison display, not
   * a simulated rival economy. */
  publishedTreasury: Currency | null;
  publishedWeeklyIncome: Currency | null;
}
