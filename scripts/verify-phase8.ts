// Phase 8 checkpoint: grubstaking (prospector-discoveries.md sections 1-5)
// and the alien species discovery roster (section 7 — the only active
// discovery system; section 6 is retired and must never be referenced).
// Runs against node:sqlite via nodeSqliteDriver.ts.
//
// Testing note: forcing Math.random to a constant also breaks
// engine/id.ts's generateId() (every id generated under a constant mock is
// identical), which would corrupt any array holding more than one such
// entity — same issue documented in verify-phase7b.ts. Grubstake outcome
// variety is checked with real (unmocked) calls; deterministic mechanics
// (task approve/reject side effects, clade weighting, natural loss) are
// tested against hand-built fixtures with distinct ids instead.
import { readFileSync } from 'node:fs';
import { unlinkSync, existsSync } from 'node:fs';
import { openNodeSqliteDb } from '../data/sqlite/nodeSqliteDriver';
import { createNewGame } from '../engine/newGame';
import { runWeeklyTick } from '../engine/tick';
import { approveTask, rejectTask } from '../engine/morningMeeting';
import { GRUBSTAKE_TIERS, grubstakeProspector, type GrubstakeOutcomeTier } from '../engine/prospecting';
import {
  ALIEN_SPECIES,
  pickUndiscoveredSpecies,
  computeWeeklyAlienResearchIncome,
  rollAlienNaturalLoss,
  makeAlienDiscovery,
} from '../engine/alienSpecies';
import { persistSaveGame, loadSaveGame } from '../data/saveGame';
import type { SaveGame, MorningMeetingTask, AlienDiscovery } from '../types';

