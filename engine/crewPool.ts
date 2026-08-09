import type { CrewPool } from '../types';

export function buildEmptyCrewPool(ringId: string): CrewPool {
  return {
    ringId,
    count: 0,
    averageSkill: 0,
    moraleAverage: 75,
    vacancyCount: 10,
    wageIndex: 1,
    realWageTrend: 'holding',
  };
}
