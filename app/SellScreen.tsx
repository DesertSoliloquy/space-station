import { Alert, ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { SaveGame, StationInventoryItem } from '../types';
import { isSellableItemType, computeStationInventoryItemSellValue, SELLABLE_ITEM_LABELS } from '../engine/inventory';
import { weeksBetween } from '../engine/gameDate';
import { useGameStore } from '../store/gameStore';
import type { SqlDatabase } from '../data/sqlite/types';
import { colors, spacing, radius, shadow, font } from './theme';

interface SellScreenProps {
  db: SqlDatabase;
  save: SaveGame;
}

// space-station-fix-expand-sell-screen.md / space-station-economics.md
// section 14 — the general Sell screen, previously built (mining craft
// only, via MiningOperationsScreen) but never given its own reachable
// entry point covering the rest of the sellable pool. Listing an item
// creates a pending morning-meeting task rather than selling immediately
// ("Staff meeting approval is required before selling") — approve/reject
// it from the Status tab's Morning Meeting card, same as any other task.
export default function SellScreen({ db, save }: SellScreenProps) {
  const insets = useSafeAreaInsets();
  const listItemForSale = useGameStore((s) => s.listItemForSale);

  const sellableItems = save.stationInventory
    .filter((item) => isSellableItemType(item.itemType) && item.quantity > 0)
    .sort((a, b) => (SELLABLE_ITEM_LABELS[a.itemType] ?? a.itemType).localeCompare(SELLABLE_ITEM_LABELS[b.itemType] ?? b.itemType));

  const handleList = async (item: StationInventoryItem) => {
    const error = await listItemForSale(db, item.id);
    if (error) Alert.alert('Cannot list for sale', error);
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>Sell Screen</Text>
        <Text style={styles.treasury}>${Math.round(save.station.treasury).toLocaleString()}</Text>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing[6], paddingLeft: insets.left + spacing[6], paddingRight: insets.right + spacing[6] },
        ]}
      >
        <Text style={styles.sectionNote}>
          Obsolete and worn equipment the station no longer needs. There's always a buyer — items depreciate from
          their purchase price based on condition and age. Listing an item sends it to the next morning meeting for
          approval.
        </Text>

        {sellableItems.length === 0 ? (
          <Text style={styles.emptyHint}>Nothing to sell right now.</Text>
        ) : (
          sellableItems.map((item) => {
            const label = SELLABLE_ITEM_LABELS[item.itemType] ?? item.itemType;
            const sellValue = computeStationInventoryItemSellValue(item, save.station.currentDate);
            const ageWeeks = weeksBetween(item.acquiredDate, save.station.currentDate);
            return (
              <View key={item.id} style={styles.itemCard}>
                <View style={styles.itemHeaderRow}>
                  <Text style={styles.itemLabel}>{label}</Text>
                  {item.quantity > 1 && <Text style={styles.itemQuantity}>×{item.quantity}</Text>}
                </View>
                <View style={styles.itemStatsRow}>
                  <Text style={styles.itemStat}>{Math.round(item.condition * 100)}% condition</Text>
                  <Text style={styles.itemStat}>{ageWeeks} week{ageWeeks === 1 ? '' : 's'} old</Text>
                </View>
                <View style={styles.itemFooterRow}>
                  <Text style={styles.sellPrice}>${Math.round(sellValue).toLocaleString()}</Text>
                  {item.isListed ? (
                    <View style={styles.pendingBadge}>
                      <Text style={styles.pendingBadgeText}>Pending approval</Text>
                    </View>
                  ) : (
                    <Pressable style={styles.sellButton} onPress={() => handleList(item)}>
                      <Text style={styles.sellButtonText}>List for sale</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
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
  sectionNote: {
    color: colors.textSecondary,
    fontSize: 13,
    fontFamily: font.body,
    lineHeight: 18,
    marginBottom: spacing[4],
  },
  emptyHint: {
    color: colors.neutral[500],
    fontSize: 13,
    fontFamily: font.body,
    fontStyle: 'italic',
  },
  itemCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing[3],
    marginBottom: spacing[3],
    ...shadow.resting,
  },
  itemHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemLabel: {
    color: colors.textPrimary,
    fontSize: 15,
    fontFamily: font.bodySemiBold,
  },
  itemQuantity: {
    color: colors.textSecondary,
    fontSize: 13,
    fontFamily: font.body,
  },
  itemStatsRow: {
    flexDirection: 'row',
    gap: spacing[3],
    marginTop: 4,
  },
  itemStat: {
    color: colors.textSecondary,
    fontSize: 13,
    fontFamily: font.body,
  },
  itemFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing[3],
  },
  sellPrice: {
    color: colors.accent[400],
    fontSize: 18,
    fontFamily: font.heading600,
  },
  sellButton: {
    backgroundColor: colors.accent[500],
    borderRadius: radius.md,
    paddingVertical: 8,
    paddingHorizontal: spacing[4],
  },
  sellButtonText: {
    color: colors.bg,
    fontSize: 13,
    fontFamily: font.bodySemiBold,
  },
  pendingBadge: {
    backgroundColor: colors.neutral[200],
    borderRadius: radius.pill,
    paddingVertical: 6,
    paddingHorizontal: spacing[3],
  },
  pendingBadgeText: {
    color: colors.neutral[800],
    fontSize: 12,
    fontFamily: font.bodySemiBold,
  },
});
