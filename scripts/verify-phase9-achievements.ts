// space-station-addendum-achievements.md — "Real system" scope: the
// Milestone entity (Phase 1 data model, never populated until now) plus
// its first real catalog entry, "Not Made on Earth." Runs against
// node:sqlite via nodeSqliteDriver.ts.
import { unlinkSync, existsSync } from 'node:fs';
import { openNodeSqliteDb } from '../data/sqlite/nodeSqliteDriver';
import { createNewGame } from '../engine/newGame';
import { runWeeklyTick } from '../engine/tick';
import { checkMilestones, MILESTONE_CATALOG } from '../engine/milestones';
import { buyEquipment } from '../engine/purchasing';
import { approveTask } from '../engine/morningMeeting';
import { persistSaveGame, loadSaveGame } from '../data/saveGame';
import type { SaveGame, MorningMeetingTask } from '../types';

const DB_PATH = './scripts/.verify-phase9-achievements.sqlite';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    console.error(`FAIL: ${message}`);
    process.exitCode = 1;
    throw new Error(message);
  }
  console.log(`OK:   ${message}`);
}

// space-station-addendum-megacorp-refusal.md — alien-pod purchases carry
// a rare (8%) refusal chance; this test is about milestone-unlock
// mechanics, not the refusal roll itself, so retry with the refusal flag
// cleared rather than letting an unlucky roll make an unrelated test
// flaky (10 retries drops failure odds to ~0.08^10, effectively zero).
function buyAlienPodIgnoringRefusal(save: SaveGame): ReturnType<typeof buyEquipment> {
  let attemptSave = save;
  for (let i = 0; i < 10; i++) {
    const result = buyEquipment(attemptSave, 'alien-energy-pod', 0, 1);
    if (result.error === null) return result;
    attemptSave = { ...attemptSave, station: { ...attemptSave.station, megacorpRefusalWeeksRemaining: 0 } };
  }
  return buyEquipment(attemptSave, 'alien-energy-pod', 0, 1);
}

