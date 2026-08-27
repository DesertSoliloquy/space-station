// space-station-addendum-achievements.md — "Real system" scope, chosen
// over a minimal tracked-boolean. Built on the Milestone entity that's
// existed in the data model since Phase 1 (type, DB table, repo, full
// load/persist wiring) but that nothing ever populated — space-station-
// economics.md section 8's bonus-scoring list calls this same concept
// "Milestone achievements unlocked," so "Milestone" is this game's own
// word for "achievement," not a separate concept. The player-facing
// screen is titled "Achievements" to match how the addendum doc and a
// player would refer to it; the underlying type/table keeps the
// established Milestone name rather than introducing a parallel one.
import type { SaveGame, Milestone } from '../types';
import { getInventoryQuantity } from './inventory';

export interface MilestoneDefinition {
  id: string;
  title: string;
  flavorText: string;
  /** Human-readable summary stored on the persisted Milestone row once
   * unlocked — not literally evaluated (types/milestone.ts's own comment:
   * "evaluated by the simulation engine, not stored as logic here"). The
   * real check is `isUnlocked` below. */
  triggerCondition: string;
  isUnlocked: (save: SaveGame) => boolean;
}

export const MILESTONE_CATALOG: MilestoneDefinition[] = [
  {
    id: 'not-made-on-earth',
    title: 'Not Made on Earth',
    flavorText: "Purchased an alien quark-gluon-plasma battery. Somewhere, Megacorp's accountants are smiling.",
    triggerCondition: 'Owned at least one alien energy pod (quark-gluon-plasma battery)',
    // Covers both a direct equipment-catalog purchase and a kept
    // Foundling grant (prospector-discoveries.md section 5) — the addendum's
    // "purchased" framing is read generously as "acquired," since there's
    // no good reason to withhold the achievement from the rarer, more
    // legendary way of getting one.
    isUnlocked: (save) => getInventoryQuantity(save.stationInventory, 'alien-energy-pod') > 0,
  },
];

export interface MilestoneCheckResult {
  save: SaveGame;
  newlyUnlocked: Milestone[];
}

/** Re-evaluates the full catalog against current state, unlocking (and
 * persisting) any definition that just became true. Cheap and safe to
 * call redundantly from multiple checkpoints (a purchase action, the
 * weekly tick) — already-unlocked entries are skipped by id. */
export function checkMilestones(save: SaveGame): MilestoneCheckResult {
  const alreadyUnlockedIds = new Set(save.milestones.map((m) => m.id));
  const newlyUnlocked: Milestone[] = [];

  for (const def of MILESTONE_CATALOG) {
    if (alreadyUnlockedIds.has(def.id)) continue;
    if (!def.isUnlocked(save)) continue;
    newlyUnlocked.push({
      id: def.id,
      title: def.title,
      flavorText: def.flavorText,
      unlockedDate: save.station.currentDate,
      triggerCondition: def.triggerCondition,
    });
  }

  if (newlyUnlocked.length === 0) return { save, newlyUnlocked };
  return { save: { ...save, milestones: [...save.milestones, ...newlyUnlocked] }, newlyUnlocked };
}
