import type { GameDate } from './common';

export type TouristReviewSentiment = 'positive' | 'neutral' | 'complaint' | 'suggestion';
export type TouristReviewAuthorType = 'human-tourist' | 'alien-visitor' | 'other';

export interface TouristReview {
  id: string;
  date: GameDate;
  sentiment: TouristReviewSentiment;
  authorType: TouristReviewAuthorType;
  text: string;
  ringReferenced: string | null;
}
