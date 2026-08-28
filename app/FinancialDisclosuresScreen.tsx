import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { SaveGame, FactionName } from '../types';
import { colors, spacing, radius, shadow, font } from './theme';

interface FinancialDisclosuresScreenProps {
  save: SaveGame;
}

const FACTION_LABELS: Record<FactionName, string> = {
  soviet: 'Soviet',
  chinese: 'Chinese',
  'earthling-us': 'Earthling/US',
  'european-consortium': 'European Consortium',
  megacorp: 'Megacorp',
  lunan: 'Lunan',
  'belter-collective': 'Belter/Asteroid Collective',
  'martian-colonial-authority': 'Martian Colonial Authority',
  'luddite-enclave': 'Luddite Enclave',
  'automated-ai-station': 'Automated/AI Station',
  'pirates-smugglers': 'Pirates/Smugglers',
  'space-aliens': 'Space Aliens',
  'anti-space-earth-lobby': 'Anti-Space Earth Lobby',
};

// space-station-content-design.md Part 3: "Law mandates public financial
// disclosures from all stations, viewable by the player for comparison
// against rivals." A lightweight comparison display, not a simulated
// rival economy — per space-station-phase7b-events-factions.md.
export default function FinancialDisclosuresScreen({ save }: FinancialDisclosuresScreenProps) {
  const insets = useSafeAreaInsets();
  const thisWeekIncome = save.budgetLedger
    .filter((e) => e.date === save.station.currentDate && e.direction === 'income')
    .reduce((sum, e) => sum + e.amount, 0);
  const thisWeekExpense = save.budgetLedger
    .filter((e) => e.date === save.station.currentDate && e.direction === 'expense')
    .reduce((sum, e) => sum + e.amount, 0);
  const netWeeklyIncome = thisWeekIncome - thisWeekExpense;

  const rivals = save.factions.filter((f) => f.publishedTreasury !== null);

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>Financial Disclosures</Text>
      </View>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing[6], paddingLeft: insets.left + spacing[6], paddingRight: insets.right + spacing[6] },
        ]}
      >
          <View style={styles.card}>
            <Text style={styles.stationName}>{save.station.name} (you)</Text>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Treasury</Text>
              <Text style={styles.rowValue}>${Math.round(save.station.treasury).toLocaleString()}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Net weekly income (this week)</Text>
              <Text style={styles.rowValue}>${Math.round(netWeeklyIncome).toLocaleString()}</Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>Rival Published Figures</Text>
          {rivals.map((faction) => (
            <View key={faction.id} style={styles.card}>
              <Text style={styles.stationName}>{FACTION_LABELS[faction.name]}</Text>
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Published treasury</Text>
                <Text style={styles.rowValue}>${Math.round(faction.publishedTreasury ?? 0).toLocaleString()}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Published weekly income</Text>
                <Text style={styles.rowValue}>${Math.round(faction.publishedWeeklyIncome ?? 0).toLocaleString()}</Text>
              </View>
            </View>
          ))}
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
    paddingVertical: spacing[4],
    paddingHorizontal: spacing[6],
    borderBottomColor: colors.divider,
    borderBottomWidth: 1,
    backgroundColor: colors.surface,
  },
  title: {
    fontFamily: font.heading700,
    color: colors.textPrimary,
    fontSize: 18,
  },
  content: {
    padding: spacing[6],
  },
  sectionTitle: {
    fontFamily: font.heading600,
    color: colors.accent[500],
    fontSize: 13,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginTop: spacing[2],
    marginBottom: spacing[3],
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing[3],
    marginBottom: spacing[3],
    ...shadow.resting,
  },
  stationName: {
    color: colors.textPrimary,
    fontSize: 15,
    fontFamily: font.bodySemiBold,
    marginBottom: spacing[2],
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  rowLabel: {
    color: colors.textSecondary,
    fontSize: 13,
    fontFamily: font.body,
  },
  rowValue: {
    color: colors.accent[400],
    fontSize: 13,
    fontFamily: font.bodySemiBold,
  },
});
