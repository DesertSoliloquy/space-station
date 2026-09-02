import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { SaveGame, Ring, RingType, MorningMeetingTask, StationEvent, StationLogEntry, TouristReview } from '../types';
import { isMandatoryRingType } from '../engine/ringRules';
import { CREW_ROLE_LABELS } from '../engine/roleLabels';
import { sortTaskQueue } from '../engine/morningMeeting';
import { computeBiweeklyPayroll, getTotalCrewCount, isUnionNegotiationActive } from '../engine/payroll';
import { getInventoryQuantity } from '../engine/inventory';
import {
  computeStationPopulation,
  computeWeeklyFoodWaterConsumption,
  computeWeeklyFoodWaterProduction,
  FARMING_EQUIPMENT_ITEM_TYPE,
} from '../engine/farming';
import { getTotalTouristsOnStation } from '../engine/tourism';
import { TOURIST_LEVEL_WEEKLY_RATE } from '../engine/tourism';
import { computeEnergyDemand, computePassiveEnergySupply, deriveRingEnergyDemand } from '../engine/energy';
import { isMiningShipType, buildTransportationDirectorBriefing } from '../engine/mining';
import { MILESTONE_CATALOG } from '../engine/milestones';
import { computeDockingBayCapacity, countDockedShips } from '../engine/dockingBay';
import { RING_TOTAL_BUILD_COST } from '../engine/economy';
import { estimateRingMassTons } from '../engine/ringPhysics';
import { useGameStore } from '../store/gameStore';
import type { SqlDatabase } from '../data/sqlite/types';
import { colors, spacing, radius, shadow, font } from './theme';
import { classifyTaskKind, classifyEventKind, KIND_LABEL, type DecisionKind } from './morningMeetingKind';
import StationRender from './StationRender';
import RingTypePicker from './RingTypePicker';
import RingDetailModal from './RingDetailModal';

interface StatusTabProps {
  save: SaveGame;
  db: SqlDatabase;
}

// One card per decision/informational item — anatomy from the Station
// Command mockup: left accent bar by kind, kind tag, sender, cost,
// title/body, optional consequence line, Approve/Reject only for
// actionable kinds.
interface DecisionCardData {
  key: string;
  kind: DecisionKind;
  from: string;
  title: string;
  body: string;
  costLabel: string;
  consequence: string | null;
  approveLabel: string;
  rejectLabel: string;
  onApprove: (() => void) | null;
  onReject: (() => void) | null;
  /** space-station-addendum-acknowledged-button.md — 'brief' kind only;
   * approve/reject already serves as acknowledgment for the other kinds. */
  acknowledged: boolean;
  onAcknowledge: (() => void) | null;
}

// space-station-addendum-acknowledged-button.md — the mining/Transportation
// Director briefing isn't backed by an entity with its own id (it's built
// fresh from ship/inventory state each render), so it gets one fixed key;
// resetting acknowledgedBriefIds every tick still gives it a fresh
// unacknowledged button each week despite the constant key.
const TRANSPORTATION_BRIEFING_KEY = 'transportation-director-briefing';

const KIND_BAR_COLOR: Record<DecisionKind, string> = {
  urgent: colors.accent2[500],
  decision: colors.accent[500],
  brief: colors.neutral[500],
};
const KIND_TAG_BG: Record<DecisionKind, string> = {
  urgent: colors.accent2[200],
  decision: colors.accent[200],
  brief: colors.neutral[200],
};
const KIND_TAG_FG: Record<DecisionKind, string> = {
  urgent: colors.accent2[800],
  decision: colors.accent[800],
  brief: colors.neutral[800],
};

