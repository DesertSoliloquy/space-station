import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { SaveGame, Ring, RingType } from '../types';
import { formatStationDirectorTitle } from '../engine/titles';
import { isMandatoryRingType } from '../engine/ringRules';
import { CREW_ROLE_LABELS } from '../engine/roleLabels';
import { sortTaskQueue } from '../engine/morningMeeting';
import { computeBiweeklyPayroll, getTotalCrewCount, isUnionNegotiationActive } from '../engine/payroll';
import { getInventoryQuantity } from '../engine/inventory';
import { getTotalTouristsOnStation } from '../engine/tourism';
import { computeEnergyDemand, computePassiveEnergySupply, SHORTFALL_PENALTY_CAP } from '../engine/energy';
import { isMiningShipType, buildTransportationDirectorBriefing } from '../engine/mining';
import { MILESTONE_CATALOG } from '../engine/milestones';
import { useGameStore } from '../store/gameStore';
import type { SqlDatabase } from '../data/sqlite/types';
import StationRender from './StationRender';
import RingTypePicker from './RingTypePicker';
import RingDetailModal from './RingDetailModal';
import PurchaseScreen from './PurchaseScreen';
import MiningOperationsScreen from './MiningOperationsScreen';
import StationNewsScreen from './StationNewsScreen';
import FinancialDisclosuresScreen from './FinancialDisclosuresScreen';
import AchievementsScreen from './AchievementsScreen';

interface StatusScreenProps {
  save: SaveGame;
  db: SqlDatabase;
}

// space-station-phase3-start-status-screens.md: full field layout from
// space-station-screens.md section 2. Per that phase's explicit scope note,
// only game date, treasury, crew count/tenure, and the director name are
// wired to real data — every other field (mass/momentum physics, heat
// radiator, attitude jets, station worth, food/water/fuel, reputation,
// fleet, suites, other purchase counts) is a clearly-labeled placeholder,
// since those systems don't exist yet. Rings are now real, per Phase 4.
const PLACEHOLDER = '—';

