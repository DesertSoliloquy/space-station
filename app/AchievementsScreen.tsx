import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Milestone } from '../types';
import { MILESTONE_CATALOG } from '../engine/milestones';
import { colors, spacing, radius, shadow, font } from './theme';

interface AchievementsScreenProps {
  milestones: Milestone[];
}

// space-station-addendum-achievements.md — "Real system" scope: renders
// generically from MILESTONE_CATALOG (engine/milestones.ts) cross-
// referenced with the save's own unlocked Milestone rows, rather than
// hardcoding "Not Made on Earth" here. Adding a future achievement is a
// catalog entry plus a predicate, with no changes needed to this screen.
export default function AchievementsScreen({ milestones }: AchievementsScreenProps) {
  const insets = useSafeAreaInsets();
  const unlockedById = new Map(milestones.map((m) => [m.id, m]));

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>Achievements</Text>
        <Text style={styles.subtitle}>
          {milestones.length} / {MILESTONE_CATALOG.length} unlocked
        </Text>
      </View>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing[6], paddingLeft: insets.left + spacing[6], paddingRight: insets.right + spacing[6] },
        ]}
      >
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
  subtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    fontFamily: font.body,
    marginTop: 4,
  },
  content: {
    padding: spacing[6],
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.accent[500],
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing[3],
    marginBottom: spacing[3],
    ...shadow.resting,
  },
  cardLocked: {
    borderColor: colors.divider,
  },
  cardTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontFamily: font.bodySemiBold,
    marginBottom: spacing[1],
  },
  cardTitleLocked: {
    color: colors.neutral[600],
  },
  cardDescription: {
    color: colors.textSecondary,
    fontSize: 13,
    fontFamily: font.body,
  },
  cardDate: {
    color: colors.accent[400],
    fontSize: 12,
    fontFamily: font.bodySemiBold,
    marginTop: spacing[2],
  },
});