export default function StatusTab({ save, db }: StatusTabProps) {
  const insets = useSafeAreaInsets();
  const startRingConstruction = useGameStore((s) => s.startRingConstruction);
  const generateTestTask = useGameStore((s) => s.generateTestTask);
  const resetGame = useGameStore((s) => s.resetGame);
  const approveTask = useGameStore((s) => s.approveTask);
  const rejectTask = useGameStore((s) => s.rejectTask);
  const offerRaise = useGameStore((s) => s.offerRaise);
  const resolveStationEvent = useGameStore((s) => s.resolveStationEvent);
  const acknowledgedBriefIds = useGameStore((s) => s.acknowledgedBriefIds);
  const acknowledgeBrief = useGameStore((s) => s.acknowledgeBrief);
  const [pickerSlot, setPickerSlot] = useState<number | null>(null);
  const [selectedRing, setSelectedRing] = useState<Ring | null>(null);
  const [fullDetailRing, setFullDetailRing] = useState<Ring | null>(null);

  const pendingTasks = sortTaskQueue(save.morningMeetingTasks);
  const pendingStationEvents = save.events.filter((e) => !e.resolved);

  const stationWorth =
    save.station.treasury + save.stationInventory.reduce((sum, item) => sum + item.currentSellValue, 0);

  const miningShips = save.ships.filter((s) => isMiningShipType(s.type));
  const outboundShips = miningShips.filter((s) =>
    ['outbound-luna', 'outbound-belt', 'mining-luna', 'mining-belt'].includes(s.status)
  );
  const inboundShips = miningShips.filter((s) => ['inbound-luna', 'inbound-belt'].includes(s.status));
  const inboundValue = inboundShips.reduce((sum, s) => sum + (s.estimatedCargoValue ?? 0), 0);

  const dockingBayCapacity = computeDockingBayCapacity(save.rings);
  const dockedShipCount = countDockedShips(save.ships);

  // space-station-fix-display-starting-values-difficulty.md — station-wide
  // physics aggregate: mass sums every ring's build-cost-derived mass
  // (same estimateRingMassTons formula RingDetailModal already uses
  // per-ring), the rest (mass balance, angular momentum, spindle heat)
  // read directly off save.station/save.spindle.
  const totalStationMassTons = save.rings.reduce(
    (sum, r) => sum + estimateRingMassTons(RING_TOTAL_BUILD_COST[r.type as RingType]),
    0
  );

  const nextPayroll = computeBiweeklyPayroll(
    getTotalCrewCount(save),
    save.station.wageMultiplier,
    save.station.inflationIndex
  );
  const negotiationActive = isUnionNegotiationActive(save.station);
  const occupiedSuiteCount = save.orbitalSuites.filter((s) => s.occupied).length;

  const foodWaterOnHand = getInventoryQuantity(save.stationInventory, 'food-water');
  // space-station-fix-resource-consumption-farming.md — real population-
  // scaled consumption minus farming production, same formula the tick
  // (engine/farming.ts) actually drains stores by, so this reads the real
  // depletion rate rather than a static per-week constant.
  const stationPopulation = computeStationPopulation(save.crewLeaders, save.crewPools, save.rings, save.orbitalSuites);
  const netWeeklyFoodWaterConsumption = Math.max(
    0,
    computeWeeklyFoodWaterConsumption(stationPopulation) -
      computeWeeklyFoodWaterProduction(getInventoryQuantity(save.stationInventory, FARMING_EQUIPMENT_ITEM_TYPE))
  );
  // 999 reads as "not a real concern" without relying on Infinity's
  // locale-formatting behavior on-device — farming production is covering
  // or exceeding consumption, so there's no real countdown happening.
  const weeksOfFoodWater =
    netWeeklyFoodWaterConsumption > 0 ? Math.floor(foodWaterOnHand / netWeeklyFoodWaterConsumption) : 999;
  const fuelOnHand = getInventoryQuantity(save.stationInventory, 'fuel-canister');
  const alienPodCount = getInventoryQuantity(save.stationInventory, 'alien-energy-pod');
  const generatorFuelOnHand = getInventoryQuantity(save.stationInventory, 'generator-fuel');

  const touristArcadeRings = save.rings.filter((r) => r.type === 'tourist-arcade' && r.status === 'active');
  const touristsOnStation = getTotalTouristsOnStation(save.rings);
  const touristCapacity = touristArcadeRings.reduce((sum, r) => sum + r.capacityGuests, 0);

  const energyDemand = computeEnergyDemand(save.rings, save.ships);
  const energySupply = computePassiveEnergySupply(save.stationEnergy, alienPodCount);
  const transportationBriefing = buildTransportationDirectorBriefing(save.ships, save.stationInventory);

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
    setSelectedRing(ring.id === selectedRing?.id ? null : ring);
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

  // --- Morning meeting card data ---
  const taskCards: DecisionCardData[] = pendingTasks.map((task: MorningMeetingTask) => ({
    key: task.id,
    kind: classifyTaskKind(task.source),
    from: sourceSenderLabel(task.source),
    title: task.title,
    body: task.description,
    costLabel: task.cost !== 0 ? (task.cost < 0 ? `+$${Math.abs(task.cost).toLocaleString()}` : `$${task.cost.toLocaleString()}`) : '',
    consequence: task.rejectionConsequence?.description ?? null,
    approveLabel: 'Approve',
    rejectLabel: 'Not this week',
    onApprove: () => handleApprove(task.id),
    onReject: () => handleReject(task.id),
    acknowledged: false,
    onAcknowledge: null,
  }));

  const eventCards: DecisionCardData[] = pendingStationEvents.map((event: StationEvent) => {
    const fundChoice = event.choices.find((c) => c.id === 'fund') ?? event.choices[0];
    const declineChoice = event.choices.find((c) => c.id !== fundChoice?.id) ?? event.choices[1];
    return {
      key: event.id,
      kind: classifyEventKind(event),
      from: 'Comms',
      title: 'Distress call',
      body: event.description,
      costLabel: fundChoice?.cost ? `$${fundChoice.cost.toLocaleString()}` : '',
      consequence: declineChoice?.consequence.description ?? null,
      approveLabel: fundChoice?.label ?? 'Fund',
      rejectLabel: declineChoice?.label ?? 'Decline',
      onApprove: fundChoice ? () => handleResolveEvent(event.id, fundChoice.id) : null,
      onReject: declineChoice ? () => handleResolveEvent(event.id, declineChoice.id) : null,
      acknowledged: false,
      onAcknowledge: null,
    };
  });

  const lowDotReviewsThisWeek: TouristReview[] = save.touristReviews.filter(
    (r) => r.date === save.station.currentDate && r.dots <= 3
  );
  const suiteStatusEntriesThisWeek: StationLogEntry[] = save.stationLog.filter(
    (e) => e.date === save.station.currentDate && (e.category === 'suite-vacancy' || e.category === 'suite-re-rental')
  );
  const financialWarningsThisWeek: StationLogEntry[] = save.stationLog.filter(
    (e) => e.date === save.station.currentDate && e.category === 'financial-warning'
  );
  const energyWarningsThisWeek: StationLogEntry[] = save.stationLog.filter(
    (e) => e.date === save.station.currentDate && e.category === 'energy-warning'
  );
  // space-station-fix-security-piracy.md — a pirate theft attempt owned
  // security equipment blocked outright, informational only.
  const pirateRepelledThisWeek: StationLogEntry[] = save.stationLog.filter(
    (e) => e.date === save.station.currentDate && e.category === 'pirates-repelled'
  );
  // space-station-fix-resource-consumption-farming.md — same "warn first"
  // philosophy as financial-warning/energy-warning above, so it belongs in
  // the same brief-card list they do.
  const foodWarningsThisWeek: StationLogEntry[] = save.stationLog.filter(
    (e) => e.date === save.station.currentDate && e.category === 'food-warning'
  );

  // space-station-addendum-acknowledged-button.md — every brief-kind card,
  // regardless of source, gets acknowledgment wired the same way here
  // rather than threading store state through logEntryToBrief.
  const withAcknowledge = (card: DecisionCardData): DecisionCardData => ({
    ...card,
    acknowledged: acknowledgedBriefIds.has(card.key),
    onAcknowledge: () => acknowledgeBrief(card.key),
  });

  const briefCards: DecisionCardData[] = [
    ...lowDotReviewsThisWeek.map(
      (review): DecisionCardData => ({
        key: review.id,
        kind: 'brief',
        from: 'Guest Services',
        title:
          review.dots === 0
            ? 'A guest left a zero-dot review'
            : `A guest left a ${review.dots}-dot review`,
        body: `"${review.text.slice(0, 80)}${review.text.length > 80 ? '...' : ''}"`,
        costLabel: '',
        consequence: null,
        approveLabel: '',
        rejectLabel: '',
        onApprove: null,
        onReject: null,
        acknowledged: false,
        onAcknowledge: null,
      })
    ),
    ...suiteStatusEntriesThisWeek.map(logEntryToBrief),
    ...financialWarningsThisWeek.map(logEntryToBrief),
    ...energyWarningsThisWeek.map(logEntryToBrief),
    ...pirateRepelledThisWeek.map(logEntryToBrief),
    ...foodWarningsThisWeek.map(logEntryToBrief),
  ].map(withAcknowledge);

  const decisionCards = [...eventCards, ...taskCards];
  const actionableCount = decisionCards.length;
  const briefCount = briefCards.length;

  // --- Energy card derivations ---
  const energyRatio = energySupply > 0 ? energySupply / energyDemand : 0;
  const energySurplus = energySupply - energyDemand;
  const energyTag = energyRatio > 1.15 ? 'Comfortable' : energyRatio > 1 ? 'Tight' : 'Shortfall';
  const energyBarColor = energyRatio > 1.15 ? colors.accent[500] : energyRatio > 1 ? colors.accent2[400] : colors.accent2[600];
  const energyBarWidth: `${number}%` = `${Math.min(100, Math.round((energyDemand / Math.max(energySupply, 1)) * 100))}%`;

  // --- Selected ring panel derivations ---
  const selectedRingCrew = selectedRing ? save.crewPools.find((p) => p.ringId === selectedRing.id)?.count ?? 0 : 0;
  const selectedRingRevenue = selectedRing ? computeRingWeeklyRevenue(selectedRing) : 0;
  const selectedRingEnergyDraw = selectedRing ? deriveRingEnergyDemand() : 0;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.content,
        {
          paddingBottom: insets.bottom + spacing[6],
          paddingLeft: insets.left + spacing[6],
          paddingRight: insets.right + spacing[6],
        },
      ]}
    >
      <View style={[styles.card, shadow.resting]}>
        <View style={styles.stationHeaderRow}>
          <Text style={styles.cardTitle}>The station</Text>
          <Text style={styles.cardNote}>
            {save.rings.length} of 8 slots occupied — tap a ring for detail, an open slot to build
          </Text>
          <View style={styles.legend}>
            <LegendDot color={colors.accent[500]} label="Life support" />
            <LegendDot color={colors.accent2[500]} label="Revenue" />
            <LegendDot color={colors.neutral[500]} label="Infrastructure" />
          </View>
        </View>
        <StationRender
          rings={save.rings}
          selectedRingId={selectedRing?.id ?? null}
          onTapEmptySlot={setPickerSlot}
          onTapRing={handleTapRing}
        />
      </View>

      <View style={styles.twoColumn}>
        <View style={styles.leftColumn}>
          <View style={styles.morningMeetingHeader}>
            <Text style={styles.cardTitle}>Morning meeting</Text>
            <Text style={styles.cardNote}>
              {actionableCount} need a decision, {briefCount} for information
            </Text>
          </View>

          <View style={[styles.card, shadow.resting, { borderLeftWidth: 8, borderLeftColor: colors.neutral[500] }]}>
            <View style={styles.decisionHeaderRow}>
              <Text style={styles.cardTitleSmall}>Transportation Director</Text>
              <AcknowledgeControl
                acknowledged={acknowledgedBriefIds.has(TRANSPORTATION_BRIEFING_KEY)}
                onPress={() => acknowledgeBrief(TRANSPORTATION_BRIEFING_KEY)}
              />
            </View>
            {transportationBriefing.map((line, i) => (
              <Text key={i} style={styles.cardBody}>
                {line}
              </Text>
            ))}
          </View>

          {decisionCards.map((item) => (
            <DecisionCard key={item.key} item={item} />
          ))}
          {briefCards.map((item) => (
            <DecisionCard key={item.key} item={item} />
          ))}
          {decisionCards.length === 0 && briefCards.length === 0 && (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>
                Nothing needs your signature this week. Advance the week when you are ready.
              </Text>
            </View>
          )}

          <Pressable style={styles.ghostButton} onPress={() => generateTestTask(db)}>
            <Text style={styles.ghostButtonText}>Generate Test Task</Text>
          </Pressable>
        </View>

        <View style={styles.rightColumn}>
          {selectedRing && (
            <View style={[styles.card, styles.selectionCard, shadow.resting]}>
              <View style={styles.selectionHeaderRow}>
                <Text style={styles.cardTitleSmall}>
                  Slot {selectedRing.slotIndex} — {selectedRing.name}
                </Text>
                <Pressable onPress={() => setSelectedRing(null)}>
                  <Text style={styles.ghostButtonText}>Close</Text>
                </Pressable>
              </View>
              <StatRow
                label="Status"
                value={selectedRing.status === 'active' ? 'Active' : `${Math.round(selectedRing.constructionProgressPercent)}% built`}
              />
              <StatRow label="Energy draw" value={`${Math.round(selectedRingEnergyDraw)} EU / week`} />
              <StatRow label="Crew assigned" value={String(selectedRingCrew)} />
              <StatRow
                label="Weekly contribution"
                value={selectedRingRevenue > 0 ? `$${Math.round(selectedRingRevenue).toLocaleString()}` : '—'}
              />
              <StatRow
                label="Build cost"
                value={
                  isMandatoryRingType(selectedRing.type as RingType)
                    ? 'Mandatory — built with the spindle'
                    : `$${RING_TOTAL_BUILD_COST[selectedRing.type as RingType].toLocaleString()}`
                }
              />
              {selectedRing.status === 'active' && (
                <Pressable style={styles.ghostButton} onPress={() => setFullDetailRing(selectedRing)}>
                  <Text style={styles.ghostButtonText}>Full detail →</Text>
                </Pressable>
              )}
            </View>
          )}

          <View style={[styles.card, shadow.resting]}>
            <View style={styles.energyHeaderRow}>
              <Text style={styles.cardTitleSmall}>Energy</Text>
              <View style={[styles.tag, { backgroundColor: energyTag === 'Shortfall' ? colors.accent2[200] : colors.accent[200] }]}>
                <Text style={[styles.tagText, { color: energyTag === 'Shortfall' ? colors.accent2[800] : colors.accent[800] }]}>
                  {energyTag}
                </Text>
              </View>
            </View>
            <View style={styles.energyNumberRow}>
              <Text style={styles.energyBigNumber}>{Math.round(energySupply).toLocaleString()}</Text>
              <Text style={styles.cardNote}>EU supplied vs {Math.round(energyDemand).toLocaleString()} EU drawn</Text>
            </View>
            <View style={styles.gaugeTrack}>
              <View style={[styles.gaugeFill, { width: energyBarWidth, backgroundColor: energyBarColor }]} />
            </View>
            <Text style={styles.cardNoteSmall}>
              {energySurplus >= 0
                ? `${Math.round(energySurplus).toLocaleString()} EU of headroom`
                : `${Math.abs(Math.round(energySurplus)).toLocaleString()} EU short — rings brown out and guests notice`}
            </Text>
            <StatRow label="PV array expansions purchased" value={String(save.stationEnergy.pvExpansionsPurchased)} />
          </View>

          <View style={[styles.card, shadow.resting]}>
            <Text style={styles.cardTitleSmall}>Stores</Text>
            <View style={styles.storesGrid}>
              <StoreTile
                value={weeksOfFoodWater}
                label="Weeks of food & water"
                note={`${foodWaterOnHand.toLocaleString()} units`}
                warn={weeksOfFoodWater < 4}
              />
              <StoreTile value={fuelOnHand} label="Fuel canisters" note="Jets burn from this" warn={false} />
              <StoreTile value={generatorFuelOnHand} label="Generator fuel" note="Backup only" warn={false} />
              <StoreTile value={alienPodCount} label="Alien energy pods" note="Quark-gluon-plasma" warn={false} />
            </View>
          </View>

          <View style={[styles.card, shadow.resting]}>
            <Text style={styles.cardTitleSmall}>Station</Text>
            <StatRow label="Station worth" value={`$${Math.round(stationWorth).toLocaleString()}`} />
            <StatRow label="Reputation" value={`${Math.round(save.station.reputationGlobal)} / 100`} />
            <StatRow label="Crew" value={`${getTotalCrewCount(save).toLocaleString()} (${save.crewLeaders.length} leaders)`} />
            <StatRow label="Next biweekly payroll" value={`$${Math.round(nextPayroll).toLocaleString()}`} />
            <StatRow label="Tourists on station" value={`${touristsOnStation} / ${touristCapacity}`} />
            <StatRow label="Fleet" value={`${dockedShipCount} docked · ${outboundShips.length} out · ${inboundShips.length} inbound`} />
            <StatRow label="Docking bay" value={`${dockedShipCount} / ${dockingBayCapacity} docked`} />
            <StatRow label="Station mass" value={`${totalStationMassTons.toLocaleString()} t`} />
            <StatRow label="Mass balance" value={`${Math.round(save.station.massBalance * 100)}%`} />
            <StatRow label="Total angular momentum" value={`${Math.round(save.station.totalAngularMomentum).toLocaleString()} kg·m²/s`} />
            <StatRow label="Spindle heat generated" value={`${Math.round(save.spindle.heatGenerated).toLocaleString()} J/tick`} />
            <StatRow label="Spindle heat radiated" value={`${Math.round(save.spindle.heatRadiated).toLocaleString()} J/tick`} />
            <StatRow label="Radiator efficiency" value={`${Math.round(save.spindle.radiatorEfficiency * 100)}%`} />
            <StatRow label="Private suites" value={`${occupiedSuiteCount} / ${save.orbitalSuites.length} owned`} />
            <StatRow label="Achievements" value={`${save.milestones.length} / ${MILESTONE_CATALOG.length} unlocked`} />
          </View>
        </View>
      </View>

      <View style={[styles.card, shadow.resting]}>
        <Text style={styles.cardTitle}>Crew & leadership</Text>
        <StatRow label="Wage multiplier" value={`${save.station.wageMultiplier.toFixed(2)}×`} />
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
          <StatRow label="Next union negotiation" value={save.station.nextUnionNegotiationDate} />
        )}
        <View style={styles.dividerLine} />
        {save.crewLeaders
          .slice()
          .sort((a, b) => CREW_ROLE_LABELS[a.role].localeCompare(CREW_ROLE_LABELS[b.role]))
          .map((leader) => (
            <StatRow
              key={leader.id}
              label={`${CREW_ROLE_LABELS[leader.role]} — ${leader.name}`}
              value={`${leader.tenureWeeks} wk(s)`}
            />
          ))}
      </View>

      <Pressable style={styles.dangerButton} onPress={handleStartNewGame}>
        <Text style={styles.dangerButtonText}>Start a New Game</Text>
      </Pressable>

      <RingTypePicker
        visible={pickerSlot !== null}
        slotIndex={pickerSlot}
        treasury={save.station.treasury}
        onCancel={() => setPickerSlot(null)}
        onSelect={handleSelectRingType}
      />
      <RingDetailModal ring={fullDetailRing} onClose={() => setFullDetailRing(null)} />
    </ScrollView>
  );
}