export default function StatusScreen({ save, db }: StatusScreenProps) {
  const insets = useSafeAreaInsets();
  const startRingConstruction = useGameStore((s) => s.startRingConstruction);
  const advanceOneWeek = useGameStore((s) => s.advanceOneWeek);
  const generateTestTask = useGameStore((s) => s.generateTestTask);
  const resetGame = useGameStore((s) => s.resetGame);
  const approveTask = useGameStore((s) => s.approveTask);
  const rejectTask = useGameStore((s) => s.rejectTask);
  const offerRaise = useGameStore((s) => s.offerRaise);
  const resolveStationEvent = useGameStore((s) => s.resolveStationEvent);
  const [pickerSlot, setPickerSlot] = useState<number | null>(null);
  const [detailRing, setDetailRing] = useState<Ring | null>(null);
  const [purchaseScreenOpen, setPurchaseScreenOpen] = useState(false);
  const [miningScreenOpen, setMiningScreenOpen] = useState(false);
  const [newsScreenOpen, setNewsScreenOpen] = useState(false);
  const [disclosuresScreenOpen, setDisclosuresScreenOpen] = useState(false);
  const [achievementsScreenOpen, setAchievementsScreenOpen] = useState(false);

  const crewLeaderCount = save.crewLeaders.length;
  const crewPoolCount = save.crewPools.reduce((sum, pool) => sum + pool.count, 0);
  const totalCrewCount = crewLeaderCount + crewPoolCount;
  const totalCrewTenureWeeks = save.crewLeaders.reduce((sum, leader) => sum + leader.tenureWeeks, 0);

  const playerBuiltRings = save.rings.filter((r) => !isMandatoryRingType(r.type as RingType));
  const showEasyNudge = save.station.difficulty === 'easy' && playerBuiltRings.length === 0;

  const pendingTasks = sortTaskQueue(save.morningMeetingTasks);

  const stationWorth =
    save.station.treasury + save.stationInventory.reduce((sum, item) => sum + item.currentSellValue, 0);

  const miningShips = save.ships.filter((s) => isMiningShipType(s.type));
  const dockedShips = miningShips.filter((s) => s.status === 'docked');
  const outboundShips = miningShips.filter((s) =>
    ['outbound-luna', 'outbound-belt', 'mining-luna', 'mining-belt'].includes(s.status)
  );
  const inboundShips = miningShips.filter((s) => ['inbound-luna', 'inbound-belt'].includes(s.status));
  const inboundValue = inboundShips.reduce((sum, s) => sum + (s.estimatedCargoValue ?? 0), 0);
  const nextPayroll = computeBiweeklyPayroll(
    getTotalCrewCount(save),
    save.station.wageMultiplier,
    save.station.inflationIndex
  );
  const negotiationActive = isUnionNegotiationActive(save.station);
  const occupiedSuiteCount = save.orbitalSuites.filter((s) => s.occupied).length;

  // space-station-phase9-addendum-safety-net.md Part 2 item 8 — the only
  // purchasable food/water item is a single combined "Food & Water Supply"
  // (engine/equipmentCatalog.ts), not separate food and water quantities,
  // so both fields show the same real total rather than an invented split.
  // Fuel reads the Fuel Canister item specifically — propellant tanks are
  // shown separately on the Mining Operations screen already.
  const foodWaterOnHand = getInventoryQuantity(save.stationInventory, 'food-water');
  const fuelOnHand = getInventoryQuantity(save.stationInventory, 'fuel-canister');

  // space-station-economics.md section 2 — station-wide tourist count,
  // summed across every active tourist-arcade ring (there's usually at
  // most one, but nothing stops building more than one slot with it).
  const touristArcadeRings = save.rings.filter((r) => r.type === 'tourist-arcade' && r.status === 'active');
  const touristsOnStation = getTotalTouristsOnStation(save.rings);
  const touristCapacity = touristArcadeRings.reduce((sum, r) => sum + r.capacityGuests, 0);

  // space-station-content-design.md 5.10 "Morning meeting flag" — 0-3 dot
  // reviews from this week's tick surface here as information only, same
  // "no player action needed" pattern as the mining briefing.
  const lowDotReviewsThisWeek = save.touristReviews.filter(
    (r) => r.date === save.station.currentDate && r.dots <= 3
  );

  // space-station-phase7a-addendum-suite-rerental.md — vacancy and
  // re-rental are informational-only, same pattern as the review flag.
  const suiteStatusEntriesThisWeek = save.stationLog.filter(
    (e) => e.date === save.station.currentDate && (e.category === 'suite-vacancy' || e.category === 'suite-re-rental')
  );

  // space-station-phase9-addendum-safety-net.md Part 1 — same
  // informational-only, current-week-filtered pattern as the two flags
  // above.
  const financialWarningsThisWeek = save.stationLog.filter(
    (e) => e.date === save.station.currentDate && e.category === 'financial-warning'
  );

  // space-station-content-design.md Part 3 — same informational-only,
  // current-week-filtered pattern as the financial warning above.
  const energyWarningsThisWeek = save.stationLog.filter(
    (e) => e.date === save.station.currentDate && e.category === 'energy-warning'
  );

  // space-station-mining-operations.md section 7 — the Transportation
  // Director's live status report, given at every morning meeting (not a
  // stored log entry — see engine/mining.ts's buildTransportationDirectorBriefing).
  const transportationBriefing = buildTransportationDirectorBriefing(save.ships, save.stationInventory);

  const alienPodCount = getInventoryQuantity(save.stationInventory, 'alien-energy-pod');
  const generatorFuelOnHand = getInventoryQuantity(save.stationInventory, 'generator-fuel');
  const energyDemand = computeEnergyDemand(save.rings, save.ships);
  const energySupply = computePassiveEnergySupply(save.stationEnergy, alienPodCount);

  // space-station-content-design.md Part 4.1 — the neighbor-station
  // catastrophic-failure event is a real fund/decline decision, so it's
  // rendered here rather than folded into the informational items above.
  const pendingStationEvents = save.events.filter((e) => !e.resolved);

  const handleSelectRingType = async (ringType: RingType) => {
    if (pickerSlot === null) return;
    try {
      const error = await startRingConstruction(db, pickerSlot, ringType);
      if (error) {
        Alert.alert('Cannot build', error);
        return;
      }
      setPickerSlot(null);
    } catch (err) {
      Alert.alert('Build failed', err instanceof Error ? err.message : String(err));
    }
  };

  const handleTapRing = (ring: Ring) => {
    if (ring.status === 'active') setDetailRing(ring);
  };

  const handleApprove = async (taskId: string) => {
    try {
      const error = await approveTask(db, taskId);
      if (error) Alert.alert('Cannot approve', error);
    } catch (err) {
      Alert.alert('Approve failed', err instanceof Error ? err.message : String(err));
    }
  };

  const handleReject = async (taskId: string) => {
    try {
      const error = await rejectTask(db, taskId);
      if (error) Alert.alert('Cannot reject', error);
    } catch (err) {
      Alert.alert('Reject failed', err instanceof Error ? err.message : String(err));
    }
  };

  const handleOfferRaise = async (raisePercent: number) => {
    try {
      const error = await offerRaise(db, raisePercent);
      if (error) Alert.alert('Cannot offer raise', error);
    } catch (err) {
      Alert.alert('Raise failed', err instanceof Error ? err.message : String(err));
    }
  };

  const handleResolveEvent = async (eventId: string, choiceId: string) => {
    try {
      const error = await resolveStationEvent(db, eventId, choiceId);
      if (error) Alert.alert('Cannot resolve', error);
    } catch (err) {
      Alert.alert('Resolve failed', err instanceof Error ? err.message : String(err));
    }
  };

  // space-station-addendum-achievements.md — engine/tick.ts's runWeeklyTick
  // runs checkMilestones() as a safety-net checkpoint but (unlike
  // engine/purchasing.ts's buyEquipment) doesn't surface newly-unlocked
  // entries in its return value, so this diffs milestones.length against
  // the store's freshest state the same way PurchaseScreen does.
  const handleAdvanceWeek = async () => {
    const milestonesBefore = save.milestones.length;
    await advanceOneWeek(db);
    const current = useGameStore.getState().save?.milestones ?? [];
    if (current.length > milestonesBefore) {
      const newest = current[current.length - 1];
      Alert.alert(`Achievement Unlocked: ${newest.title}`, newest.flavorText);
    }
  };

  const handleStartNewGame = () => {
    Alert.alert(
      'Start a New Game?',
      `This permanently erases "${save.station.name}" — every ring, crew member, and week of progress. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Erase and Start New Game',
          style: 'destructive',
          onPress: async () => {
            try {
              await resetGame(db);
            } catch (err) {
              Alert.alert('Failed to start new game', err instanceof Error ? err.message : String(err));
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + 20,
          paddingBottom: insets.bottom + 48,
          paddingLeft: insets.left + 20,
          paddingRight: insets.right + 20,
        },
      ]}
    >
      <Text style={styles.directorTitle}>{formatStationDirectorTitle(save.station.stationDirectorName)}</Text>
      <Text style={styles.stationName}>{save.station.name}</Text>

      <Section title="Overview">
        <StatField label="Current date" value={save.station.currentDate} />
        <StatField label="Cash on hand" value={formatCurrency(save.station.treasury)} />
        <StatField label="Station worth" value={formatCurrency(stationWorth)} />
        <StatField label="Reputation" value={Math.round(save.station.reputationGlobal).toString()} />
      </Section>

      <Section title="Purchasing">
        <Pressable style={styles.debugButton} onPress={() => setPurchaseScreenOpen(true)}>
          <Text style={styles.debugButtonText}>Open Purchase Screen</Text>
        </Pressable>
      </Section>

      <Section title="Labor">
        <StatField label="Wage multiplier" value={`${save.station.wageMultiplier.toFixed(2)}×`} />
        <StatField label="Next biweekly payroll" value={formatCurrency(nextPayroll)} />
        {negotiationActive ? (
          <>
            <Text style={styles.negotiationNotice}>The union has requested a pay renegotiation.</Text>
            <View style={styles.taskActions}>
              <Pressable style={styles.approveButton} onPress={() => handleOfferRaise(5)}>
                <Text style={styles.taskActionText}>Offer 5% Raise</Text>
              </Pressable>
              <Pressable style={styles.approveButton} onPress={() => handleOfferRaise(10)}>
                <Text style={styles.taskActionText}>Offer 10% Raise</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <StatField label="Next union negotiation" value={save.station.nextUnionNegotiationDate} />
        )}
      </Section>

      <Section title="Crew">
        <StatField label="Crew count" value={`${totalCrewCount.toLocaleString()} (${crewLeaderCount} leaders + ${crewPoolCount.toLocaleString()} pool)`} />
        <StatField label="Combined leader tenure" value={`${totalCrewTenureWeeks} week(s)`} />
        <StatField label="Additional crew needed" value={PLACEHOLDER} />
      </Section>

      <Section title="Leadership roster">
        {save.crewLeaders
          .slice()
          .sort((a, b) => CREW_ROLE_LABELS[a.role].localeCompare(CREW_ROLE_LABELS[b.role]))
          .map((leader) => (
            <StatField
              key={leader.id}
              label={`${CREW_ROLE_LABELS[leader.role]} — ${leader.name}`}
              value={`${leader.tenureWeeks} wk(s)`}
            />
          ))}
      </Section>

      <Section title="Morning meeting">
        <View style={styles.taskCard}>
          <Text style={styles.taskTitle}>Transportation Director</Text>
          {transportationBriefing.map((line, i) => (
            <Text key={i} style={styles.taskDetail}>
              {line}
            </Text>
          ))}
        </View>
        <Pressable style={styles.debugButton} onPress={() => generateTestTask(db)}>
          <Text style={styles.debugButtonText}>Generate Test Task</Text>
        </Pressable>
        {pendingTasks.length === 0 ? (
          <Text style={styles.easyHint}>No pending tasks.</Text>
        ) : (
          pendingTasks.map((task) => (
            <View key={task.id} style={styles.taskCard}>
              <Text style={styles.taskTitle}>{task.title}</Text>
              <Text style={styles.taskDetail}>{task.description}</Text>
              <Text style={styles.taskDetail}>
                {task.cost < 0
                  ? `Grant of $${Math.abs(task.cost).toLocaleString()} if approved`
                  : `$${task.cost.toLocaleString()}`}{' '}
                — {task.timeframeWeeks} week(s)
              </Text>
              {task.rejectionConsequence && (
                <Text style={styles.taskDetail}>
                  Declining: {task.rejectionConsequence.description}
                </Text>
              )}
              <View style={styles.taskActions}>
                <Pressable style={styles.approveButton} onPress={() => handleApprove(task.id)}>
                  <Text style={styles.taskActionText}>Approve</Text>
                </Pressable>
                <Pressable style={styles.rejectButton} onPress={() => handleReject(task.id)}>
                  <Text style={styles.taskActionText}>Reject</Text>
                </Pressable>
              </View>
            </View>
          ))
        )}
        {pendingStationEvents.map((event) => (
          <View key={event.id} style={styles.taskCard}>
            <Text style={styles.taskTitle}>Distress call</Text>
            <Text style={styles.taskDetail}>{event.description}</Text>
            <View style={styles.taskActions}>
              {event.choices.map((choice) => (
                <Pressable
                  key={choice.id}
                  style={choice.id === 'fund' ? styles.approveButton : styles.rejectButton}
                  onPress={() => handleResolveEvent(event.id, choice.id)}
                >
                  <Text style={styles.taskActionText}>{choice.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ))}
        {lowDotReviewsThisWeek.map((review) => (
          <View key={review.id} style={styles.taskCard}>
            <Text style={styles.taskTitle}>
              {review.dots === 0
                ? 'Station Director, we have received a zero-dot review. I feel you should be aware.'
                : `Station Director, a recent guest left a ${review.dots}-dot review.`}
            </Text>
            <Text style={styles.taskDetail}>
              Their comment: "{review.text.slice(0, 80)}
              {review.text.length > 80 ? '...' : ''}"
            </Text>
          </View>
        ))}
        {suiteStatusEntriesThisWeek.map((entry) => (
          <View key={entry.id} style={styles.taskCard}>
            <Text style={styles.taskTitle}>{entry.headline}</Text>
            <Text style={styles.taskDetail}>{entry.body}</Text>
          </View>
        ))}
        {financialWarningsThisWeek.map((entry) => (
          <View key={entry.id} style={styles.taskCard}>
            <Text style={styles.taskTitle}>{entry.headline}</Text>
            <Text style={styles.taskDetail}>{entry.body}</Text>
          </View>
        ))}
        {energyWarningsThisWeek.map((entry) => (
          <View key={entry.id} style={styles.taskCard}>
            <Text style={styles.taskTitle}>{entry.headline}</Text>
            <Text style={styles.taskDetail}>{entry.body}</Text>
          </View>
        ))}
      </Section>

      <Section title="Station">
        <StationRender rings={save.rings} onTapEmptySlot={setPickerSlot} onTapRing={handleTapRing} />
      </Section>

      <Section title="Rings">
        {save.rings
          .slice()
          .sort((a, b) => a.slotIndex - b.slotIndex)
          .map((ring) => (
            <StatField
              key={ring.id}
              label={`Slot ${ring.slotIndex} — ${ring.name}`}
              value={ring.status === 'active' ? 'Complete' : `${Math.round(ring.constructionProgressPercent)}% built`}
            />
          ))}
        {showEasyNudge && (
          <Text style={styles.easyHint}>
            New station? A tourist-arcade ring is a strong first build for steady income.
          </Text>
        )}
      </Section>

      <Section title="Station physics">
        <StatField label="Station mass" value={PLACEHOLDER} />
        <StatField label="Mass balance" value={`${Math.round(save.station.massBalance * 100)}%`} />
        <StatField label="Total angular momentum" value={`${save.station.totalAngularMomentum.toLocaleString()} kg·m²/s`} />
        <StatField label="Heat radiator efficiency" value={`${Math.round(save.spindle.radiatorEfficiency * 100)}%`} />
        <StatField label="Attitude jets — Newtons required" value={PLACEHOLDER} />
        <StatField label="Attitude jets — Newtons applied" value={PLACEHOLDER} />
        <StatField label="Attitude jets — remainder" value={PLACEHOLDER} />
        <StatField label="Ticks to correction" value={PLACEHOLDER} />
      </Section>

      <Section title="Resources">
        <StatField label="Food on hand" value={foodWaterOnHand.toLocaleString()} />
        <StatField label="Water on hand" value={foodWaterOnHand.toLocaleString()} />
        <StatField label="Fuel" value={fuelOnHand.toLocaleString()} />
      </Section>

      <Section title="Energy">
        <StatField label="Weekly demand" value={`${Math.round(energyDemand)} EU`} />
        <StatField label="Weekly supply (passive)" value={`${Math.round(energySupply)} EU`} />
        <StatField label="PV array capacity" value={`${Math.round(save.stationEnergy.pvArrayCapacity)} EU`} />
        <StatField label="Solar fill" value={`${Math.round(save.stationEnergy.solarFillPercent * 100)}%`} />
        <StatField label="Lagrange utility capacity" value={`${Math.round(save.stationEnergy.lagrangeCapacity)} EU`} />
        <StatField label="Alien energy pods owned" value={String(alienPodCount)} />
        <StatField label="Generator fuel on hand" value={generatorFuelOnHand.toLocaleString()} />
        <StatField
          label="Shortfall penalty"
          value={
            save.stationEnergy.shortfallPenaltyPercent > 0
              ? `${Math.round(save.stationEnergy.shortfallPenaltyPercent * 100)}% (cap ${Math.round(SHORTFALL_PENALTY_CAP * 100)}%)`
              : 'None'
          }
        />
      </Section>

      <Section title="Fleet & suites">
        <StatField label="Ships docked" value={String(dockedShips.length)} />
        <StatField label="Ships outbound to mining" value={String(outboundShips.length)} />
        <StatField label="Ships inbound from mining" value={String(inboundShips.length)} />
        <StatField label="Inbound mineral value" value={`$${Math.round(inboundValue).toLocaleString()}`} />
        <StatField label="Private suite occupancy" value={`${occupiedSuiteCount} / ${save.orbitalSuites.length} owned`} />
        <Pressable style={styles.debugButton} onPress={() => setMiningScreenOpen(true)}>
          <Text style={styles.debugButtonText}>Open Mining Operations</Text>
        </Pressable>
      </Section>

      <Section title="Tourism">
        {touristArcadeRings.length === 0 ? (
          <Text style={styles.easyHint}>No Tourist &amp; Arcade ring built yet.</Text>
        ) : (
          <StatField label="Tourists on station" value={`${touristsOnStation} / ${touristCapacity}`} />
        )}
      </Section>

      <Section title="Station News">
        <Pressable style={styles.debugButton} onPress={() => setNewsScreenOpen(true)}>
          <Text style={styles.debugButtonText}>Open Station News</Text>
        </Pressable>
      </Section>

      <Section title="Financial Disclosures">
        <Pressable style={styles.debugButton} onPress={() => setDisclosuresScreenOpen(true)}>
          <Text style={styles.debugButtonText}>Open Financial Disclosures</Text>
        </Pressable>
      </Section>

      <Section title="Achievements">
        <StatField label="Unlocked" value={`${save.milestones.length} / ${MILESTONE_CATALOG.length}`} />
        <Pressable style={styles.debugButton} onPress={() => setAchievementsScreenOpen(true)}>
          <Text style={styles.debugButtonText}>Open Achievements</Text>
        </Pressable>
      </Section>

      <Section title="Other">
        <StatField label="Other purchase-item counts" value={PLACEHOLDER} />
      </Section>

      <Section title="Debug tools">
        <Pressable style={styles.debugButton} onPress={handleAdvanceWeek}>
          <Text style={styles.debugButtonText}>Advance 1 Week</Text>
        </Pressable>
        <Pressable style={styles.debugButton} onPress={handleAdvanceWeek}>
          <Text style={styles.debugButtonText}>Advance Construction 1 Week</Text>
        </Pressable>
      </Section>

      <Section title="Start Over">
        <Pressable style={styles.dangerButton} onPress={handleStartNewGame}>
          <Text style={styles.dangerButtonText}>Start a New Game</Text>
        </Pressable>
      </Section>

      <RingTypePicker
        visible={pickerSlot !== null}
        slotIndex={pickerSlot}
        treasury={save.station.treasury}
        onCancel={() => setPickerSlot(null)}
        onSelect={handleSelectRingType}
      />
      <RingDetailModal ring={detailRing} onClose={() => setDetailRing(null)} />
      <PurchaseScreen
        visible={purchaseScreenOpen}
        db={db}
        treasury={save.station.treasury}
        orbitalSuites={save.orbitalSuites}
        milestones={save.milestones}
        onClose={() => setPurchaseScreenOpen(false)}
      />
      <MiningOperationsScreen
        visible={miningScreenOpen}
        db={db}
        save={save}
        onClose={() => setMiningScreenOpen(false)}
      />
      <StationNewsScreen visible={newsScreenOpen} save={save} onClose={() => setNewsScreenOpen(false)} />
      <FinancialDisclosuresScreen
        visible={disclosuresScreenOpen}
        save={save}
        onClose={() => setDisclosuresScreenOpen(false)}
      />
      <AchievementsScreen
        visible={achievementsScreenOpen}
        milestones={save.milestones}
        onClose={() => setAchievementsScreenOpen(false)}
      />
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function StatField({ label, value }: { label: string; value: string }) {
  const isPlaceholder = value === PLACEHOLDER;
  return (
    <View style={styles.fieldRow}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={[styles.fieldValue, isPlaceholder && styles.fieldValuePlaceholder]}>{value}</Text>
    </View>
  );
}

function formatCurrency(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  return `${sign}$${Math.abs(amount).toLocaleString()}`;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#05070c',
  },
  content: {},
  directorTitle: {
    fontFamily: 'Orbitron_700Bold',
    color: '#e8f4ff',
    fontSize: 22,
    letterSpacing: 1,
  },
  stationName: {
    color: '#8a94a6',
    fontSize: 15,
    marginTop: 2,
    marginBottom: 20,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontFamily: 'Orbitron_600SemiBold',
    color: '#4ea8de',
    fontSize: 13,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  fieldRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    paddingVertical: 6,
    borderBottomColor: '#1a2231',
    borderBottomWidth: 1,
  },
  fieldLabel: {
    color: '#cfe8ff',
    fontSize: 14,
    flexShrink: 1,
    marginRight: 8,
  },
  fieldValue: {
    color: '#e8f4ff',
    fontSize: 14,
    fontWeight: '600',
  },
  fieldValuePlaceholder: {
    color: '#5a6478',
    fontWeight: '400',
    fontStyle: 'italic',
  },
  easyHint: {
    color: '#9fd48a',
    fontSize: 13,
    marginTop: 8,
    fontStyle: 'italic',
  },
  debugButton: {
    borderColor: '#2a3444',
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    marginBottom: 8,
  },
  debugButtonText: {
    color: '#8a94a6',
    fontSize: 13,
  },
  dangerButton: {
    borderColor: '#c0392b',
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  dangerButtonText: {
    color: '#e57373',
    fontSize: 13,
    fontWeight: '600',
  },
  taskCard: {
    borderColor: '#2a3444',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  taskTitle: {
    color: '#e8f4ff',
    fontSize: 14,
    fontWeight: '600',
  },
  taskDetail: {
    color: '#cfe8ff',
    fontSize: 13,
    marginTop: 2,
  },
  taskActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  approveButton: {
    flex: 1,
    backgroundColor: '#2f7bd6',
    borderRadius: 6,
    paddingVertical: 8,
    alignItems: 'center',
  },
  rejectButton: {
    flex: 1,
    borderColor: '#5a6478',
    borderWidth: 1,
    borderRadius: 6,
    paddingVertical: 8,
    alignItems: 'center',
  },
  taskActionText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  negotiationNotice: {
    color: '#9fd48a',
    fontSize: 13,
    fontStyle: 'italic',
    marginBottom: 8,
  },
});
