import type { Currency, GameDate } from './common';

// space-station-phase8-prospecting-aliens.md, prospector-discoveries.md
// section 7 — a discovered alien species is per-save state (a simple
// "found it, still alive" record), not a bureaucratic simulation. Research
// income accrues while alive and undissected; losing the creature (natural/
// accidental cause only — never a player action) ends it for good.
export interface AlienDiscovery {
  id: string;
  /** One of the 10 canonical species ids in engine/alienSpecies.ts ('01'-'10'). */
  speciesId: string;
  discoveredDate: GameDate;
  alive: boolean;
  lostDate: GameDate | null;
  /** Rolled once at discovery; accrues weekly while alive. */
  weeklyResearchIncome: Currency;
}