function logEntryToBrief(entry: StationLogEntry): DecisionCardData {
  return {
    key: entry.id,
    kind: 'brief',
    from: entry.headline,
    title: entry.headline,
    body: entry.body,
    costLabel: '',
    consequence: null,
    approveLabel: '',
    rejectLabel: '',
    onApprove: null,
    onReject: null,
    acknowledged: false,
    onAcknowledge: null,
  };
}

function sourceSenderLabel(source: MorningMeetingTask['source']): string {
  if (source.startsWith('megacorp')) return 'Megacorp';
  if (source.startsWith('pirate')) return 'Security';
  if (source === 'belter-friction') return 'Belter Collective';
  if (source.startsWith('martian')) return 'Martian Colonial Authority';
  if (source === 'science-patent') return 'Science & Education';
  if (source.startsWith('prospecting')) return 'Prospecting';
  if (source.startsWith('vacation')) return 'Crew Office';
  return 'Station Director';
}

// Real per-ring weekly revenue where one exists (tourist-arcade only,
// today's implemented revenue rings) — '—' fallback handled by the caller,
// matching the mockup's own non-revenue-ring dash.
function computeRingWeeklyRevenue(ring: Ring): number {
  if (ring.type !== 'tourist-arcade' || ring.status !== 'active') return 0;
  return ring.levels.reduce((sum, level, i) => sum + level.guestCount * (TOURIST_LEVEL_WEEKLY_RATE[i] ?? 0), 0);
}

