// Earth/Luna vacation approvals — space-station-content-design.md Part
// 4.0. "Crew ... can periodically request vacation trips to Earth or Luna,
// surfaced at the morning meeting the same way any other approvable task
// is ... reuses the existing morning-meeting approve/reject machinery and
// the existing ship-dispatch/ETA system rather than needing anything new
// built underneath it." Per user decision: crew only (no tourists), and no
// mechanical payoff beyond the trip itself completing.
//
// CrewLeaderStatus already had an 'on-vacation' value (types/crew.ts) that
// nothing in the codebase ever set or read — this feature is what it was
// for. A vacationing leader's status flips to 'on-vacation' on approval
// (advanceCrewLeaderTenure already skips tenure accrual for any non-
// 'active' leader, so this "just works" with no further changes there) and
// back to 'active' when their transport returns.
//
// Each approval charters a brand-new Earth/Luna transport at its full
// economics.md section 4 price (ship types priced there but never given a
// gameplay function until now) rather than modeling fleet ownership/reuse
// — simplest reading of "dispatches an Earth transport ($280M)... for the
// trip," and this codebase has no ship-deletion path, so the ship remains
// docked (a permanent, if narratively incidental, fleet asset accruing the
// existing SHIP_WEEKLY_OPEX_DOCKED rate) after it returns.
import type { CrewLeader, MorningMeetingTask, Ship, StationLogEntry } from '../types';
import { generateId } from './id';
import { generateShipCallsign, formatShipDisplayName } from './shipNames';
import { CREW_ROLE_LABELS } from './roleLabels';
import { countDockedShips } from './dockingBay';

// "periodically" — not a specific rate in the doc. Comparable in cadence to
// the faction-event pacing constants (engine/factionEvents.ts, ~0.03-0.05).
const VACATION_REQUEST_CHANCE = 0.025;

// economics.md section 4.
export const EARTH_TRANSPORT_COST = 280_000_000;
export const LUNA_TRANSPORT_COST = 95_000_000;

// Round trip including the stay, tracked as one continuous ship.
// weeksUntilArrival countdown (the codebase's generic 'in-transit' status,
// not mining's multi-phase outbound/mining/inbound states, since a
// vacation is a single undifferentiated trip). Earth is physically nearer
// (LEO) but the pricier ship (atmospheric re-entry capable) reflects
// capability, not distance; Luna's transit is set to roughly match mining's
// existing Luna one-way loop duration for consistency.
const EARTH_TRIP_DURATION_WEEKS = 4;
const LUNA_TRIP_DURATION_WEEKS = 8;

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
  const cost = destination === 'earth' ? EARTH_TRANSPORT_COST : LUNA_TRANSPORT_COST;
  const destinationLabel = destination === 'earth' ? 'Earth' : 'Luna';

  return {
    id: generateId(),
    title: `Vacation request: ${leader.name}`,
    description: `${CREW_ROLE_LABELS[leader.role]} department head ${leader.name} has requested a vacation trip to ${destinationLabel}. Approving charters a ${destinationLabel} transport ($${cost.toLocaleString()}) and ${leader.name} is away from their post until it returns.`,
    cost,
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

export interface VacationDispatchResult {
  ships: Ship[];
  crewLeaders: CrewLeader[];
}

/** Called from taskSideEffects.ts on approval — creates and dispatches the
 * transport, and marks the requesting leader on-vacation. */
export function dispatchVacation(
  ships: Ship[],
  crewLeaders: CrewLeader[],
  task: MorningMeetingTask,
  currentDate: string
): VacationDispatchResult {
  const isEarth = task.source === 'vacation-earth';
  const leaderId = task.relatedEntityId;
  const nextIdInteger = ships.reduce((max, s) => Math.max(max, s.idInteger), 0) + 1;

  const ship: Ship = {
    id: generateId(),
    type: isEarth ? 'earth-transport' : 'luna-transport',
    status: 'in-transit',
    location: isEarth ? 'earth-transit' : 'luna-transit',
    weeksUntilArrival: isEarth ? EARTH_TRIP_DURATION_WEEKS : LUNA_TRIP_DURATION_WEEKS,
    assignedCrewLeaderId: leaderId,
    condition: 1,
    cargo: {},
    idInteger: nextIdInteger,
    callsign: generateShipCallsign(),
    commerceLoopsCompleted: 0,
    lifetimeValueDelivered: 0,
    firstLaunchDate: currentDate,
    estimatedCargoValue: null,
    actualCargoValue: null,
    fuelConsumedTotal: 0,
    age: 0,
  };

  const nextCrewLeaders = leaderId
    ? crewLeaders.map((l) => (l.id === leaderId ? { ...l, status: 'on-vacation' as const } : l))
    : crewLeaders;

  return { ships: [...ships, ship], crewLeaders: nextCrewLeaders };
}

export interface VacationTickResult {
  ships: Ship[];
  crewLeaders: CrewLeader[];
  logEntries: StationLogEntry[];
}

/** Weekly tick: counts down in-transit vacation ships, returning the
 * requesting leader to 'active' regardless of docking congestion (the
 * leader is "back" — space-station-addendum-docking-bay-capacity.md is
 * about ships waiting, not crew), and the ship to 'docked' if there's a
 * free bay slot, or 'waiting-to-dock' otherwise (shared pool — see
 * engine/dockingBay.ts). dockingBayCapacity defaults to Infinity for
 * callers that don't care about docking congestion. */
export function advanceVacationShips(
  ships: Ship[],
  crewLeaders: CrewLeader[],
  nextDate: string,
  dockingBayCapacity = Infinity
): VacationTickResult {
  const logEntries: StationLogEntry[] = [];
  let nextCrewLeaders = crewLeaders;
  let dockedCount = countDockedShips(ships);

  const nextShips = ships.map((ship): Ship => {
    if (ship.type !== 'earth-transport' && ship.type !== 'luna-transport') return ship;
    if (ship.status !== 'in-transit' || ship.weeksUntilArrival === null) return ship;

    const remaining = ship.weeksUntilArrival - 1;
    if (remaining > 0) return { ...ship, weeksUntilArrival: remaining };

    const destinationLabel = ship.type === 'earth-transport' ? 'Earth' : 'Luna';
    const displayName = formatShipDisplayName(ship.idInteger, ship.callsign);
    const leader = crewLeaders.find((l) => l.id === ship.assignedCrewLeaderId);
    if (leader) {
      nextCrewLeaders = nextCrewLeaders.map((l) => (l.id === leader.id ? { ...l, status: 'active' as const } : l));
      logEntries.push({
        id: generateId(),
        date: nextDate,
        category: 'vacation',
        headline: `${displayName} returns from ${destinationLabel}`,
        body: `${leader.name} is back on station after a vacation trip to ${destinationLabel}.`,
        relatedEntityId: ship.id,
        imageId: null,
      });
    }

    if (dockedCount < dockingBayCapacity) {
      dockedCount += 1;
      return { ...ship, status: 'docked', weeksUntilArrival: null, location: 'docking-bay' };
    }
    logEntries.push({
      id: generateId(),
      date: nextDate,
      category: 'vacation',
      headline: `${displayName} holding for a docking slot`,
      body: `${displayName} is back from ${destinationLabel} but the docking bay is at capacity — it's holding position nearby until a slot opens up.`,
      relatedEntityId: ship.id,
      imageId: null,
    });
    return { ...ship, status: 'waiting-to-dock', weeksUntilArrival: null, location: 'holding-pattern' };
  });

  return { ships: nextShips, crewLeaders: nextCrewLeaders, logEntries };
}
