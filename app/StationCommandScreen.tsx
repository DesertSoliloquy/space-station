import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { SaveGame } from '../types';
import { formatStationDirectorTitle } from '../engine/titles';
import { useGameStore } from '../store/gameStore';
import type { SqlDatabase } from '../data/sqlite/types';
import { colors, spacing, radius, shadow, font } from './theme';
import StatusTab from './StatusTab';
import PurchasingTab from './PurchasingTab';
import MiningOperationsScreen from './MiningOperationsScreen';
import StationNewsScreen from './StationNewsScreen';
import FinancialDisclosuresScreen from './FinancialDisclosuresScreen';
import AchievementsScreen from './AchievementsScreen';
import SellScreen from './SellScreen';

interface StationCommandScreenProps {
  save: SaveGame;
  db: SqlDatabase;
}

type ActiveTab = 'status' | 'purchasing' | 'sell' | 'mining' | 'news' | 'financials' | 'achievements';

const TABS: { id: ActiveTab; label: string }[] = [
  { id: 'status', label: 'Status' },
  { id: 'purchasing', label: 'Purchasing' },
  { id: 'sell', label: 'Sell' },
  { id: 'mining', label: 'Mining' },
  { id: 'news', label: 'News' },
  { id: 'financials', label: 'Financials' },
  { id: 'achievements', label: 'Achievements' },
];

// Station Command redesign — replaces StatusScreen.tsx as the top-level
// post-login screen. Owns the header (station name/director, week/date/
// cash, Advance week, the Status/Purchasing tab switcher) and which tab is
// active; Purchasing is a tab now, not a modal opened over the Status
// screen.
export default function StationCommandScreen({ save, db }: StationCommandScreenProps) {
  const insets = useSafeAreaInsets();
  const advanceOneWeek = useGameStore((s) => s.advanceOneWeek);
  const isAdvancingWeek = useGameStore((s) => s.isAdvancingWeek);
  const [activeTab, setActiveTab] = useState<ActiveTab>('status');

  // space-station-addendum-achievements.md — engine/tick.ts's
  // runWeeklyTick runs checkMilestones() as a safety-net checkpoint but
  // doesn't surface newly-unlocked entries in its return value, so this
  // diffs milestones.length against the store's freshest state, same
  // pattern as PurchasingTab's own purchase-triggered check.
  const handleAdvanceWeek = async () => {
    const milestonesBefore = save.milestones.length;
    await advanceOneWeek(db);
    const current = useGameStore.getState().save?.milestones ?? [];
    if (current.length > milestonesBefore) {
      const newest = current[current.length - 1];
      Alert.alert(`Achievement Unlocked: ${newest.title}`, newest.flavorText);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={[styles.header, { paddingLeft: spacing[6] + insets.left, paddingRight: spacing[6] + insets.right }]}>
        <View style={styles.identity}>
          <Text style={styles.stationName}>{save.station.name}</Text>
          <Text style={styles.directorTitle}>{formatStationDirectorTitle(save.station.stationDirectorName)}</Text>
        </View>

        <View style={styles.tabSwitcher}>
          {TABS.map((tab) => (
            <Pressable
              key={tab.id}
              style={[styles.tabButton, activeTab === tab.id && styles.tabButtonActive]}
              onPress={() => setActiveTab(tab.id)}
            >
              <Text style={[styles.tabButtonText, activeTab === tab.id && styles.tabButtonTextActive]}>
                {tab.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.headerRight}>
          <View style={styles.headerStat}>
            <Text style={styles.headerStatLabel}>Date</Text>
            <Text style={styles.headerStatValue}>{save.station.currentDate}</Text>
          </View>
          <View style={styles.headerDivider} />
          <View style={styles.headerStat}>
            <Text style={styles.headerStatLabel}>Cash on hand</Text>
            <Text style={styles.headerCash}>${Math.round(save.station.treasury).toLocaleString()}</Text>
          </View>
          <Pressable
            style={[styles.advanceButton, shadow.emphasis, isAdvancingWeek && styles.advanceButtonDisabled]}
            onPress={handleAdvanceWeek}
            disabled={isAdvancingWeek}
          >
            <Text style={styles.advanceButtonText}>{isAdvancingWeek ? 'Advancing…' : 'Advance week'}</Text>
          </Pressable>
        </View>
      </View>

      {activeTab === 'status' && <StatusTab save={save} db={db} />}
      {activeTab === 'purchasing' && (
        <PurchasingTab
          db={db}
          treasury={save.station.treasury}
          orbitalSuites={save.orbitalSuites}
          stationInventory={save.stationInventory}
          milestones={save.milestones}
        />
      )}
      {activeTab === 'sell' && <SellScreen db={db} save={save} />}
      {activeTab === 'mining' && <MiningOperationsScreen db={db} save={save} />}
      {activeTab === 'news' && <StationNewsScreen save={save} />}
      {activeTab === 'financials' && <FinancialDisclosuresScreen save={save} />}
      {activeTab === 'achievements' && <AchievementsScreen milestones={save.milestones} />}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing[6],
    paddingVertical: spacing[4],
    paddingHorizontal: spacing[6],
    backgroundColor: colors.surface,
    borderBottomColor: colors.divider,
    borderBottomWidth: 1,
  },
  identity: {
    minWidth: 0,
  },
  stationName: {
    fontFamily: font.heading700,
    color: colors.textPrimary,
    fontSize: 22,
    lineHeight: 26,
  },
  directorTitle: {
    color: colors.textSecondary,
    fontSize: 13,
    fontFamily: font.body,
    marginTop: 2,
  },
  tabSwitcher: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    backgroundColor: colors.bg,
    borderRadius: radius.pill,
    padding: 4,
  },
  tabButton: {
    borderRadius: radius.pill,
    paddingVertical: 8,
    paddingHorizontal: 18,
  },
  tabButtonActive: {
    backgroundColor: colors.accent[500],
  },
  tabButtonText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontFamily: font.body,
  },
  tabButtonTextActive: {
    color: colors.bg,
    fontFamily: font.bodySemiBold,
  },
  headerRight: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  headerStat: {
    alignItems: 'flex-end',
  },
  headerStatLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    letterSpacing: 0.6,
    fontFamily: font.body,
  },
  headerStatValue: {
    color: colors.textPrimary,
    fontSize: 15,
    fontFamily: font.bodySemiBold,
  },
  headerCash: {
    fontFamily: font.heading700,
    color: colors.accent[400],
    fontSize: 22,
    lineHeight: 24,
  },
  headerDivider: {
    width: 1,
    height: 36,
    backgroundColor: colors.divider,
  },
  advanceButton: {
    backgroundColor: colors.accent[500],
    borderRadius: radius.md,
    paddingVertical: 10,
    paddingHorizontal: 18,
  },
  advanceButtonDisabled: {
    backgroundColor: colors.accent[700],
    opacity: 0.6,
  },
  advanceButtonText: {
    color: colors.bg,
    fontSize: 14,
    fontFamily: font.bodySemiBold,
  },
});