function DecisionCard({ item }: { item: DecisionCardData }) {
  return (
    <View style={[styles.card, shadow.resting, { borderLeftWidth: 8, borderLeftColor: KIND_BAR_COLOR[item.kind] }]}>
      <View style={styles.decisionHeaderRow}>
        <View style={[styles.tag, { backgroundColor: KIND_TAG_BG[item.kind] }]}>
          <Text style={[styles.tagText, { color: KIND_TAG_FG[item.kind] }]}>{KIND_LABEL[item.kind]}</Text>
        </View>
        <Text style={styles.cardMeta}>{item.from}</Text>
        {!!item.costLabel && <Text style={styles.decisionCost}>{item.costLabel}</Text>}
        {item.onAcknowledge && <AcknowledgeControl acknowledged={item.acknowledged} onPress={item.onAcknowledge} />}
      </View>
      <Text style={styles.cardTitleSmall}>{item.title}</Text>
      <Text style={styles.cardBody}>{item.body}</Text>
      {item.consequence && <Text style={styles.consequenceText}>If declined: {item.consequence}</Text>}
      {(item.onApprove || item.onReject) && (
        <View style={styles.taskActions}>
          {item.onApprove && (
            <Pressable style={styles.approveButton} onPress={item.onApprove}>
              <Text style={styles.taskActionText}>{item.approveLabel}</Text>
            </Pressable>
          )}
          {item.onReject && (
            <Pressable style={styles.rejectButton} onPress={item.onReject}>
              <Text style={styles.rejectButtonText}>{item.rejectLabel}</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

// space-station-addendum-acknowledged-button.md — informational-only
// briefing items get this instead of Approve/Reject: tapping it swaps the
// button for a checkmark in the same position, for this week only.
function AcknowledgeControl({ acknowledged, onPress }: { acknowledged: boolean; onPress: () => void }) {
  if (acknowledged) {
    return <Text style={styles.acknowledgedCheck}>✓ Acknowledged</Text>;
  }
  return (
    <Pressable style={styles.acknowledgeButton} onPress={onPress}>
      <Text style={styles.acknowledgeButtonText}>Acknowledged</Text>
    </Pressable>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { borderColor: color }]} />
      <Text style={styles.legendLabel}>{label}</Text>
    </View>
  );
}

function StoreTile({ value, label, note, warn }: { value: number; label: string; note: string; warn: boolean }) {
  const color = warn ? colors.accent2[400] : colors.accent[400];
  return (
    <View style={styles.storeTile}>
      <Text style={[styles.storeTileValue, { color }]}>{value.toLocaleString()}</Text>
      <Text style={styles.storeTileLabel}>{label}</Text>
      <Text style={[styles.storeTileNote, { color }]}>{note}</Text>
    </View>
  );
}

function StatRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statRow}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: spacing[6],
    gap: spacing[6],
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing[4],
  },
  cardTitle: {
    fontFamily: font.heading600,
    color: colors.textPrimary,
    fontSize: 19,
  },
  cardTitleSmall: {
    fontFamily: font.heading600,
    color: colors.textPrimary,
    fontSize: 17,
    marginBottom: 6,
  },
  cardNote: {
    color: colors.textSecondary,
    fontSize: 13,
    fontFamily: font.body,
  },
  cardNoteSmall: {
    color: colors.textSecondary,
    fontSize: 12,
    fontFamily: font.body,
    marginTop: 6,
  },
  cardBody: {
    color: colors.textPrimary,
    fontSize: 14,
    fontFamily: font.body,
    marginTop: 2,
    lineHeight: 20,
  },
  cardMeta: {
    color: colors.textSecondary,
    fontSize: 12,
    fontFamily: font.body,
  },
  stationHeaderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    gap: spacing[3],
    marginBottom: spacing[3],
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
    marginLeft: 'auto',
    alignItems: 'center',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: radius.pill,
    borderWidth: 3,
  },
  legendLabel: {
    color: colors.textSecondary,
    fontSize: 12,
    fontFamily: font.body,
  },
  twoColumn: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[6],
  },
  leftColumn: {
    flexBasis: 420,
    flexGrow: 2,
    gap: spacing[3],
  },
  rightColumn: {
    flexBasis: 320,
    flexGrow: 1,
    gap: spacing[3],
  },
  morningMeetingHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing[3],
    flexWrap: 'wrap',
  },
  emptyState: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.neutral[700],
    borderRadius: radius.lg,
    padding: spacing[8],
    alignItems: 'center',
  },
  emptyStateText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontFamily: font.body,
    textAlign: 'center',
  },
  decisionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  decisionCost: {
    marginLeft: 'auto',
    color: colors.accent[400],
    fontSize: 14,
    fontFamily: font.bodySemiBold,
  },
  acknowledgeButton: {
    marginLeft: 'auto',
    backgroundColor: colors.neutral[700],
    borderRadius: radius.md * 0.75,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  acknowledgeButtonText: {
    color: colors.textPrimary,
    fontSize: 12,
    fontFamily: font.bodySemiBold,
  },
  acknowledgedCheck: {
    marginLeft: 'auto',
    color: colors.accent[400],
    fontSize: 12,
    fontFamily: font.bodySemiBold,
  },
  consequenceText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontFamily: font.body,
    fontStyle: 'italic',
    marginTop: spacing[2],
  },
  taskActions: {
    flexDirection: 'row',
    gap: spacing[2],
    marginTop: spacing[3],
  },
  approveButton: {
    flex: 1,
    backgroundColor: colors.accent[500],
    borderRadius: radius.md,
    paddingVertical: 10,
    alignItems: 'center',
  },
  rejectButton: {
    flex: 1,
    borderColor: colors.divider,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: 10,
    alignItems: 'center',
  },
  taskActionText: {
    color: colors.bg,
    fontSize: 13,
    fontFamily: font.bodySemiBold,
  },
  rejectButtonText: {
    color: colors.textPrimary,
    fontSize: 13,
    fontFamily: font.bodySemiBold,
  },
  tag: {
    borderRadius: radius.md * 0.75,
    paddingVertical: 3,
    paddingHorizontal: 10,
  },
  tagText: {
    fontSize: 11,
    fontFamily: font.body,
  },
  selectionCard: {
    backgroundColor: colors.accent[900],
  },
  selectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  energyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  energyNumberRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing[2],
    marginTop: spacing[2],
  },
  energyBigNumber: {
    fontFamily: font.heading700,
    color: colors.accent[400],
    fontSize: 30,
    lineHeight: 32,
  },
  gaugeTrack: {
    height: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.neutral[800],
    marginTop: 10,
    overflow: 'hidden',
  },
  gaugeFill: {
    height: '100%',
    borderRadius: radius.pill,
  },
  storesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  storeTile: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.md,
    padding: spacing[3],
  },
  storeTileValue: {
    fontFamily: font.heading700,
    fontSize: 20,
    lineHeight: 24,
  },
  storeTileLabel: {
    color: colors.textSecondary,
    fontSize: 12,
    fontFamily: font.body,
    lineHeight: 16,
  },
  storeTileNote: {
    fontSize: 11,
    fontFamily: font.body,
    marginTop: 2,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomColor: colors.divider,
    borderBottomWidth: 1,
    gap: spacing[2],
  },
  statLabel: {
    color: colors.textSecondary,
    fontSize: 13,
    fontFamily: font.body,
    flexShrink: 1,
  },
  statValue: {
    color: colors.textPrimary,
    fontSize: 13,
    fontFamily: font.bodySemiBold,
    textAlign: 'right',
  },
  ghostButton: {
    marginTop: spacing[2],
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: spacing[2],
  },
  ghostButtonText: {
    color: colors.accent[400],
    fontSize: 13,
    fontFamily: font.body,
  },
  negotiationNotice: {
    color: colors.accent2[400],
    fontSize: 13,
    fontFamily: font.body,
    fontStyle: 'italic',
    marginTop: spacing[2],
    marginBottom: spacing[2],
  },
  dividerLine: {
    height: 1,
    backgroundColor: colors.divider,
    marginVertical: spacing[3],
  },
  dangerButton: {
    borderColor: '#c0392b',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  dangerButtonText: {
    color: '#e57373',
    fontSize: 13,
    fontFamily: font.bodySemiBold,
  },
});
