import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Milestone } from '../types';
import { MILESTONE_CATALOG } from '../engine/milestones';

interface AchievementsScreenProps {
  visible: boolean;
  milestones: Milestone[];
  onClose: () => void;
}

// space-station-addendum-achievements.md — "Real system" scope: renders
// generically from MILESTONE_CATALOG (engine/milestones.ts) cross-
// referenced with the save's own unlocked Milestone rows, rather than
// hardcoding "Not Made on Earth" here. Adding a future achievement is a
// catalog entry plus a predicate, with no changes needed to this screen.
export default function AchievementsScreen({ visible, milestones, onClose }: AchievementsScreenProps) {
  const insets = useSafeAreaInsets();
  const unlockedById = new Map(milestones.map((m) => [m.id, m]));

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View
        style={[
          styles.screen,
          { paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right },
        ]}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Achievements</Text>
          <Text style={styles.subtitle}>
            {milestones.length} / {MILESTONE_CATALOG.length} unlocked
          </Text>
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          {MILESTONE_CATALOG.map((def) => {
            const unlocked = unlockedById.get(def.id);
            return (
              <View key={def.id} style={[styles.card, !unlocked && styles.cardLocked]}>
                <Text style={[styles.cardTitle, !unlocked && styles.cardTitleLocked]}>
                  {unlocked ? def.title : '???'}
                </Text>
                <Text style={styles.cardDescription}>{unlocked ? def.flavorText : 'Not yet unlocked.'}</Text>
                {unlocked && <Text style={styles.cardDate}>Unlocked {unlocked.unlockedDate}</Text>}
              </View>
            );
          })}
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
  subtitle: {
    color: '#8a94a6',
    fontSize: 13,
    marginTop: 4,
  },
  content: {
    padding: 20,
  },
  card: {
    borderColor: '#4ea8de',
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
  },
  cardLocked: {
    borderColor: '#2a3444',
  },
  cardTitle: {
    color: '#e8f4ff',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 6,
  },
  cardTitleLocked: {
    color: '#5a6478',
  },
  cardDescription: {
    color: '#cfe8ff',
    fontSize: 13,
  },
  cardDate: {
    color: '#9fd48a',
    fontSize: 12,
    marginTop: 8,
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
