import type { Currency, GameDate } from './common';
import type { FactionName } from './faction';

/** Chosen at game start; drives starting treasury/debt-interest and mining
 * yield multipliers per space-station-economics.md section 7. */
export type Difficulty = 'easy' | 'moderate' | 'hard';

export interface Station {
  id: string;
  name: string;
  stationDirectorName: string;
  foundedDate: GameDate;
  currentDate: GameDate;
  factionAffiliation: FactionName | null;
  difficulty: Difficulty;
  treasury: Currency;
  debtInterestRate: number;
  inflationIndex: number;
  /** Multiplier applied to crew payroll beyond inflation, raised by labor
   * renegotiation (Phase 6a). Starts at 1.0. */
  wageMultiplier: number;
  reputationGlobal: number;
  hubFlyingLessonsUnlocked: boolean;
  massBalance: number; // 0.00-1.00
  totalAngularMomentum: number; // kg*m^2/s, cosmetic
  orbitalAltitude: number;
  orbitalPeriod: number;
  orbitalDecayRate: number;
  /** space-station-content-design.md 5.9 — the towel/Venus paired story
   * fires at most once per game; this flag prevents a repeat. */
  towelReviewStoryFired: boolean;
  /** space-station-phase7a-addendum-fidgewick.md — the "discovered toxic
   * to humans" story beat is a single narrative moment, not a recurring
   * template; this flag prevents a repeat. */
  fidgewickToxicDiscoveryFired: boolean;
  /** space-station-fix-duplicate-reviews.md — shuffle-bag draw order
   * (indices into CELEBRITY_SUITE_REVIEWS, engine/stationNewsContent.ts):
   * consumed front-to-back, refilled and reshuffled once emptied. Plain
   * independent random selection allowed immediate repeats, defeating the
   * review pool's purpose of variety. */
  celebrityReviewShuffleQueue: number[];
  /** Same shuffle-bag mechanism as celebrityReviewShuffleQueue, for
   * GENERAL_TOURIST_REVIEW_FRAGMENTS. */
  touristReviewShuffleQueue: number[];
  /** Labor renegotiation ("offer a raise") is only available once
   * currentDate reaches this date — the union initiates negotiations
   * roughly once a year, not on the player's demand at any time. Set to
   * foundedDate + 52 weeks at game start; pushed to currentDate + 52
   * weeks whenever a raise is actually offered. Per user request — no
   * design doc specifies this cadence, it's a direct instruction, not an
   * invented number. */
  nextUnionNegotiationDate: GameDate;
  /** space-station-addendum-megacorp-refusal.md — Megacorp's alien-energy-
   * pod monopoly occasionally refuses to sell. >0 means every alien-energy-
   * pod purchase attempt is refused; decrements by 1 each tick, floored
   * at 0 (not refused). */
  megacorpRefusalWeeksRemaining: number;
  /** space-station-fix-resource-consumption-farming.md — consecutive weeks
   * food/water stores have sat at zero. Drives the tourist/crew-loss ramp
   * (engine/farming.ts); resets to 0 the moment stores are non-zero again. */
  foodShortageWeeks: number;
}

/** Central hub structure. One row per station. */
export interface Spindle {
  id: string;
  heatGenerated: number; // joules/tick, cosmetic
  heatRadiated: number; // joules/tick, cosmetic
  radiatorEfficiency: number; // 0.00-1.00, cosmetic, reads massBalance
  newtonsRequired: number; // cosmetic
  newtonsApplied: number; // cosmetic
  newtonsRemainder: number; // cosmetic
}
