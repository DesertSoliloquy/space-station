import { useState } from 'react';
import {
  ImageBackground,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, radius, shadow, font } from './theme';
import type { Difficulty } from '../types';

const LANDSCAPE_BACKGROUND = require('../assets/screens/start-screen_landscape.webp');
const PORTRAIT_BACKGROUND = require('../assets/screens/start-screen_portrait.webp');

interface StartScreenProps {
  onConfirm: (stationName: string, stationDirectorName: string, difficulty: Difficulty) => void;
}

const DIFFICULTIES: Difficulty[] = ['easy', 'moderate', 'hard'];

const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: 'Easy',
  moderate: 'Moderate',
  hard: 'Hard',
};

// space-station-economics.md section 7 — starting-conditions summary,
// paraphrased for a one-line pick description.
const DIFFICULTY_DESCRIPTIONS: Record<Difficulty, string> = {
  easy: 'More starting cash, a bigger fleet, and a fuller solar array.',
  moderate: 'A balanced start — enough for the mandatory rings plus one more.',
  hard: 'Tight from day one — mandatory rings only, a smaller fleet.',
};

// space-station-phase3-start-status-screens.md: the start screen. Background
// art orientation follows the device's current orientation (useWindowDimensions,
// per the roadmap's responsive-layout requirement rather than a hardcoded check).
// Name entry is optional; confirming with a blank name is a valid path.
// space-station-addendum-station-name.md: Station Name is a second,
// equally-optional field alongside Director name — same interaction
// pattern, same "blank is fine" rule.
export default function StartScreen({ onConfirm }: StartScreenProps) {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const insets = useSafeAreaInsets();
  const [stationName, setStationName] = useState('');
  const [directorName, setDirectorName] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('moderate');
  const [howToVisible, setHowToVisible] = useState(false);

  return (
    <ImageBackground
      source={isLandscape ? LANDSCAPE_BACKGROUND : PORTRAIT_BACKGROUND}
      resizeMode="cover"
      style={styles.background}
    >
      <KeyboardAvoidingView
        style={[
          styles.overlay,
          {
            paddingTop: insets.top + 24,
            paddingBottom: insets.bottom + 24,
            paddingLeft: insets.left + 24,
            paddingRight: insets.right + 24,
          },
        ]}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Name input + Confirm anchored near the top, "How To Play" pushed
            to the bottom via the flexible spacer below — the Android
            virtual keyboard opens from the bottom and previously covered
            these when they sat at the bottom of a space-between layout. */}
        <View style={styles.titleBlock}>
          <Text style={styles.title}>SPACE STATION</Text>
        </View>

        <View style={styles.formBlock}>
          <Text style={styles.label}>Station name (optional)</Text>
          <TextInput
            style={styles.input}
            value={stationName}
            onChangeText={setStationName}
            placeholder="Leave blank for “Unnamed Station”"
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="words"
            autoCorrect={false}
            maxLength={40}
          />
          <Text style={styles.label}>Station Director name (optional)</Text>
          <TextInput
            style={styles.input}
            value={directorName}
            onChangeText={setDirectorName}
            placeholder="Leave blank to skip"
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="words"
            autoCorrect={false}
            maxLength={40}
          />
          <Text style={styles.label}>Difficulty</Text>
          <View style={styles.difficultyRow}>
            {DIFFICULTIES.map((d) => (
              <Pressable
                key={d}
                style={[styles.difficultyButton, difficulty === d && styles.difficultyButtonActive]}
                onPress={() => setDifficulty(d)}
              >
                <Text style={[styles.difficultyButtonText, difficulty === d && styles.difficultyButtonTextActive]}>
                  {DIFFICULTY_LABELS[d]}
                </Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.difficultyDescription}>{DIFFICULTY_DESCRIPTIONS[difficulty]}</Text>

          <Pressable style={styles.confirmButton} onPress={() => onConfirm(stationName, directorName, difficulty)}>
            <Text style={styles.confirmButtonText}>Confirm</Text>
          </Pressable>
        </View>

        <View style={styles.spacer} />

        <Pressable style={styles.howToButton} onPress={() => setHowToVisible(true)}>
          <Text style={styles.howToButtonText}>How To Play</Text>
        </Pressable>
      </KeyboardAvoidingView>

      <Modal
        visible={howToVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setHowToVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, shadow.modal]}>
            <Text style={styles.modalTitle}>How To Play</Text>
            <Text style={styles.modalBody}>How-to content coming soon.</Text>
            <Pressable style={styles.confirmButton} onPress={() => setHowToVisible(false)}>
              <Text style={styles.confirmButtonText}>Back</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },
  overlay: {
    flex: 1,
  },
  spacer: {
    flex: 1,
  },
  howToButton: {
    alignSelf: 'flex-end',
    backgroundColor: 'rgba(10,14,26,0.65)',
    borderColor: colors.accent[500],
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
  },
  howToButtonText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontFamily: font.body,
  },
  titleBlock: {
    alignItems: 'center',
  },
  title: {
    fontFamily: font.heading700,
    color: colors.textPrimary,
    fontSize: 40,
    letterSpacing: 4,
    textAlign: 'center',
    textShadowColor: 'rgba(61,217,245,0.8)',
    textShadowRadius: 16,
    textShadowOffset: { width: 0, height: 0 },
  },
  formBlock: {
    alignItems: 'center',
    gap: 12,
  },
  label: {
    color: colors.textSecondary,
    fontSize: 14,
    fontFamily: font.body,
  },
  input: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: 'rgba(10,14,26,0.7)',
    borderColor: colors.accent[500],
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingVertical: 10,
    paddingHorizontal: spacing[3],
    color: colors.textPrimary,
    fontSize: 16,
    fontFamily: font.body,
  },
  difficultyRow: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: 420,
    gap: spacing[2],
  },
  difficultyButton: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'rgba(10,14,26,0.7)',
    borderColor: colors.accent[500],
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingVertical: 10,
  },
  difficultyButtonActive: {
    backgroundColor: colors.accent[500],
  },
  difficultyButtonText: {
    color: colors.textPrimary,
    fontSize: 14,
    fontFamily: font.bodySemiBold,
  },
  difficultyButtonTextActive: {
    color: colors.bg,
  },
  difficultyDescription: {
    width: '100%',
    maxWidth: 420,
    color: colors.textSecondary,
    fontSize: 13,
    fontFamily: font.body,
    textAlign: 'center',
  },
  confirmButton: {
    backgroundColor: colors.accent[500],
    borderRadius: radius.sm,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[8],
  },
  confirmButtonText: {
    color: colors.bg,
    fontSize: 16,
    fontFamily: font.bodySemiBold,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10,14,26,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing[4],
  },
  modalCard: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.lg,
    padding: spacing[6],
    width: '100%',
    maxWidth: 480,
    gap: 16,
  },
  modalTitle: {
    fontFamily: font.heading700,
    color: colors.textPrimary,
    fontSize: 20,
  },
  modalBody: {
    color: colors.textSecondary,
    fontSize: 15,
    fontFamily: font.body,
  },
});
