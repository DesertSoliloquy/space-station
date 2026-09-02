// Phase 5 checkpoint: proves the full org chart is seeded (ring-tied +
// station-wide), a newly-completed ring grows the roster and staffs its
// pool automatically (the Phase 4/5 connection point), and the
// morning-meeting queue (generate/approve/reject/sort) behaves correctly.
// Runs against node:sqlite via nodeSqliteDriver.ts. Not part of the app bundle.
import { unlinkSync, existsSync } from 'node:fs';
import { openNodeSqliteDb } from '../data/sqlite/nodeSqliteDriver';
import { createNewGame } from '../engine/newGame';
import { runWeeklyTick } from '../engine/tick';
import { startRingConstruction, CONSTRUCTION_DURATION_WEEKS } from '../engine/ringConstruction';
import { STATION_WIDE_ROLES, RING_TYPICAL_HEADCOUNT } from '../engine/orgChart';
import { generateTestTask, approveTask, rejectTask, sortTaskQueue } from '../engine/morningMeeting';
import { growInventoryQuantity } from '../engine/inventory';
import { FOOD_WATER_ITEM_TYPE, FOOD_WATER_UNIT_PRICE } from '../engine/farming';
import { persistSaveGame, loadSaveGame } from '../data/saveGame';
import type { SaveGame } from '../types';

const DB_PATH = './scripts/.verify-phase5.sqlite';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    console.error(`FAIL: ${message}`);
    process.exitCode = 1;
    throw new Error(message);
  }
  console.log(`OK:   ${message}`);
}

