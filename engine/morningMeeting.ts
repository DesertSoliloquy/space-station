// The morning-meeting task queue — space-station-content-design.md section
// 1.3 and space-station-phase5-crew.md. Real, varied task generation
// arrives with Phase 7/8's actual systems (crew morale events, patents,
// faction incidents); this phase only needs the queue mechanism itself
// (generate/approve/reject/sort) plus a debug generator to exercise it.
import type { BudgetLedgerEntry, MorningMeetingTask, SaveGame } from '../types';
import { generateId } from './id';
import { weeksBetween } from './gameDate';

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

export function approveTask(save: SaveGame, taskId: string): TaskDecisionResult {
  const task = save.morningMeetingTasks.find((t) => t.id === taskId);
  if (!task || task.status !== 'pending') {
    return { save, error: 'That task is no longer pending.' };
  }
  if (save.station.treasury < task.cost) {
    return { save, error: `Cannot afford this task (costs $${task.cost.toLocaleString()}).` };
  }

  const ledgerEntry: BudgetLedgerEntry = {
    id: generateId(),
    date: save.station.currentDate,
    category: 'morning-meeting-task',
    amount: task.cost,
    direction: 'expense',
    ringId: null,
  };

  return {
    error: null,
    save: {
      ...save,
      station: { ...save.station, treasury: save.station.treasury - task.cost },
      morningMeetingTasks: save.morningMeetingTasks.map((t) =>
        t.id === taskId ? { ...t, status: 'approved', approvedDate: save.station.currentDate } : t
      ),
      budgetLedger: [...save.budgetLedger, ledgerEntry],
    },
  };
}

export function rejectTask(save: SaveGame, taskId: string): TaskDecisionResult {
  const task = save.morningMeetingTasks.find((t) => t.id === taskId);
  if (!task || task.status !== 'pending') {
    return { save, error: 'That task is no longer pending.' };
  }
  return {
    error: null,
    save: {
      ...save,
      morningMeetingTasks: save.morningMeetingTasks.map((t) =>
        t.id === taskId ? { ...t, status: 'rejected', resolvedDate: save.station.currentDate } : t
      ),
    },
  };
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
