import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { SaveGame, Ship } from '../types';
import {
  PROPELLANT_REQUIREMENT,
  MINING_CRAFT_PRICE,
  MAX_TRANSPORTS_BY_DIFFICULTY,
  computeMiningCraftSellValue,
  isMiningShipType,
} from '../engine/mining';
import {
  computeDockingBayCapacity,
  countDockedShips,
  DOCKING_BAY_EXPANSION_COST,
  DOCKING_BAY_CAPACITY_PER_TIER,
} from '../engine/dockingBay';
import { getInventoryQuantity } from '../engine/inventory';
import { formatShipDisplayName } from '../engine/shipNames';
import { useGameStore } from '../store/gameStore';
import type { SqlDatabase } from '../data/sqlite/types';
import { colors, spacing, radius, shadow, font } from './theme';

interface MiningOperationsScreenProps {
  db: SqlDatabase;
  save: SaveGame;
}

const OUTBOUND_STATUSES = new Set(['outbound-luna', 'outbound-belt', 'mining-luna', 'mining-belt']);
const INBOUND_STATUSES = new Set(['inbound-luna', 'inbound-belt']);

export default function MiningOperationsScreen({ db, save }: MiningOperationsScreenProps) {
  const insets = useSafeAreaInsets();
  const dispatchShip = useGameStore((s) => s.dispatchShip);
  const buyMiningCraft = useGameStore((s) => s.buyMiningCraft);
  const sellMiningCraft = useGameStore((s) => s.sellMiningCraft);
  const expandDockingBay = useGameStore((s) => s.expandDockingBay);
  const [lunaQuantity, setLunaQuantity] = useState(1);
  const [beltQuantity, setBeltQuantity] = useState(1);

  const miningShips = save.ships.filter((s) => isMiningShipType(s.type));
  // "Total transports owned" excludes sold craft — those are no longer
  // part of the fleet, just a historical row kept for the id/loop record
  // (mining-operations.md section 5).
  const ownedShips = miningShips.filter((s) => s.status !== 'sold');
  const docked = miningShips.filter((s) => s.status === 'docked');
  const outbound = miningShips.filter((s) => OUTBOUND_STATUSES.has(s.status));
  const inbound = miningShips.filter((s) => INBOUND_STATUSES.has(s.status));
  const worn = miningShips.filter((s) => s.status === 'worn');
  // space-station-addendum-docking-bay-capacity.md — mining craft only,
  // matching this screen's scope; the shared pool (all ship types) is
  // also surfaced station-wide on the Status screen's Fleet section.
  const waitingToDock = miningShips.filter((s) => s.status === 'waiting-to-dock');
  const inboundValue = inbound.reduce((sum, s) => sum + (s.estimatedCargoValue ?? 0), 0);
  const totalLoopsCompleted = miningShips.reduce((sum, s) => sum + s.commerceLoopsCompleted, 0);

  const waterTanks = getInventoryQuantity(save.stationInventory, PROPELLANT_REQUIREMENT.luna.itemType);
  const leadTanks = getInventoryQuantity(save.stationInventory, PROPELLANT_REQUIREMENT.belt.itemType);

  const maxTransports = MAX_TRANSPORTS_BY_DIFFICULTY[save.station.difficulty];
  const atFleetCap = maxTransports !== null && ownedShips.length >= maxTransports;

  const dockingBayCapacity = computeDockingBayCapacity(save.rings);
  const dockedShipCount = countDockedShips(save.ships);

  const handleDispatch = async (shipId: string) => {
    try {
      const error = await dispatchShip(db, shipId);
      if (error) Alert.alert('Cannot dispatch', error);
    } catch (err) {
      Alert.alert('Dispatch failed', err instanceof Error ? err.message : String(err));
    }
  };

  const handleBuyMiningCraft = async (destination: 'luna' | 'belt', quantity: number) => {
    try {
      for (let i = 0; i < quantity; i++) {
        const error = await buyMiningCraft(db, destination);
        if (error) {
          Alert.alert('Cannot buy', error);
          return;
        }
      }
    } catch (err) {
      Alert.alert('Purchase failed', err instanceof Error ? err.message : String(err));
    }
  };

  const handleSell = async (shipId: string) => {
    try {
      const error = await sellMiningCraft(db, shipId);
      if (error) Alert.alert('Cannot sell', error);
    } catch (err) {
      Alert.alert('Sale failed', err instanceof Error ? err.message : String(err));
    }
  };

  const handleExpandDockingBay = async () => {
    try {
      const error = await expandDockingBay(db);
      if (error) Alert.alert('Cannot expand', error);
    } catch (err) {
      Alert.alert('Expansion failed', err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>Mining Operations</Text>
        <Text style={styles.treasury}>${save.station.treasury.toLocaleString()}</Text>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing[6], paddingLeft: insets.left + spacing[6], paddingRight: insets.right + spacing[6] },
        ]}
      >
          <Section title="Fleet summary">
            <StatRow
              label="Total transports owned"
              value={maxTransports !== null ? `${ownedShips.length} / ${maxTransports}` : String(ownedShips.length)}
            />
            <StatRow label="Docked" value={String(docked.length)} />
            <StatRow label="Outbound / mining" value={String(outbound.length)} />
            <StatRow label="Inbound" value={String(inbound.length)} />
            <StatRow label="Worn (eligible for sale)" value={String(worn.length)} />
            <StatRow label="Commerce loops completed" value={totalLoopsCompleted.toLocaleString()} />
            <StatRow label="Inbound cargo value (est.)" value={`$${Math.round(inboundValue).toLocaleString()}`} />
            <StatRow label="Water propellant tanks" value={String(waterTanks)} />
            <StatRow label="Lead-208 propellant tanks" value={String(leadTanks)} />
          </Section>

          <Section title="Docking bay">
            {/* space-station-addendum-docking-bay-capacity.md — a shared
                pool across every ship type that docks, not just mining
                craft, so this reads from the whole fleet even though the
                rest of this screen is mining-only. */}
            <StatRow label="Docked" value={`${dockedShipCount} / ${dockingBayCapacity}`} />
            <Pressable style={styles.dispatchButton} onPress={handleExpandDockingBay}>
              <Text style={styles.dispatchButtonText}>
                Expand Docking Bay (+{DOCKING_BAY_CAPACITY_PER_TIER} capacity, ${DOCKING_BAY_EXPANSION_COST.toLocaleString()})
              </Text>
            </Pressable>
          </Section>

          <Section title="Buy mining craft">
            {/* space-station-mining-operations.md section 4a — a craft's
                destination is now fixed at purchase time. */}
            {atFleetCap && (
              <Text style={styles.emptyHint}>Fleet is at its maximum of {maxTransports} transports for this difficulty.</Text>
            )}
            <View style={styles.buyCraftRow}>
              <BuyCraftControl
                label="Luna mining craft"
                price={MINING_CRAFT_PRICE}
                quantity={lunaQuantity}
                onChangeQuantity={setLunaQuantity}
                onBuy={() => handleBuyMiningCraft('luna', lunaQuantity)}
              />
              <BuyCraftControl
                label="Belt mining craft"
                price={MINING_CRAFT_PRICE}
                quantity={beltQuantity}
                onChangeQuantity={setBeltQuantity}
                onBuy={() => handleBuyMiningCraft('belt', beltQuantity)}
              />
            </View>
          </Section>

          <Section title="Docked transports">
            {docked.length === 0 ? (
              <Text style={styles.emptyHint}>No transports currently docked.</Text>
            ) : (
              docked.map((ship) => (
                <View key={ship.id} style={styles.shipCard}>
                  <Text style={styles.shipName}>{formatShipDisplayName(ship.idInteger, ship.callsign)}</Text>
                  <Text style={styles.shipDetail}>
                    {ship.type === 'luna-mining-craft' ? 'Luna craft' : 'Belt craft'} —{' '}
                    {ship.commerceLoopsCompleted} loop(s) completed — $
                    {Math.round(ship.lifetimeValueDelivered).toLocaleString()} lifetime
                  </Text>
                  <View style={styles.dispatchRow}>
                    <Pressable style={styles.dispatchButton} onPress={() => handleDispatch(ship.id)}>
                      <Text style={styles.dispatchButtonText}>
                        Dispatch to {ship.type === 'luna-mining-craft' ? 'Luna' : 'Belt'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ))
            )}
          </Section>

          <Section title="Waiting to dock">
            {/* space-station-addendum-docking-bay-capacity.md — a ship
                that arrived to a full bay; never lost, turned away, or
                forced to dock, just holding until a slot opens up
                (a redispatch, an expansion, or a seizure freeing one). */}
            {waitingToDock.length === 0 ? (
              <Text style={styles.emptyHint}>No transports currently waiting.</Text>
            ) : (
              waitingToDock.map((ship) => (
                <View key={ship.id} style={styles.shipCard}>
                  <Text style={styles.shipName}>{formatShipDisplayName(ship.idInteger, ship.callsign)}</Text>
                  <Text style={styles.shipDetail}>
                    {ship.type === 'luna-mining-craft' ? 'Luna craft' : 'Belt craft'} — holding for a docking slot
                  </Text>
                </View>
              ))
            )}
          </Section>

          <Section title="Worn transports — eligible for sale">
            {/* space-station-mining-operations.md section 5 — a transport
                that reached its commerce-loop wear threshold, offered here
                at its depreciated value rather than re-dispatchable. */}
            {worn.length === 0 ? (
              <Text style={styles.emptyHint}>No worn transports currently.</Text>
            ) : (
              worn.map((ship) => (
                <View key={ship.id} style={styles.shipCard}>
                  <Text style={styles.shipName}>{formatShipDisplayName(ship.idInteger, ship.callsign)}</Text>
                  <Text style={styles.shipDetail}>
                    {ship.type === 'luna-mining-craft' ? 'Luna craft' : 'Belt craft'} —{' '}
                    {ship.commerceLoopsCompleted} loop(s) completed — $
                    {Math.round(ship.lifetimeValueDelivered).toLocaleString()} lifetime
                  </Text>
                  <View style={styles.dispatchRow}>
                    <Pressable style={styles.dispatchButton} onPress={() => handleSell(ship.id)}>
                      <Text style={styles.dispatchButtonText}>
                        Sell (${Math.round(computeMiningCraftSellValue(ship)).toLocaleString()})
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ))
            )}
          </Section>

          <Section title="Outbound / mining">
            {outbound.length === 0 ? (
              <Text style={styles.emptyHint}>No transports outbound.</Text>
            ) : (
              outbound.map((ship) => <ShipStatusRow key={ship.id} ship={ship} />)
            )}
          </Section>

          <Section title="Inbound">
            {inbound.length === 0 ? (
              <Text style={styles.emptyHint}>No transports inbound.</Text>
            ) : (
              inbound.map((ship) => <ShipStatusRow key={ship.id} ship={ship} />)
            )}
          </Section>
      </ScrollView>
    </View>
  );
}

