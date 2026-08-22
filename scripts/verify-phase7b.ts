// Phase 7b checkpoint: real faction events and factions — Megacorp,
// Pirates/Smugglers, Belter/Asteroid Collective, Martian Colonial
// Authority (Hard-only interference + all-difficulty craft seizure),
// Science & Education patents, the neighbor-station refugee event, and
// the financial disclosures screen's data. Runs against node:sqlite via
// nodeSqliteDriver.ts.
//
// Testing note: forcing Math.random to a constant to guarantee a roll
// succeeds also breaks engine/id.ts's generateId() — every hex digit it
// draws comes from the same forced value, so every id generated under a
// constant mock is identical, which corrupts any array holding more than
// one such entity. Generation-variety is checked with real (unmocked)
// ticks instead; resolution mechanics (approve/reject side effects) are
// tested against hand-built fixtures with distinct ids, not generated
// content, so they need no mocking at all.
import { unlinkSync, existsSync } from 'node:fs';
import { openNodeSqliteDb } from '../data/sqlite/nodeSqliteDriver';
import { createNewGame } from '../engine/newGame';
import { runWeeklyTick } from '../engine/tick';
import { approveTask, rejectTask } from '../engine/morningMeeting';
import {
  resolveNeighborStationFailure,
  computeActiveBeltYieldReductionPercent,
  advanceMiningIncidents,
  advanceRefugeeGroups,
  rollMiningCraftSeizure,
  rollNeighborStationFailure,
} from '../engine/factionEvents';
import { computeWeeklyPatentRoyalty } from '../engine/patents';
import { persistSaveGame, loadSaveGame } from '../data/saveGame';
import type {
  SaveGame,
  MorningMeetingTask,
  MorningMeetingTaskSource,
  Patent,
  MiningIncident,
  RefugeeGroup,
} from '../types';

const DB_PATH = './scripts/.verify-phase7b.sqlite';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    console.error(`FAIL: ${message}`);
    process.exitCode = 1;
    throw new Error(message);
  }
  console.log(`OK:   ${message}`);
}

function fixtureTask(overrides: Partial<MorningMeetingTask> & Pick<MorningMeetingTask, 'source' | 'cost'>): MorningMeetingTask {
  return {
    id: `task-${overrides.source}-${Math.random().toString(36).slice(2)}`,
    title: 'Test task',
    description: 'Test task description',
    timeframeWeeks: 1,
    createdDate: '2101-02-01',
    status: 'pending',
    approvedDate: null,
    resolvedDate: null,
    relatedEntityId: null,
    rejectionConsequence: null,
    ...overrides,
  };
}

