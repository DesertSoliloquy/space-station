// Earth/Luna vacation approvals — space-station-content-design.md Part
// 4.0, corrected by space-station-fix-vacation-ships.md. "Crew ... can
// periodically request vacation trips to Earth or Luna, surfaced at the
// morning meeting the same way any other approvable task is." Per user
// decision: crew only (no tourists), and no mechanical payoff beyond the
// trip itself completing.
//
// CrewLeaderStatus already had an 'on-vacation' value (types/crew.ts) that
// nothing in the codebase ever set or read — this feature is what it was
// for. A vacationing leader's status flips to 'on-vacation' on approval
// (advanceCrewLeaderTenure already skips tenure accrual for any non-
// 'active' leader, so this "just works" with no further changes there) and
// back to 'active' automatically once vacationReturnDate is reached.
//
// space-station-fix-vacation-ships.md: the original build treated this as
// chartering a brand-new Earth/Luna transport at its full economics.md
// section 4 price — wrong. Vacation capacity is always available: no ship
// purchase, no per-trip charge, no fleet-capacity check. Only the crew
// leader's own status/return-date tracks the trip; no Ship is created, so
// the old EARTH_TRANSPORT_COST/LUNA_TRANSPORT_COST charter prices (this
// module's own, not shared elsewhere) are retired along with the ship-
// dispatch code that used them. The earth-transport/luna-transport
// ShipTypes and their SHIP_WEEKLY_OPEX_* rates (engine/economy.ts) stay in
// the type system, since an existing save may already have a transport
// chartered under the old behavior — this fix only stops creating new ones,
// it doesn't retroactively remove ones that already exist.
import type { CrewLeader, MorningMeetingTask, StationLogEntry } from '../types';
import { generateId } from './id';
import { CREW_ROLE_LABELS } from './roleLabels';
import { addWeeks } from './gameDate';

// "periodically" — not a specific rate in the doc. Comparable in cadence to
// the faction-event pacing constants (engine/factionEvents.ts, ~0.03-0.05).
const VACATION_REQUEST_CHANCE = 0.025;

// space-station-fix-vacation-ships.md: "Set vacation duration to exactly
// 2 weeks" — flat across both destinations, replacing the old differentiated
// 4/8-week transit durations (which no longer apply now that no ship makes
// the trip).
export const VACATION_DURATION_WEEKS = 2;

function pick<T>(pool: T[]): T {
  return pool[Math.floor(Math.random() * pool.length)];
}
function rollChance(probability: number): boolean {
  return Math.random() < probability;
}

export function rollVacationRequest(crewLeaders: CrewLeader[], nextDate: string): MorningMeetingTask | null {
  if (!rollChance(VACATION_REQUEST_CHANCE)) return null;
  const eligibleLeaders = crewLeaders.filter((l) => l.status === 'active');
  if (eligibleLeaders.length === 0) return null;

  const leader = pick(eligibleLeaders);
  const destination: 'earth' | 'luna' = Math.random() < 0.5 ? 'earth' : 'luna';
  const destinationLabel = destination === 'earth' ? 'Earth' : 'Luna';

  return {
    id: generateId(),
    title: `Vacation request: ${leader.name}`,
    description: `${CREW_ROLE_LABELS[leader.role]} department head ${leader.name} has requested a ${VACATION_DURATION_WEEKS}-week vacation trip to ${destinationLabel}. Approving sends ${leader.name} on leave — transport is always available, no cost to the station.`,
    cost: 0,
    timeframeWeeks: 1,
    createdDate: nextDate,
    status: 'pending',
    approvedDate: null,
    resolvedDate: null,
    source: destination === 'earth' ? 'vacation-earth' : 'vacation-luna',
    relatedEntityId: leader.id,
    rejectionConsequence: null,
  };
}

/** Called from taskSideEffects.ts on approval — marks the requesting
 * leader on-vacation with a fixed return date, no ship involved. */
export function dispatchVacation(crewLeaders: CrewLeader[], task: MorningMeetingTask, currentDate: string): CrewLeader[] {
  const leaderId = task.relatedEntityId;
  if (!leaderId) return crewLeaders;
  const vacationReturnDate = addWeeks(currentDate, VACATION_DURATION_WEEKS);
  return crewLeaders.map((l) =>
    l.id === leaderId ? { ...l, status: 'on-vacation' as const, vacationReturnDate } : l
  );
}

export interface VacationTickResult {
  crewLeaders: CrewLeader[];
  logEntries: StationLogEntry[];
}

/** Weekly tick: returns any on-vacation leader whose vacationReturnDate has
 * arrived back to 'active'. No ship, no docking-bay involvement at all —
 * space-station-fix-vacation-ships.md's "no fleet-capacity check needed for
 * this specific feature." */
export function advanceVacationingLeaders(crewLeaders: CrewLeader[], nextDate: string): VacationTickResult {
  const logEntries: StationLogEntry[] = [];

  const nextCrewLeaders = crewLeaders.map((leader): CrewLeader => {
    if (leader.status !== 'on-vacation' || !leader.vacationReturnDate) return leader;
    if (nextDate < leader.vacationReturnDate) return leader;

    logEntries.push({
      id: generateId(),
      date: nextDate,
      category: 'vacation',
      headline: `${leader.name} returns from vacation`,
      body: `${leader.name} is back on station and has resumed their duties.`,
      relatedEntityId: leader.id,
      imageId: null,
    });
    return { ...leader, status: 'active', vacationReturnDate: null };
  });

  return { crewLeaders: nextCrewLeaders, logEntries };
}