async function main() {
  if (existsSync(DB_PATH)) unlinkSync(DB_PATH);

  console.log('--- Creating new game (moderate difficulty) ---');
  let save: SaveGame = createNewGame({
    stationName: 'Ithaca Station',
    stationDirectorName: 'Rivera',
    factionAffiliation: 'lunan',
    difficulty: 'moderate',
    gameStartDate: '2101-01-01',
  });

  assert(save.crewLeaders.length === 10, '3 ring-tied + 7 station-wide leaders exist at game start');
  for (const role of STATION_WIDE_ROLES) {
    assert(save.crewLeaders.some((l) => l.role === role), `station-wide leader exists for role "${role}"`);
  }
  const dockingPool = save.crewPools.find((p) => p.ringId === save.rings.find((r) => r.type === 'docking-bay')!.id);
  assert(dockingPool!.count === RING_TYPICAL_HEADCOUNT['docking-bay'], 'docking bay crew pool seeded with real headcount at game start');

  // space-station-fix-resource-consumption-farming.md — this test's own
  // focus (ring-completion crew-pool seeding) is unrelated to food/water,
  // but the 26-week unattended tick loop below is long enough that the
  // moderate difficulty's normal starting buffer (~13 weeks) would run out
  // partway through and start reducing crew pools — a real, intended
  // consequence for a player who genuinely let that happen, but not what
  // this test is checking. Top up well past what 26 weeks at this
  // station's population could consume, so that mechanic stays out of
  // this test's way.
  save = {
    ...save,
    stationInventory: growInventoryQuantity(save.stationInventory, FOOD_WATER_ITEM_TYPE, 100_000, FOOD_WATER_UNIT_PRICE, save.station.currentDate),
  };

  console.log('\n--- Building and completing a 4th ring (agriculture, slot 2) ---');
  const result = startRingConstruction(save, 2, 'agriculture');
  assert(result.error === null, 'construction starts successfully');
  save = result.save;
  const leaderCountBeforeCompletion = save.crewLeaders.length;

  for (let i = 0; i < CONSTRUCTION_DURATION_WEEKS; i++) {
    save = runWeeklyTick(save);
  }
  const newRing = save.rings.find((r) => r.slotIndex === 2)!;
  assert(newRing.status === 'active', 'the new ring completes construction');
  assert(save.crewLeaders.length === leaderCountBeforeCompletion + 1, 'exactly one new leader was added on completion');
  const newLeader = save.crewLeaders.find((l) => l.role === 'agriculture' && l.assignedRingId === newRing.id);
  assert(!!newLeader, 'the new leader is tied to the new ring and has the agriculture role');
  assert(newLeader!.tenureWeeks === 0, 'the new leader starts at zero tenure, not backdated');
  const newPool = save.crewPools.find((p) => p.ringId === newRing.id);
  assert(newPool!.count === RING_TYPICAL_HEADCOUNT.agriculture, "the new ring's crew pool is staffed with its real headcount");

  console.log('\n--- Morning meeting: generate, approve, reject ---');
  // The ring-construction ticks above now also run Phase 7b's faction-event
  // generation each week, so the queue may already hold real tasks by this
  // point — check relative/by-id, not an assumed-empty starting queue.
  const treasuryBeforeTasks = save.station.treasury;
  const tasksCountBefore = save.morningMeetingTasks.length;
  const taskA = generateTestTask(save.station.currentDate);
  save = { ...save, morningMeetingTasks: [...save.morningMeetingTasks, taskA] };
  assert(save.morningMeetingTasks.length === tasksCountBefore + 1, 'generated task appears in the queue');
  assert(taskA.cost > 0 && taskA.timeframeWeeks > 0, 'generated task has a real cost and timeframe');

  const approveResult = approveTask(save, taskA.id);
  assert(approveResult.error === null, 'approving a pending task succeeds');
  save = approveResult.save;
  assert(save.station.treasury === treasuryBeforeTasks - taskA.cost, 'treasury dropped by exactly the approved task cost');
  assert(save.morningMeetingTasks.find((t) => t.id === taskA.id)!.status === 'approved', 'task status becomes approved');

  const treasuryAfterApproval = save.station.treasury;
  const taskB = generateTestTask(save.station.currentDate);
  save = { ...save, morningMeetingTasks: [...save.morningMeetingTasks, taskB] };
  const rejectResult = rejectTask(save, taskB.id);
  assert(rejectResult.error === null, 'rejecting a pending task succeeds');
  save = rejectResult.save;
  assert(save.station.treasury === treasuryAfterApproval, 'treasury is unchanged after a rejection');
  assert(save.morningMeetingTasks.find((t) => t.id === taskB.id)!.status === 'rejected', 'task status becomes rejected');

  console.log('\n--- Sorting: shortest timeframe first ---');
  // Real Phase 7b tasks may already be pending in the queue by this point
  // (e.g. from the 26-week ring-construction ticks above), possibly with
  // their own 1-week timeframe and an earlier createdDate — so checking
  // that longTask/shortTask land in the correct order *relative to each
  // other* is the real invariant, not that shortTask is literally first
  // in the whole queue.
  const shortTask = { ...generateTestTask(save.station.currentDate), timeframeWeeks: 1 };
  const longTask = { ...generateTestTask(save.station.currentDate), timeframeWeeks: 2 };
  save = { ...save, morningMeetingTasks: [...save.morningMeetingTasks, longTask, shortTask] };
  const sorted = sortTaskQueue(save.morningMeetingTasks);
  const shortIndex = sorted.findIndex((t) => t.id === shortTask.id);
  const longIndex = sorted.findIndex((t) => t.id === longTask.id);
  assert(shortIndex < longIndex, 'the 1-week task sorts before the 2-week task');

  console.log('\n--- Persisting and reloading through SQLite ---');
  const db = await openNodeSqliteDb(DB_PATH);
  await persistSaveGame(db, save);
  const reloaded = await loadSaveGame(db);
  assert(reloaded !== null, 'reloaded save is not null');
  if (!reloaded) return;
  assert(reloaded.crewLeaders.length === save.crewLeaders.length, 'full leader roster round-trips');
  assert(reloaded.morningMeetingTasks.length === save.morningMeetingTasks.length, 'all morning meeting tasks round-trip');
  assert(
    reloaded.morningMeetingTasks.find((t) => t.id === taskA.id)!.status === 'approved',
    'approved task status round-trips'
  );

  console.log('\nAll Phase 5 checks passed.');
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