function BuyCraftControl({
  label,
  price,
  quantity,
  onChangeQuantity,
  onBuy,
}: {
  label: string;
  price: number;
  quantity: number;
  onChangeQuantity: (quantity: number) => void;
  onBuy: () => void;
}) {
  return (
    <View style={styles.buyCraftCard}>
      <Text style={styles.shipName}>{label}</Text>
      <Text style={styles.shipDetail}>${price.toLocaleString()} each</Text>
      <View style={styles.stepper}>
        <Pressable style={styles.stepperButton} onPress={() => onChangeQuantity(Math.max(1, quantity - 1))}>
          <Text style={styles.stepperButtonText}>-</Text>
        </Pressable>
        <Text style={styles.stepperValue}>{quantity}</Text>
        <Pressable style={styles.stepperButton} onPress={() => onChangeQuantity(quantity + 1)}>
          <Text style={styles.stepperButtonText}>+</Text>
        </Pressable>
      </View>
      <Pressable style={styles.dispatchButton} onPress={onBuy}>
        <Text style={styles.dispatchButtonText}>Buy (${(price * quantity).toLocaleString()})</Text>
      </Pressable>
    </View>
  );
}

function ShipStatusRow({ ship }: { ship: Ship }) {
  return (
    <View style={styles.shipCard}>
      <Text style={styles.shipName}>{formatShipDisplayName(ship.idInteger, ship.callsign)}</Text>
      <Text style={styles.shipDetail}>
        {STATUS_LABELS[ship.status] ?? ship.status} — ETA {ship.weeksUntilArrival} week(s)
      </Text>
      {ship.estimatedCargoValue !== null && (
        <Text style={styles.shipDetail}>Cargo est. ${Math.round(ship.estimatedCargoValue).toLocaleString()}</Text>
      )}
    </View>
  );
}

