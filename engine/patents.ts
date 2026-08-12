// Science & Education patents — space-station-content-design.md 5.1, with
// Martian research interference (5.5) able to delay a patent's royalty
// payout. Generation cadence and dollar ranges are pacing choices (not
// specified in the docs), tuned so a played game sees a handful of
// patents accumulate as quiet background income over many ticks.
import type { SaveGame, Patent, MorningMeetingTask } from '../types';
import { generateId } from './id';
import { addWeeks } from './gameDate';

const DISCOVERY_CHANCE_PER_TICK = 0.05;
const RESEARCH_COST_RANGE: [number, number] = [2_000_000, 12_000_000];
const WEEKLY_ROYALTY_RANGE: [number, number] = [150_000, 900_000];

// space-station-content-design.md 5.5 doesn't give an exact delay figure
// for research interference (only the mining-seizure caution period has a
// documented number) — 6 weeks is a reasonable extrapolation of similar
// magnitude, called out here so it's easy to retune.
export const RESEARCH_INTERFERENCE_DELAY_WEEKS = 6;

function randomInRange([min, max]: [number, number]): number {
  return min + Math.random() * (max - min);
}

export function rollPatentDiscovery(nextDate: string): { patent: Patent; task: MorningMeetingTask } | null {
  if (Math.random() >= DISCOVERY_CHANCE_PER_TICK) return null;

  const patent: Patent = {
    id: generateId(),
    discoveredDate: nextDate,
    status: 'pending',
    researchCost: Math.round(randomInRange(RESEARCH_COST_RANGE)),
    weeklyRoyalty: Math.round(randomInRange(WEEKLY_ROYALTY_RANGE)),
    approvedDate: null,
    royaltyStartDate: null,
    interferenceDelayWeeks: 0,
  };

  const task: MorningMeetingTask = {
    id: generateId(),
    title: 'Science & Education: new discovery',
    description: `The Science Director reports a promising discovery. Continuing research to patent it costs $${patent.researchCost.toLocaleString()} and would pay a weekly royalty of roughly $${patent.weeklyRoyalty.toLocaleString()} once secured.`,
    cost: patent.researchCost,
    timeframeWeeks: 1,
    createdDate: nextDate,
    status: 'pending',
    approvedDate: null,
    resolvedDate: null,
    source: 'science-patent',
    relatedEntityId: patent.id,
    rejectionConsequence: null,
  };

  return { patent, task };
}

export function approvePatent(save: SaveGame, task: MorningMeetingTask): SaveGame {
  const patent = save.patents.find((p) => p.id === task.relatedEntityId);
  if (!patent) return save;
  const royaltyStartDate = addWeeks(save.station.currentDate, patent.interferenceDelayWeeks);
  return {
    ...save,
    patents: save.patents.map((p) =>
      p.id === patent.id ? { ...p, status: 'approved' as const, approvedDate: save.station.currentDate, royaltyStartDate } : p
    ),
  };
}

export function rejectPatent(save: SaveGame, task: MorningMeetingTask): SaveGame {
  const patent = save.patents.find((p) => p.id === task.relatedEntityId);
  if (!patent) return save;
  return {
    ...save,
    patents: save.patents.map((p) => (p.id === patent.id ? { ...p, status: 'rejected' as const } : p)),
  };
}

/** Weekly royalty accrual for approved patents whose royalty window has started. */
export function computeWeeklyPatentRoyalty(patents: Patent[], currentDate: string): number {
  return patents.reduce((total, p) => {
    if (p.status !== 'approved' || !p.royaltyStartDate) return total;
    if (currentDate < p.royaltyStartDate) return total;
    return total + p.weeklyRoyalty;
  }, 0);
}

/** Targets a pending patent (delay applies once later approved) or, if
 * none pending, the most-recently-discovered approved patent whose
 * royalties haven't started yet. Null means there's nothing eligible —
 * a legitimate "no patent to interfere with" outcome, not an error. */
export function pickPatentForResearchInterference(patents: Patent[], currentDate: string): Patent | null {
  const pending = patents.filter((p) => p.status === 'pending');
  if (pending.length > 0) return pending[0];
  const notYetPaying = patents
    .filter((p) => p.status === 'approved' && p.royaltyStartDate !== null && p.royaltyStartDate > currentDate)
    .sort((a, b) => b.discoveredDate.localeCompare(a.discoveredDate));
  return notYetPaying[0] ?? null;
}

export function applyResearchInterference(save: SaveGame, patentId: string): SaveGame {
  return {
    ...save,
    patents: save.patents.map((p) => {
      if (p.id !== patentId) return p;
      const interferenceDelayWeeks = p.interferenceDelayWeeks + RESEARCH_INTERFERENCE_DELAY_WEEKS;
      const royaltyStartDate = p.royaltyStartDate ? addWeeks(p.royaltyStartDate, RESEARCH_INTERFERENCE_DELAY_WEEKS) : null;
      return { ...p, interferenceDelayWeeks, royaltyStartDate };
    }),
  };
}

/** Approving the martian-research-interference task pays to cancel the
 * delay outright, restoring the original royalty timing. */
export function clearResearchInterference(save: SaveGame, patentId: string): SaveGame {
  return {
    ...save,
    patents: save.patents.map((p) => {
      if (p.id !== patentId) return p;
      const royaltyStartDate = p.royaltyStartDate ? addWeeks(p.royaltyStartDate, -p.interferenceDelayWeeks) : p.royaltyStartDate;
      return { ...p, interferenceDelayWeeks: 0, royaltyStartDate };
    }),
  };
}
