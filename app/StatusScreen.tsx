import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { SaveGame } from '../types';
import { formatStationDirectorTitle } from '../engine/titles';

interface StatusScreenProps {
  save: SaveGame;
}

// space-station-phase3-start-status-screens.md: full field layout from
// space-station-screens.md section 2. Per that phase's explicit scope note,
// only game date, treasury, crew count/tenure, and the director name are
// wired to real data — every other field (rings, mass/momentum physics,
// heat radiator, attitude jets, station worth, food/water/fuel, reputation,
// fleet, suites, other purchase counts) is a clearly-labeled placeholder,
// since those systems don't exist yet.
const PLACEHOLDER = '—';

export default function StatusScreen({ save }: StatusScreenProps) {
  const insets = useSafeAreaInsets();
  const crewLeaderCount = save.crewLeaders.length;
  const crewPoolCount = save.crewPools.reduce((sum, pool) => sum + pool.count, 0);
  const totalCrewTenureWeeks = save.crewLeaders.reduce((sum, leader) => sum + leader.tenureWeeks, 0);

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
        <StatField label="Station worth" value={PLACEHOLDER} />
        <StatField label="Reputation" value={PLACEHOLDER} />
      </Section>

      <Section title="Crew">
        <StatField label="Crew count" value={`${crewLeaderCount} leader(s), ${crewPoolCount} pool`} />
        <StatField label="Combined leader tenure" value={`${totalCrewTenureWeeks} week(s)`} />
        <StatField label="Additional crew needed" value={PLACEHOLDER} />
      </Section>

      <Section title="Rings">
        <StatField label="Rings completed" value={PLACEHOLDER} />
      </Section>

      <Section title="Station physics">
        <StatField label="Station mass" value={PLACEHOLDER} />
        <StatField label="Mass balance" value={PLACEHOLDER} />
        <StatField label="Total angular momentum" value={PLACEHOLDER} />
        <StatField label="Heat radiator efficiency" value={PLACEHOLDER} />
        <StatField label="Attitude jets — Newtons required" value={PLACEHOLDER} />
        <StatField label="Attitude jets — Newtons applied" value={PLACEHOLDER} />
        <StatField label="Attitude jets — remainder" value={PLACEHOLDER} />
        <StatField label="Ticks to correction" value={PLACEHOLDER} />
      </Section>

      <Section title="Resources">
        <StatField label="Food on hand" value={PLACEHOLDER} />
        <StatField label="Water on hand" value={PLACEHOLDER} />
        <StatField label="Fuel" value={PLACEHOLDER} />
      </Section>

      <Section title="Fleet & suites">
        <StatField label="Ships docked" value={PLACEHOLDER} />
        <StatField label="Ships outbound to mining" value={PLACEHOLDER} />
        <StatField label="Ships inbound from mining" value={PLACEHOLDER} />
        <StatField label="Inbound mineral value" value={PLACEHOLDER} />
        <StatField label="Private suite occupancy" value={PLACEHOLDER} />
      </Section>

      <Section title="Other">
        <StatField label="Other purchase-item counts" value={PLACEHOLDER} />
        {save.station.difficulty === 'easy' && (
          <Text style={styles.easyHint}>
            New station? A tourist-arcade ring is a strong first build for steady income.
          </Text>
        )}
      </Section>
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
});