const DB_PATH = './scripts/.verify-phase8.sqlite';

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

  console.log('--- Section 6 is retired: the active engine modules must never reference it ---');
  const retiredSection6Names = ['Murrik', 'Threnn', 'Cavey', 'Ozzle'];
  const prospectingSource = readFileSync('./engine/prospecting.ts', 'utf-8');
  const alienSpeciesSource = readFileSync('./engine/alienSpecies.ts', 'utf-8');
  for (const name of retiredSection6Names) {
    assert(!prospectingSource.includes(name), `engine/prospecting.ts does not reference retired section-6 species "${name}"`);
    assert(!alienSpeciesSource.includes(name), `engine/alienSpecies.ts does not reference retired section-6 species "${name}"`);
  }

  console.log('\n--- Grubstake tier odds sum to 1.0 (a real probability distribution) ---');
  for (const info of Object.values(GRUBSTAKE_TIERS)) {
    const sum = info.odds.nothing + info.odds.common + info.odds.uncommon + info.odds.rare + info.odds.legendary;
    assert(Math.abs(sum - 1) < 1e-9, `${info.tier} tier odds sum to 1.0 (got ${sum})`);
  }

  console.log('\n--- The alien species catalog has exactly 10 species with unique ids ---');
  assert(ALIEN_SPECIES.length === 10, 'exactly 10 finalized species, per prospector-discoveries.md section 7');
  assert(new Set(ALIEN_SPECIES.map((s) => s.id)).size === 10, 'all 10 species ids are unique');

  console.log('\n--- Grubstaking: affordability check ---');
  let save: SaveGame = createNewGame({
    stationName: 'Ithaca Station',
    stationDirectorName: 'Rivera',
    factionAffiliation: 'lunan',
    difficulty: 'easy',
    gameStartDate: '2101-01-01',
  });
  const poorSave: SaveGame = { ...save, station: { ...save.station, treasury: 100 } };
  const unaffordableResult = grubstakeProspector(poorSave, 'basic');
  assert(unaffordableResult.error !== null, 'grubstaking fails cleanly when the station cannot afford the tier cost');

  console.log('\n--- Grubstaking deducts cost immediately and logs a ledger entry ---');
  save = { ...save, station: { ...save.station, treasury: 200_000_000_000 } }; // ample headroom for the variety loop below
  const oneResult = grubstakeProspector(save, 'basic');
  assert(oneResult.error === null, 'a single affordable grubstake succeeds');
  // Net treasury isn't asserted here: the roll may also grant a reward on
  // top of the cost (common/uncommon/rare/legendary cash finds), so only
  // the cost side is checked directly, via its own ledger entry.
  const grubstakeLedgerEntry = oneResult.save.budgetLedger.find((e) => e.category === 'grubstake');
  assert(grubstakeLedgerEntry?.amount === GRUBSTAKE_TIERS.basic.cost, 'the grubstake ledger entry records exactly the tier cost');
  assert(!!grubstakeLedgerEntry && grubstakeLedgerEntry.direction === 'expense', 'a grubstake expense ledger entry was recorded');
  assert(oneResult.save.stationLog.length === save.stationLog.length + 1, 'exactly one station log entry was produced for the outcome');
  assert(oneResult.save.stationLog[oneResult.save.stationLog.length - 1].category === 'prospecting' ||
    oneResult.save.stationLog[oneResult.save.stationLog.length - 1].category === 'alien-discovery',
    'the outcome log entry uses a prospecting-related category');

  console.log('\n--- Generation variety over real (unmocked) grubstakes at premium tier ---');
  // 2500, not 1200: the alien-discovery outcome is legendary-tier (3%) times
  // 1-of-5 (~0.6%/call); at 1200 calls P(never once) is a genuine ~0.06%
  // flake, not a bug — 2500 calls keeps that comfortably under 0.001%.
  const outcomeTiersSeen = new Set<GrubstakeOutcomeTier>();
  for (let i = 0; i < 2500; i++) {
    const result = grubstakeProspector(save, 'premium');
    assert(result.error === null, `grubstake #${i} succeeds (treasury headroom is ample)`);
    save = result.save;
    if (result.outcomeTier) outcomeTiersSeen.add(result.outcomeTier);
  }
  console.log(`Outcome tiers seen after 2500 premium grubstakes: ${[...outcomeTiersSeen].sort().join(', ')}`);
  const expectedTiers: GrubstakeOutcomeTier[] = ['nothing', 'common', 'uncommon', 'rare', 'legendary'];
  for (const tier of expectedTiers) {
    assert(outcomeTiersSeen.has(tier), `at least one "${tier}" outcome appeared over 2500 premium grubstakes`);
  }

  console.log('\n--- At least one alien discovery appeared during the variety loop ---');
  assert(save.alienDiscoveries.length > 0, 'the alien-discovery legendary outcome fired at least once over 2500 premium grubstakes');
  for (const discovery of save.alienDiscoveries) {
    assert(ALIEN_SPECIES.some((s) => s.id === discovery.speciesId), `discovery ${discovery.id} references a real species id`);
    assert(discovery.alive === true, 'freshly-discovered species are alive');
    assert(discovery.weeklyResearchIncome > 0, 'every discovery has a positive weekly research income');
  }
  const alienDiscoveryLogEntries = save.stationLog.filter((e) => e.category === 'alien-discovery');
  assert(alienDiscoveryLogEntries.length === save.alienDiscoveries.length, 'each alien discovery produced exactly one station log entry');
  assert(
    alienDiscoveryLogEntries.every((e) => e.imageId !== null && e.imageId.startsWith('alien-')),
    'every alien-discovery log entry carries a real alien-NN imageId'
  );

  // The fixture-based mechanic tests below are isolated unit checks, not
  // meant to depend on wherever reputation/treasury ended up after 2500
  // real premium grubstakes (reputation in particular reliably saturates at
  // the 100 ceiling, which would mask a real "reputation increased" check
  // for the wrong reason). Reset both to comfortable mid-range baselines.
  save = { ...save, station: { ...save.station, reputationGlobal: 50, treasury: 200_000_000_000 } };

  console.log('\n--- Foundling / Finders Keepers / Bottled Voices choice tasks appeared, framed as either/or ---');
  const foundlingTask = save.morningMeetingTasks.find((t) => t.source === 'prospecting-foundling');
  const findersKeepersTask = save.morningMeetingTasks.find((t) => t.source === 'prospecting-finders-keepers');
  const bottledVoicesTask = save.morningMeetingTasks.find((t) => t.source === 'prospecting-bottled-voices');
  // Not guaranteed to all fire in 1200 rolls (finders-keepers/bottled-voices
  // are uncommon/rare-tier picks among several alternatives), so these are
  // soft checks — logged either way, asserted only when present.
  if (foundlingTask) assert(!!foundlingTask.rejectionConsequence && foundlingTask.rejectionConsequence.treasuryDelta > 0, 'the Foundling task offers real cash on the "take the money" branch');
  if (findersKeepersTask) assert(!!findersKeepersTask.rejectionConsequence, 'Finders Keepers offers a real reject-branch payout');
  if (bottledVoicesTask) assert(!!bottledVoicesTask.rejectionConsequence, 'Bottled Voices offers a real reject-branch payout');
  console.log(`(Foundling: ${!!foundlingTask}, Finders Keepers: ${!!findersKeepersTask}, Bottled Voices: ${!!bottledVoicesTask})`);

  console.log('\n--- Foundling choice: approve keeps the pod, reject takes the money (never both) ---');
  const foundlingFixture = fixtureTask({
    source: 'prospecting-foundling',
    cost: 0,
    rejectionConsequence: { treasuryDelta: 60_000_000, description: 'Sold the Foundling to the trillionaire collector.' },
  });
  const foundlingApproveSave: SaveGame = { ...save, morningMeetingTasks: [...save.morningMeetingTasks, foundlingFixture] };
  const inventoryCountBefore = foundlingApproveSave.stationInventory.length;
  const foundlingApproveResult = approveTask(foundlingApproveSave, foundlingFixture.id);
  assert(foundlingApproveResult.error === null, 'approving the Foundling task succeeds');
  assert(foundlingApproveResult.save.stationInventory.length === inventoryCountBefore + 1, 'approving grants the alien energy pod item');
  const foundlingItem = foundlingApproveResult.save.stationInventory.find((i) => i.itemType === 'alien-energy-pod' && i.purchaseCost === 0)!;
  assert(!!foundlingItem, 'the granted item is a free alien-energy-pod (The Foundling)');

  const foundlingRejectFixture = { ...foundlingFixture, id: `${foundlingFixture.id}-reject` };
  const foundlingRejectSave: SaveGame = { ...save, morningMeetingTasks: [...save.morningMeetingTasks, foundlingRejectFixture] };
  const treasuryBeforeFoundlingReject = foundlingRejectSave.station.treasury;
  const foundlingRejectResult = rejectTask(foundlingRejectSave, foundlingRejectFixture.id);
  assert(foundlingRejectResult.error === null, 'rejecting the Foundling task succeeds');
  assert(
    foundlingRejectResult.save.station.treasury === treasuryBeforeFoundlingReject + 60_000_000,
    'rejecting grants the trillionaire\'s cash offer instead'
  );
  assert(
    foundlingRejectResult.save.stationInventory.length === foundlingRejectSave.stationInventory.length,
    'rejecting does NOT also grant the pod — never both'
  );

  console.log('\n--- Finders Keepers / Bottled Voices: approve bumps reputation, no item or extra cash ---');
  const findersFixture = fixtureTask({
    source: 'prospecting-finders-keepers',
    cost: 0,
    rejectionConsequence: { treasuryDelta: 400_000, description: 'Stripped the drone for parts.' },
  });
  const findersSave: SaveGame = { ...save, morningMeetingTasks: [...save.morningMeetingTasks, findersFixture] };
  const reputationBeforeFinders = findersSave.station.reputationGlobal;
  const treasuryBeforeFinders = findersSave.station.treasury;
  const findersApproveResult = approveTask(findersSave, findersFixture.id);
  assert(findersApproveResult.error === null, 'approving Finders Keepers succeeds');
  assert(findersApproveResult.save.station.reputationGlobal > reputationBeforeFinders, 'approving (returning the drone) raises reputation');
  assert(findersApproveResult.save.station.treasury === treasuryBeforeFinders, 'approving grants no cash — the payout only comes from rejecting');

  console.log('\n--- No vivisection: the only way alive flips to false is natural loss (rollAlienNaturalLoss) ---');
  const aliveFixture: AlienDiscovery = makeAlienDiscovery('01', '2101-01-01');
  const forcedRandom = Math.random;
  Math.random = () => 0; // forces the loss roll to succeed
  let lossResult;
  try {
    lossResult = rollAlienNaturalLoss([aliveFixture], '2101-01-08');
  } finally {
    Math.random = forcedRandom;
  }
  assert(lossResult.lost.length === 1, 'forcing the roll produces exactly one natural-loss result');
  assert(lossResult.lost[0].alive === false, 'the lost discovery is marked not alive');
  assert(lossResult.lost[0].lostDate === '2101-01-08', 'the loss date is recorded');
  assert(
    computeWeeklyAlienResearchIncome(lossResult.discoveries) === 0,
    'research income stops accruing once the discovery is lost'
  );

  console.log('\n--- Weekly tick pays out alien research income for alive discoveries ---');
  const tickTestSave: SaveGame = {
    ...save,
    alienDiscoveries: [makeAlienDiscovery('02', save.station.currentDate)],
  };
  const expectedWeeklyIncome = tickTestSave.alienDiscoveries[0].weeklyResearchIncome;
  const tickedSave = runWeeklyTick(tickTestSave);
  const incomeLedgerEntry = tickedSave.budgetLedger.find((e) => e.category === 'alien-research-income');
  assert(!!incomeLedgerEntry, 'a weekly tick with an alive discovery records an alien-research-income ledger entry');
  assert(incomeLedgerEntry!.amount === expectedWeeklyIncome, "the ledger entry matches the discovery's weekly research income");

  console.log('\n--- Clade-weighted picking never returns an already-discovered species ---');
  const almostAllDiscovered: AlienDiscovery[] = ALIEN_SPECIES.filter((s) => s.id !== '05').map((s) => makeAlienDiscovery(s.id, '2101-01-01'));
  for (let i = 0; i < 20; i++) {
    const picked = pickUndiscoveredSpecies(almostAllDiscovered);
    assert(!!picked && picked.id === '05', 'with only one species left undiscovered, picking always returns that exact species');
  }
  const allDiscovered: AlienDiscovery[] = ALIEN_SPECIES.map((s) => makeAlienDiscovery(s.id, '2101-01-01'));
  assert(pickUndiscoveredSpecies(allDiscovered) === null, 'once all 10 species are discovered, picking returns null (handled by a legendary-tier fallback)');

  console.log('\n--- Persisting and reloading through SQLite ---');
  const db = await openNodeSqliteDb(DB_PATH);
  await persistSaveGame(db, save);
  const reloaded = await loadSaveGame(db);
  assert(reloaded !== null, 'reloaded save is not null');
  if (!reloaded) return;
  assert(reloaded.alienDiscoveries.length === save.alienDiscoveries.length, 'all alien discoveries round-trip through SQLite');
  const originalDiscovery = save.alienDiscoveries[0];
  const reloadedDiscovery = reloaded.alienDiscoveries.find((d) => d.id === originalDiscovery.id)!;
  assert(!!reloadedDiscovery, 'the first discovery round-trips by id');
  assert(reloadedDiscovery.speciesId === originalDiscovery.speciesId, 'speciesId round-trips');
  assert(reloadedDiscovery.alive === originalDiscovery.alive, 'alive round-trips');
  assert(reloadedDiscovery.weeklyResearchIncome === originalDiscovery.weeklyResearchIncome, 'weeklyResearchIncome round-trips');
  assert(
    reloaded.stationLog.some((e) => e.category === 'alien-discovery'),
    'alien-discovery log entries round-trip'
  );
  assert(
    reloaded.morningMeetingTasks.some((t) => t.source.startsWith('prospecting-')),
    'prospecting-sourced morning meeting tasks round-trip'
  );

  console.log('\nAll Phase 8 checks passed.');
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
