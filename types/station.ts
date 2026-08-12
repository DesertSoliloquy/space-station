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
