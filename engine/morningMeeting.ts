// The morning-meeting task queue — space-station-content-design.md section
// 1.3 and space-station-phase5-crew.md. Real, varied task generation
// arrives with Phase 7b's actual systems (crew morale events, patents,
// faction incidents) via engine/factionEvents.ts and engine/patents.ts;
// this module is just the generic queue mechanism itself
// (generate/approve/reject/sort), plus a debug generator to exercise it.
import type { BudgetLedgerEntry, MorningMeetingTask, SaveGame } from '../types';
import { generateId } from './id';
import { weeksBetween } from './gameDate';
import { applyTaskApprovalSideEffects, applyTaskRejectionSideEffects } from './taskSideEffects';

const TEST_TASK_MIN_COST = 500_000;
const TEST_TASK_MAX_COST = 2_000_000;

export function generateTestTask(currentDate: string): MorningMeetingTask {
  const cost = TEST_TASK_MIN_COST + Math.floor(Math.random() * (TEST_TASK_MAX_COST - TEST_TASK_MIN_COST));
  const timeframeWeeks = Math.random() < 0.5 ? 1 : 2;
  return {
    id: generateId(),
    title: 'Routine ring maintenance',
    description: 'A department head requests approval for routine upkeep work.',
    cost,
    timeframeWeeks,
    createdDate: currentDate,
    status: 'pending',
    approvedDate: null,
    resolvedDate: null,
    source: 'debug',
    relatedEntityId: null,
    rejectionConsequence: null,
  };
}

/** Pending tasks only, sorted shortest-duration-first per content-design.md section 1.3. */
export function sortTaskQueue(tasks: MorningMeetingTask[]): MorningMeetingTask[] {
  return tasks
    .filter((t) => t.status === 'pending')
    .slice()
    .sort((a, b) => a.timeframeWeeks - b.timeframeWeeks || a.createdDate.localeCompare(b.createdDate));
}

export interface TaskDecisionResult {
  save: SaveGame;
  error: string | null;
}

/** cost may be negative (Megacorp help, etc.) — approving then grants
 * money rather than spending it, so the affordability check only applies
 * to real expenses. */
export function approveTask(save: SaveGame, taskId: string): TaskDecisionResult {
  const task = save.morningMeetingTasks.find((t) => t.id === taskId);
  if (!task || task.status !== 'pending') {
    return { save, error: 'That task is no longer pending.' };
  }
  if (task.cost > 0 && save.station.treasury < task.cost) {
    return { save, error: `Cannot afford this task (costs $${task.cost.toLocaleString()}).` };
  }

  const ledgerEntry: BudgetLedgerEntry = {
    id: generateId(),
    date: save.station.currentDate,
    category: 'morning-meeting-task',
    amount: Math.abs(task.cost),
    direction: task.cost >= 0 ? 'expense' : 'income',
    ringId: null,
  };

  const approvedTask: MorningMeetingTask = { ...task, status: 'approved', approvedDate: save.station.currentDate };
  let nextSave: SaveGame = {
    ...save,
    station: { ...save.station, treasury: save.station.treasury - task.cost },
    morningMeetingTasks: save.morningMeetingTasks.map((t) => (t.id === taskId ? approvedTask : t)),
    budgetLedger: [...save.budgetLedger, ledgerEntry],
  };
  nextSave = applyTaskApprovalSideEffects(nextSave, approvedTask);

  return { error: null, save: nextSave };
}

/** Rejecting is free by default, but some tasks (pirate theft, Belter
 * friction) carry a real cost to declining — task.rejectionConsequence. */
export function rejectTask(save: SaveGame, taskId: string): TaskDecisionResult {
  const task = save.morningMeetingTasks.find((t) => t.id === taskId);
  if (!task || task.status !== 'pending') {
    return { save, error: 'That task is no longer pending.' };
  }

  const rejectedTask: MorningMeetingTask = { ...task, status: 'rejected', resolvedDate: save.station.currentDate };
  const ledgerEntries: BudgetLedgerEntry[] = [];
  let nextTreasury = save.station.treasury;
  if (task.rejectionConsequence) {
    nextTreasury += task.rejectionConsequence.treasuryDelta;
    ledgerEntries.push({
      id: generateId(),
      date: save.station.currentDate,
      category: 'declined-event-consequence',
      amount: Math.abs(task.rejectionConsequence.treasuryDelta),
      direction: task.rejectionConsequence.treasuryDelta >= 0 ? 'income' : 'expense',
      ringId: null,
    });
  }

  let nextSave: SaveGame = {
    ...save,
    station: { ...save.station, treasury: nextTreasury },
    morningMeetingTasks: save.morningMeetingTasks.map((t) => (t.id === taskId ? rejectedTask : t)),
    budgetLedger: [...save.budgetLedger, ...ledgerEntries],
  };
  nextSave = applyTaskRejectionSideEffects(nextSave, rejectedTask);

  return { error: null, save: nextSave };
}

/** Marks approved tasks as completed once their timeframe has elapsed.
 * Called from the weekly tick, per the phase 5 spec's "tie this into the
 * existing tick engine so the queue is checked each time a week advances." */
export function advanceMorningMeetingQueue(tasks: MorningMeetingTask[], currentDate: string): MorningMeetingTask[] {
  return tasks.map((task) => {
    if (task.status !== 'approved' || !task.approvedDate) return task;
    const weeksSinceApproval = weeksBetween(task.approvedDate, currentDate);
    if (weeksSinceApproval < task.timeframeWeeks) return task;
    return { ...task, status: 'completed', resolvedDate: currentDate };
  });
}
