import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { SaveGame, FactionName } from '../types';

interface FinancialDisclosuresScreenProps {
  visible: boolean;
  save: SaveGame;
  onClose: () => void;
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
export default function FinancialDisclosuresScreen({ visible, save, onClose }: FinancialDisclosuresScreenProps) {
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
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View
        style={[
          styles.screen,
          { paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right },
        ]}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Financial Disclosures</Text>
        </View>
        <ScrollView contentContainerStyle={styles.content}>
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
        <Pressable style={styles.closeButton} onPress={onClose}>
          <Text style={styles.closeButtonText}>Close</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#05070c',
  },
  header: {
    padding: 20,
    paddingTop: 50,
    borderBottomColor: '#1a2231',
    borderBottomWidth: 1,
  },
  title: {
    fontFamily: 'Orbitron_700Bold',
    color: '#e8f4ff',
    fontSize: 18,
  },
  content: {
    padding: 20,
  },
  sectionTitle: {
    fontFamily: 'Orbitron_600SemiBold',
    color: '#4ea8de',
    fontSize: 13,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginTop: 8,
    marginBottom: 10,
  },
  card: {
    borderColor: '#2a3444',
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
  },
  stationName: {
    color: '#e8f4ff',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  rowLabel: {
    color: '#cfe8ff',
    fontSize: 13,
  },
  rowValue: {
    color: '#9fd48a',
    fontSize: 13,
    fontWeight: '600',
  },
  closeButton: {
    padding: 16,
    alignItems: 'center',
    borderTopColor: '#1a2231',
    borderTopWidth: 1,
  },
  closeButtonText: {
    color: '#8a94a6',
    fontSize: 14,
  },
});
