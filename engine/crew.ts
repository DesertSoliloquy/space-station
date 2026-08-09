import type { CrewLeader } from '../types';

/** Advances every active named leader's service tenure by one game-week. */
export function advanceCrewLeaderTenure(leaders: CrewLeader[]): CrewLeader[] {
  return leaders.map((leader) =>
    leader.status === 'active' ? { ...leader, tenureWeeks: leader.tenureWeeks + 1 } : leader
  );
}
