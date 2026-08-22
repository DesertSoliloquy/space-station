import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { SaveGame, StationLogCategory } from '../types';
import { DOT_GRADIENT_COLORS, EMPTY_DOT_COLOR } from '../engine/stationNews';
import { FIDGEWICK_IMAGES } from './fidgewickArt';
import { ALIEN_IMAGES } from './alienArt';

const STATION_LOG_IMAGES = { ...FIDGEWICK_IMAGES, ...ALIEN_IMAGES };

interface StationNewsScreenProps {
  visible: boolean;
  save: SaveGame;
  onClose: () => void;
}

const CATEGORY_LABELS: Record<StationLogCategory, string> = {
  'crew-morale': 'Crew Morale',
  'newspaper-rumor': 'Rumor',
  'community-board': 'Community Board',
  'club-notice': 'Club Notice',
  'special-event': 'Special Event',
  'facility-incident': 'Facilities',
  'bear-sighting': 'Bear Sighting',
  parrot: 'Overheard',
  'paired-story': 'Station Notice',
  'guest-review-suite': 'Suite Review',
  'guest-review-tourist': 'Tourist Review',
  mining: 'Mining',
  'suite-vacancy': 'Suite Vacancy',
  'suite-re-rental': 'Suite Re-Rental',
  'faction-event': 'Faction',
  fidgewick: 'Fidgewick',
  prospecting: 'Prospecting',
  'alien-discovery': 'Alien Discovery',
  'financial-warning': 'Financial Warning',
  'energy-warning': 'Energy Warning',
  vacation: 'Vacation',
};

// space-station-phase7a-newspaper.md: a Station News / Log screen showing
// recent entries newest first. Guest reviews are shown separately (5.10:
// "Celebrity/suite reviews display separately from general tourist
// reviews"), so this screen has three sections rather than one flat feed.
export default function StationNewsScreen({ visible, save, onClose }: StationNewsScreenProps) {
  const insets = useSafeAreaInsets();
  const logEntries = save.stationLog.slice().sort((a, b) => b.date.localeCompare(a.date));
  const suiteReviews = save.touristReviews
    .filter((r) => r.authorType === 'celebrity-suite-guest')
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date));
  const touristReviews = save.touristReviews
    .filter((r) => r.authorType !== 'celebrity-suite-guest')
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View
        style={[
          styles.screen,
          { paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right },
        ]}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Station News</Text>
          <Text style={styles.date}>{save.station.currentDate}</Text>
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          <Section title="Private Suite Reviews">
            {suiteReviews.length === 0 ? (
              <Text style={styles.emptyHint}>No suite reviews yet.</Text>
            ) : (
              suiteReviews.map((r) => (
                <View key={r.id} style={styles.card}>
                  <DotDisplay dots={r.dots} />
                  <Text style={styles.cardDate}>{r.date}</Text>
                  <Text style={styles.cardBody}>{r.text}</Text>
                </View>
              ))
            )}
          </Section>

          <Section title="Tourist Reviews">
            {touristReviews.length === 0 ? (
              <Text style={styles.emptyHint}>No tourist reviews yet.</Text>
            ) : (
              touristReviews.map((r) => (
                <View key={r.id} style={styles.card}>
                  <DotDisplay dots={r.dots} />
                  <Text style={styles.cardDate}>{r.date}</Text>
                  <Text style={styles.cardBody}>{r.text}</Text>
                </View>
              ))
            )}
          </Section>

          <Section title="Log">
            {logEntries.length === 0 ? (
              <Text style={styles.emptyHint}>Nothing has happened yet. Advance a week.</Text>
            ) : (
              logEntries.map((entry) => (
                <View key={entry.id} style={styles.card}>
                  <View style={styles.cardHeaderRow}>
                    <Text style={styles.categoryTag}>{CATEGORY_LABELS[entry.category]}</Text>
                    <Text style={styles.cardDate}>{entry.date}</Text>
                  </View>
                  <Text style={styles.cardTitle}>{entry.headline}</Text>
                  {entry.imageId ? (
                    <Image source={STATION_LOG_IMAGES[entry.imageId]} style={styles.cardImage} resizeMode="contain" />
                  ) : null}
                  <Text style={styles.cardBody}>{entry.body}</Text>
                </View>
              ))
            )}
          </Section>
        </ScrollView>
        <Pressable style={styles.closeButton} onPress={onClose}>
          <Text style={styles.closeButtonText}>Close</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

function DotDisplay({ dots }: { dots: number }) {
  return (
    <View style={styles.dotRow}>
      {Array.from({ length: 8 }).map((_, i) => (
        <View
          key={i}
          style={[styles.dot, { backgroundColor: i < dots ? DOT_GRADIENT_COLORS[i] : EMPTY_DOT_COLOR }]}
        />
      ))}
    </View>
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

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#05070c',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  date: {
    color: '#8a94a6',
    fontSize: 13,
  },
  content: {
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontFamily: 'Orbitron_600SemiBold',
    color: '#4ea8de',
    fontSize: 13,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  emptyHint: {
    color: '#5a6478',
    fontSize: 13,
    fontStyle: 'italic',
  },
  card: {
    borderColor: '#2a3444',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  categoryTag: {
    color: '#4ea8de',
    fontSize: 11,
    letterSpacing: 1,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  cardDate: {
    color: '#5a6478',
    fontSize: 12,
    marginBottom: 4,
  },
  cardTitle: {
    color: '#e8f4ff',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  cardBody: {
    color: '#cfe8ff',
    fontSize: 13,
    lineHeight: 18,
  },
  // Bounded height + resizeMode="contain" (not aspectRatio/"cover") — a log
  // card thumbnail needs to stay compact and fit on screen; growing to the
  // full image height made cards taller than the viewport. See
  // app/imageAspectRatio.ts and app/PurchaseScreen.tsx's thumbLarge for the
  // same tradeoff.
  cardImage: {
    width: '100%',
    height: 160,
    borderRadius: 6,
    marginBottom: 6,
    backgroundColor: '#000',
  },
  dotRow: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 6,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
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