async function main() {
  if (existsSync(DB_PATH)) unlinkSync(DB_PATH);

  console.log('--- New game: no milestones unlocked ---');
  let save: SaveGame = createNewGame({
    stationName: 'Achievement Test',
    stationDirectorName: 'Vance',
    factionAffiliation: 'earthling-us',
    difficulty: 'moderate',
    gameStartDate: '2101-01-01',
  });
  assert(save.milestones.length === 0, 'a fresh game has zero unlocked milestones');
  assert(MILESTONE_CATALOG.length === 1, 'the catalog currently has exactly the one addendum-specified achievement');
  assert(MILESTONE_CATALOG[0].id === 'not-made-on-earth', 'the catalog entry has the documented id');

  console.log('\n--- checkMilestones: no-op when nothing is newly true ---');
  const noopCheck = checkMilestones(save);
  assert(noopCheck.newlyUnlocked.length === 0, 'no milestone unlocks on a save with no alien pod owned');
  assert(noopCheck.save === save, 'the save reference is returned unchanged (no unnecessary copy) when nothing unlocks');

  console.log('\n--- buyEquipment: purchasing an alien energy pod unlocks it immediately ---');
  const treasuryForPod = { ...save, station: { ...save.station, treasury: 200_000_000 } };
  const buyResult = buyAlienPodIgnoringRefusal(treasuryForPod);
  assert(buyResult.error === null, 'buying an alien energy pod succeeds');
  assert(buyResult.newlyUnlocked.length === 1, 'buyEquipment surfaces exactly one newly-unlocked milestone');
  assert(buyResult.newlyUnlocked[0].id === 'not-made-on-earth', 'the newly-unlocked entry is Not Made on Earth');
  assert(
    buyResult.save.milestones.some((m) => m.id === 'not-made-on-earth'),
    'the milestone is persisted onto save.milestones immediately, in the same call'
  );
  const unlockedRow = buyResult.save.milestones.find((m) => m.id === 'not-made-on-earth')!;
  assert(unlockedRow.title === 'Not Made on Earth', 'the persisted title matches the catalog');
  assert(unlockedRow.unlockedDate === treasuryForPod.station.currentDate, 'unlockedDate matches the current game date');
  save = buyResult.save;

  console.log('\n--- A second purchase does not unlock it again or duplicate the row ---');
  const secondBuy = buyAlienPodIgnoringRefusal({ ...save, station: { ...save.station, treasury: 200_000_000 } });
  assert(secondBuy.error === null, 'buying a second pod succeeds');
  assert(secondBuy.newlyUnlocked.length === 0, 'no re-unlock on a second purchase of the same item');
  assert(
    secondBuy.save.milestones.filter((m) => m.id === 'not-made-on-earth').length === 1,
    'still exactly one milestone row, not duplicated'
  );

  console.log('\n--- Unrelated purchases never unlock it ---');
  const freshSave = createNewGame({
    stationName: 'Control',
    stationDirectorName: 'Osei',
    factionAffiliation: 'lunan',
    difficulty: 'moderate',
    gameStartDate: '2101-01-01',
  });
  const unrelatedBuy = buyEquipment({ ...freshSave, station: { ...freshSave.station, treasury: 50_000_000 } }, 'fuel-canister', 0, 1);
  assert(unrelatedBuy.error === null, 'buying an unrelated item succeeds');
  assert(unrelatedBuy.newlyUnlocked.length === 0, 'buying fuel canisters does not unlock Not Made on Earth');

  console.log('\n--- Weekly-tick safety net: a Foundling-granted pod (no purchase) unlocks it within one tick ---');
  const foundlingTask: MorningMeetingTask = {
    id: 'foundling-test-task',
    title: 'The Foundling',
    description: 'test',
    cost: 0,
    timeframeWeeks: 1,
    createdDate: freshSave.station.currentDate,
    status: 'pending',
    approvedDate: null,
    resolvedDate: null,
    source: 'prospecting-foundling',
    relatedEntityId: null,
    rejectionConsequence: null,
  };
  const gameWithFoundlingTask: SaveGame = { ...freshSave, morningMeetingTasks: [foundlingTask] };
  const approveResult = approveTask(gameWithFoundlingTask, foundlingTask.id);
  assert(approveResult.error === null, 'approving the Foundling task succeeds');
  assert(
    !approveResult.save.milestones.some((m) => m.id === 'not-made-on-earth'),
    "approveTask's own side-effect path (outside buyEquipment) does not unlock it immediately — that's the weekly tick's job"
  );
  const tickedSave = runWeeklyTick(approveResult.save);
  assert(
    tickedSave.milestones.some((m) => m.id === 'not-made-on-earth'),
    'the very next weekly tick catches the Foundling-granted pod via its own checkMilestones() safety net'
  );

  console.log('\n--- Persisting and reloading through SQLite ---');
  const db = await openNodeSqliteDb(DB_PATH);
  await persistSaveGame(db, save);
  const reloaded = await loadSaveGame(db);
  assert(reloaded !== null, 'reloaded save is not null');
  if (!reloaded) return;
  assert(reloaded.milestones.length === save.milestones.length, 'all milestones round-trip through SQLite');
  const reloadedMilestone = reloaded.milestones.find((m) => m.id === 'not-made-on-earth');
  assert(!!reloadedMilestone, 'the Not Made on Earth milestone round-trips');
  assert(reloadedMilestone!.title === 'Not Made on Earth', 'title round-trips');
  assert(reloadedMilestone!.flavorText.includes('Megacorp'), 'flavorText round-trips');
  assert(reloadedMilestone!.unlockedDate === unlockedRow.unlockedDate, 'unlockedDate round-trips');
  assert(reloadedMilestone!.triggerCondition.length > 0, 'triggerCondition round-trips as a non-empty string');

  console.log('\nAll Phase 9 achievements checks passed.');
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