async function main() {
  if (existsSync(DB_PATH)) unlinkSync(DB_PATH);

  console.log('--- Creating new game (hard difficulty, so Martian Hard-only events are eligible) ---');
  let save: SaveGame = createNewGame({
    stationName: 'Ithaca Station',
    stationDirectorName: 'Rivera',
    factionAffiliation: 'lunan',
    difficulty: 'hard',
    gameStartDate: '2101-01-01',
  });
  assert(save.station.reputationGlobal === 50, 'reputation starts at the documented baseline');

  console.log('\n--- Financial disclosures data ---');
  const player = save.factions.find((f) => f.name === 'lunan')!;
  assert(player.publishedTreasury === null, "the player's own faction has no published figures (real numbers used instead)");
  const rival = save.factions.find((f) => f.name === 'megacorp')!;
  assert(rival.publishedTreasury !== null && rival.publishedTreasury > 0, 'a rival faction has a real published treasury figure');
  assert(rival.publishedWeeklyIncome !== null && rival.publishedWeeklyIncome > 0, 'a rival faction has a real published weekly income figure');

  console.log('\n--- Generation variety over real (unmocked) ticks ---');
  const sourcesSeen = new Set<MorningMeetingTaskSource>();
  for (let i = 0; i < 200; i++) {
    save = runWeeklyTick(save);
    for (const task of save.morningMeetingTasks) sourcesSeen.add(task.source);
  }
  console.log(`Task sources seen after 200 ticks: ${[...sourcesSeen].sort().join(', ')}`);
  const expectedSources: MorningMeetingTaskSource[] = [
    'megacorp-help',
    'megacorp-hindrance',
    'pirate-theft',
    'pirate-black-market',
    'belter-friction',
    'martian-mining-interference',
    'science-patent',
  ];
  for (const source of expectedSources) {
    assert(sourcesSeen.has(source), `at least one "${source}" task was generated over 200 ticks`);
  }
  assert(sourcesSeen.size >= 6, 'a genuine mix of task sources appeared, not just one or two');

  // The fixture-based mechanic tests below are isolated unit checks, not
  // meant to depend on wherever treasury ended up after 200 real ticks of
  // hard-mode economics (which could easily be too low to afford a
  // positive-cost fixture, correctly blocking approval and failing these
  // tests for the wrong reason). Reset it to a comfortable baseline first.
  save = { ...save, station: { ...save.station, treasury: 5_000_000_000 } };

  console.log('\n--- Approving megacorp-help grants money (negative cost); rejecting is free ---');
  const helpTask = fixtureTask({ source: 'megacorp-help', cost: -2_000_000, title: 'Megacorp windfall' });
  let s: SaveGame = { ...save, morningMeetingTasks: [...save.morningMeetingTasks, helpTask] };
  const treasuryBeforeHelp = s.station.treasury;
  const helpResult = approveTask(s, helpTask.id);
  assert(helpResult.error === null, 'approving a negative-cost task succeeds');
  assert(helpResult.save.station.treasury === treasuryBeforeHelp + 2_000_000, 'treasury increased by the grant amount');
  const helpLedgerEntry = helpResult.save.budgetLedger.find((e) => e.category === 'morning-meeting-task' && e.date === s.station.currentDate);
  assert(!!helpLedgerEntry && helpLedgerEntry.direction === 'income', 'the grant is recorded as income, not expense');

  console.log('\n--- Approving megacorp-hindrance costs money ---');
  const hindranceTask = fixtureTask({ source: 'megacorp-hindrance', cost: 3_000_000, title: 'Megacorp hindrance' });
  s = { ...save, morningMeetingTasks: [...save.morningMeetingTasks, hindranceTask] };
  const treasuryBeforeHindrance = s.station.treasury;
  const hindranceResult = approveTask(s, hindranceTask.id);
  assert(hindranceResult.error === null, 'approving the hindrance task succeeds');
  assert(hindranceResult.save.station.treasury === treasuryBeforeHindrance - 3_000_000, 'treasury decreased by the hindrance cost');

  console.log('\n--- Rejecting pirate-theft applies the loss; approving avoids it ---');
  const theftTask = fixtureTask({
    source: 'pirate-theft',
    cost: 1_000_000,
    rejectionConsequence: { treasuryDelta: -2_500_000, description: 'Pirates made off with supplies.' },
  });
  s = { ...save, morningMeetingTasks: [...save.morningMeetingTasks, theftTask] };
  const treasuryBeforeTheftReject = s.station.treasury;
  const theftRejectResult = rejectTask(s, theftTask.id);
  assert(theftRejectResult.error === null, 'rejecting the theft task succeeds');
  assert(
    theftRejectResult.save.station.treasury === treasuryBeforeTheftReject - 2_500_000,
    'treasury dropped by the theft loss after declining'
  );
  const theftApproveResult = approveTask(s, theftTask.id);
  assert(
    theftApproveResult.save.station.treasury === treasuryBeforeTheftReject - 1_000_000,
    'approving instead only costs the (smaller) security fee, no loss applied'
  );

  console.log('\n--- Approving pirate-black-market adds real inventory ---');
  const blackMarketTask = fixtureTask({ source: 'pirate-black-market', cost: 1_500_000 });
  s = { ...save, morningMeetingTasks: [...save.morningMeetingTasks, blackMarketTask] };
  const inventoryCountBefore = s.stationInventory.length;
  const blackMarketResult = approveTask(s, blackMarketTask.id);
  assert(blackMarketResult.error === null, 'approving the black-market task succeeds');
  assert(blackMarketResult.save.stationInventory.length === inventoryCountBefore + 1, 'a black-market goods item was added to inventory');
  const blackMarketItem = blackMarketResult.save.stationInventory.find((i) => i.itemType === 'black-market-goods')!;
  assert(blackMarketItem.condition < 1, 'black-market goods have reduced condition, reflecting uncertain quality');

  console.log('\n--- Approving martian-mining-interference resolves the linked incident early ---');
  const interferenceIncident: MiningIncident = {
    id: 'incident-interference-1',
    triggerDate: s.station.currentDate,
    sourceFactionId: save.factions.find((f) => f.name === 'martian-colonial-authority')!.id,
    craftLost: 0,
    craftValueLost: 0,
    cautionPeriodWeeks: 8,
    yieldReductionPercent: 20,
    resolvedDate: null,
  };
  const interferenceTask = fixtureTask({
    source: 'martian-mining-interference',
    cost: 5_000_000,
    relatedEntityId: interferenceIncident.id,
  });
  s = {
    ...save,
    // Isolated to just this fixture — the 200-tick variety loop above may
    // have already generated other real incidents that are still active,
    // which would otherwise pollute the "yield restored" assertion below.
    miningIncidents: [interferenceIncident],
    morningMeetingTasks: [...save.morningMeetingTasks, interferenceTask],
  };
  assert(computeActiveBeltYieldReductionPercent(s.miningIncidents) >= 20, 'the interference incident is active before resolution');
  const interferenceResult = approveTask(s, interferenceTask.id);
  assert(interferenceResult.error === null, 'approving the mining-interference task succeeds');
  const resolvedIncident = interferenceResult.save.miningIncidents.find((inc) => inc.id === interferenceIncident.id)!;
  assert(resolvedIncident.resolvedDate === s.station.currentDate, 'the incident was resolved early on approval');
  assert(
    computeActiveBeltYieldReductionPercent(interferenceResult.save.miningIncidents) === 0,
    'belt yield is no longer reduced once the incident is resolved'
  );

  console.log('\n--- Science patent: approve starts royalty accrual; interference delays it ---');
  const patent: Patent = {
    id: 'patent-1',
    discoveredDate: s.station.currentDate,
    status: 'pending',
    researchCost: 4_000_000,
    weeklyRoyalty: 300_000,
    approvedDate: null,
    royaltyStartDate: null,
    interferenceDelayWeeks: 0,
  };
  const patentTask = fixtureTask({ source: 'science-patent', cost: patent.researchCost, relatedEntityId: patent.id });
  s = { ...save, patents: [...save.patents, patent], morningMeetingTasks: [...save.morningMeetingTasks, patentTask] };
  const patentApproveResult = approveTask(s, patentTask.id);
  assert(patentApproveResult.error === null, 'approving the patent task succeeds');
  const approvedPatent = patentApproveResult.save.patents.find((p) => p.id === patent.id)!;
  assert(approvedPatent.status === 'approved', 'the patent is now approved');
  assert(approvedPatent.royaltyStartDate === s.station.currentDate, 'royalty start date is set with no delay');
  assert(
    computeWeeklyPatentRoyalty(patentApproveResult.save.patents, s.station.currentDate) === patent.weeklyRoyalty,
    'royalty accrues starting on (inclusive of) royaltyStartDate itself'
  );
  const dayBeforeStart = '2101-01-01';
  assert(
    computeWeeklyPatentRoyalty(patentApproveResult.save.patents, dayBeforeStart) === 0,
    'royalty does not accrue before royaltyStartDate'
  );

  console.log('\n--- Rejecting a science patent leaves it rejected, no royalty ever ---');
  const patentReject: Patent = { ...patent, id: 'patent-2' };
  const patentRejectTask = fixtureTask({ source: 'science-patent', cost: patentReject.researchCost, relatedEntityId: patentReject.id });
  s = { ...save, patents: [...save.patents, patentReject], morningMeetingTasks: [...save.morningMeetingTasks, patentRejectTask] };
  const patentRejectResult = rejectTask(s, patentRejectTask.id);
  assert(patentRejectResult.error === null, 'rejecting the patent task succeeds');
  const rejectedPatent = patentRejectResult.save.patents.find((p) => p.id === patentReject.id)!;
  assert(rejectedPatent.status === 'rejected', 'the patent is marked rejected');

  console.log('\n--- Mining incidents auto-resolve when their natural caution period ends ---');
  const hindranceIncident: MiningIncident = {
    id: 'incident-natural-1',
    triggerDate: '2101-01-01',
    sourceFactionId: save.factions.find((f) => f.name === 'martian-colonial-authority')!.id,
    craftLost: 0,
    craftValueLost: 0,
    cautionPeriodWeeks: 4,
    yieldReductionPercent: 20,
    resolvedDate: null,
  };
  const beforeNaturalEnd = advanceMiningIncidents([hindranceIncident], '2101-01-22'); // 3 weeks later
  assert(beforeNaturalEnd.incidents[0].resolvedDate === null, 'the incident is still active before its caution period ends');
  const afterNaturalEnd = advanceMiningIncidents([hindranceIncident], '2101-01-29'); // exactly 4 weeks later
  assert(afterNaturalEnd.incidents[0].resolvedDate === '2101-01-29', 'the incident auto-resolves once its caution period elapses');
  assert(
    afterNaturalEnd.logEntries.some((e) => e.body.toLowerCase().includes('resumed')),
    'a resumed-capacity log entry was emitted for the naturally-resolved hindrance'
  );
  const seizureIncidentFixture: MiningIncident = { ...hindranceIncident, id: 'incident-natural-2', craftLost: 1, craftValueLost: 120_000_000 };
  const seizureNaturalEnd = advanceMiningIncidents([seizureIncidentFixture], '2101-01-29');
  assert(
    seizureNaturalEnd.logEntries.length === 0,
    "a seizure incident's resumed notice is not duplicated here — it comes from its own pre-scheduled followup instead"
  );

  console.log('\n--- Mining craft seizure: generation shape and effects ---');
  // Guarantee eligibility (at least one docked mining ship) rather than
  // relying on wherever the 200-tick variety loop's fleet happened to
  // land — the whole fleet could organically be mid-transit at that
  // exact moment, which would make the roll legitimately return null for
  // reasons unrelated to what this test is checking.
  const seizureTestSave: SaveGame = {
    ...save,
    ships: [
      ...save.ships,
      { ...save.ships.find((sh) => sh.type === 'luna-mining-craft' || sh.type === 'belt-mining-craft')!, id: 'seizure-test-ship', status: 'docked' },
    ],
  };
  const seizureRoll = (() => {
    const original = Math.random;
    Math.random = () => 0; // force this single, isolated roll to succeed
    try {
      return rollMiningCraftSeizure(seizureTestSave, '2101-06-01');
    } finally {
      Math.random = original;
    }
  })();
  assert(!!seizureRoll, 'forcing the roll produces a seizure result given docked mining ships exist');
  if (seizureRoll) {
    // Count newly-lost ships only — the 200-tick variety loop above may
    // have already produced other real seizures whose ships are already
    // 'lost', which would inflate a simple total-lost-count comparison.
    const lostBefore = seizureTestSave.ships.filter((sh) => sh.status === 'lost').length;
    const lostAfter = seizureRoll.ships.filter((sh) => sh.status === 'lost').length;
    assert(seizureRoll.incident.craftValueLost === seizureRoll.incident.craftLost * 120_000_000, 'craftValueLost matches $120M/craft');
    assert(lostAfter - lostBefore === seizureRoll.incident.craftLost, 'exactly the seized number of ships are newly marked lost');
    assert(seizureRoll.logEntry.category === 'faction-event', 'the seizure news item is a faction-event log entry');
    assert(seizureRoll.followup.relatedEntityId === seizureRoll.incident.id, "the followup links back to the incident (Phase 7a's paired mechanism)");
  }

  console.log('\n--- Neighbor-station refugee event: generation, funding, and consequences ---');
  const refugeeRoll = (() => {
    const original = Math.random;
    Math.random = () => 0;
    try {
      return rollNeighborStationFailure('2101-06-01');
    } finally {
      Math.random = original;
    }
  })();
  assert(!!refugeeRoll, 'forcing the roll produces a refugee event');
  s = { ...save, events: [...save.events, refugeeRoll!] };
  const fundChoice = refugeeRoll!.choices.find((c) => c.id === 'fund')!;
  const declineChoice = refugeeRoll!.choices.find((c) => c.id === 'decline')!;
  assert(!!fundChoice && fundChoice.cost !== null && fundChoice.cost > 0, 'the fund choice has a real cost');

  const treasuryBeforeFund = s.station.treasury;
  const reputationBeforeFund = s.station.reputationGlobal;
  const fundResult = resolveNeighborStationFailure(s, refugeeRoll!.id, 'fund');
  assert(fundResult.error === null, 'funding the evacuation succeeds');
  assert(fundResult.save.station.treasury === treasuryBeforeFund - fundChoice.cost!, 'treasury dropped by exactly the funding cost');
  assert(fundResult.save.station.reputationGlobal > reputationBeforeFund, 'reputation rose after funding');
  assert(fundResult.save.refugeeGroups.length === 1, 'a refugee group was created');
  assert(fundResult.save.refugeeGroups[0].headcount > 0, 'the refugee group has a real headcount');

  const declineResult = resolveNeighborStationFailure(s, refugeeRoll!.id, 'decline');
  assert(declineResult.error === null, 'declining succeeds');
  assert(declineResult.save.station.treasury === s.station.treasury, 'declining costs nothing');
  assert(declineResult.save.station.reputationGlobal < reputationBeforeFund, 'reputation fell after declining');
  assert(declineResult.save.refugeeGroups.length === 0, 'no refugee group is created on decline');

  console.log('\n--- Refugees gradually join crew and accrue reimbursement ---');
  const habitationRingId = save.rings.find((r) => r.type === 'habitation-medical')!.id;
  const refugeeGroupFixture: RefugeeGroup = {
    id: 'refugee-group-1',
    arrivedDate: '2101-06-01',
    headcount: 40,
    totalFundingCost: 16_000_000,
    reimbursedSoFar: 0,
    weeklyReimbursement: 16_000_000 / 30,
    reimbursementWeeksRemaining: 30,
    crewJoinedSoFar: 0,
  };
  const refugeeTick = advanceRefugeeGroups([refugeeGroupFixture], save.crewPools, habitationRingId, '2101-06-08');
  assert(refugeeTick.reimbursementIncome === refugeeGroupFixture.weeklyReimbursement, 'weekly reimbursement income matches the group\'s rate');
  assert(refugeeTick.refugeeGroups[0].crewJoinedSoFar > 0, 'some refugees joined crew this tick');
  const habitationPoolBefore = save.crewPools.find((p) => p.ringId === habitationRingId)!.count;
  const habitationPoolAfter = refugeeTick.crewPools.find((p) => p.ringId === habitationRingId)!.count;
  assert(habitationPoolAfter === habitationPoolBefore + refugeeTick.refugeeGroups[0].crewJoinedSoFar, 'the habitation-medical pool count increased by the joining amount');
  assert(refugeeTick.crewSourceEvents.some((e) => e.type === 'immigration-hire'), 'an immigration-hire crew source event was logged');

  console.log('\n--- Persisting and reloading through SQLite ---');
  const finalSave: SaveGame = {
    ...save,
    patents: [patent, patentReject],
    refugeeGroups: [refugeeGroupFixture],
    morningMeetingTasks: [...save.morningMeetingTasks, theftTask],
  };
  const db = await openNodeSqliteDb(DB_PATH);
  await persistSaveGame(db, finalSave);
  const reloaded = await loadSaveGame(db);
  assert(reloaded !== null, 'reloaded save is not null');
  if (!reloaded) return;
  assert(reloaded.patents.length === finalSave.patents.length, 'all patents round-trip through SQLite');
  assert(reloaded.refugeeGroups.length === finalSave.refugeeGroups.length, 'all refugee groups round-trip');
  assert(
    reloaded.morningMeetingTasks.every((t) => typeof t.source === 'string'),
    'every reloaded task has a source'
  );
  const reloadedTheftTask = reloaded.morningMeetingTasks.find((t) => t.id === theftTask.id);
  assert(!!reloadedTheftTask?.rejectionConsequence, "the theft task's rejectionConsequence round-trips");
  const reloadedFaction = reloaded.factions.find((f) => f.name === 'megacorp')!;
  assert(reloadedFaction.publishedTreasury === rival.publishedTreasury, 'published faction financials round-trip');

  console.log('\nAll Phase 7b checks passed.');
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
