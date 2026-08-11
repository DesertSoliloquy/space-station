import type { GameDate } from './common';

export type TouristReviewSentiment = 'positive' | 'neutral' | 'complaint' | 'suggestion';
export type TouristReviewAuthorType = 'human-tourist' | 'alien-visitor' | 'other' | 'celebrity-suite-guest';

export interface TouristReview {
  id: string;
  date: GameDate;
  sentiment: TouristReviewSentiment;
  authorType: TouristReviewAuthorType;
  text: string;
  ringReferenced: string | null;
  /** space-station-content-design.md 5.10 — 0-8 dot rating. */
  dots: number;
}