const STATUS_LABELS: Record<string, string> = {
  'outbound-luna': 'Outbound to Luna',
  'outbound-belt': 'Outbound to Belt',
  'mining-luna': 'Mining at Luna',
  'mining-belt': 'Mining at Belt',
  'inbound-luna': 'Inbound from Luna',
  'inbound-belt': 'Inbound from Belt',
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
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
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing[4],
    paddingHorizontal: spacing[6],
    borderBottomColor: colors.divider,
    borderBottomWidth: 1,
    backgroundColor: colors.surface,
  },
  title: {
    fontFamily: font.heading600,
    color: colors.textPrimary,
    fontSize: 18,
  },
  treasury: {
    color: colors.accent[400],
    fontSize: 15,
    fontFamily: font.bodySemiBold,
  },
  content: {
    padding: spacing[6],
  },
  section: {
    marginBottom: spacing[6],
  },
  sectionTitle: {
    fontFamily: font.heading600,
    color: colors.accent[500],
    fontSize: 13,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: spacing[2],
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    borderBottomColor: colors.divider,
    borderBottomWidth: 1,
  },
  statLabel: {
    color: colors.textSecondary,
    fontSize: 14,
    fontFamily: font.body,
  },
  statValue: {
    color: colors.textPrimary,
    fontSize: 14,
    fontFamily: font.bodySemiBold,
  },
  emptyHint: {
    color: colors.neutral[500],
    fontSize: 13,
    fontFamily: font.body,
    fontStyle: 'italic',
  },
  shipCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing[3],
    marginBottom: spacing[2],
    ...shadow.resting,
  },
  shipName: {
    color: colors.textPrimary,
    fontSize: 14,
    fontFamily: font.bodySemiBold,
  },
  shipDetail: {
    color: colors.textSecondary,
    fontSize: 13,
    fontFamily: font.body,
    marginTop: 2,
  },
  dispatchRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: spacing[3],
  },
  dispatchButton: {
    flex: 1,
    backgroundColor: colors.accent[500],
    borderRadius: radius.md,
    paddingVertical: 8,
    alignItems: 'center',
  },
  dispatchButtonText: {
    color: colors.bg,
    fontSize: 13,
    fontFamily: font.bodySemiBold,
  },
  buyCraftRow: {
    flexDirection: 'row',
    gap: spacing[2],
  },
  buyCraftCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing[3],
    ...shadow.resting,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginVertical: spacing[3],
  },
  stepperButton: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    borderColor: colors.divider,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperButtonText: {
    color: colors.textPrimary,
    fontSize: 16,
    fontFamily: font.bodySemiBold,
  },
  stepperValue: {
    color: colors.textPrimary,
    fontSize: 15,
    fontFamily: font.bodySemiBold,
    minWidth: 20,
    textAlign: 'center',
  },
});
