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

const LANDSCAPE_BACKGROUND = require('../assets/screens/start-screen_landscape.webp');
const PORTRAIT_BACKGROUND = require('../assets/screens/start-screen_portrait.webp');

interface StartScreenProps {
  onConfirm: (stationName: string, stationDirectorName: string) => void;
}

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
            placeholderTextColor="#8a94a6"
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
            placeholderTextColor="#8a94a6"
            autoCapitalize="words"
            autoCorrect={false}
            maxLength={40}
          />
          <Pressable style={styles.confirmButton} onPress={() => onConfirm(stationName, directorName)}>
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
          <View style={styles.modalCard}>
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
    backgroundColor: 'rgba(10, 14, 24, 0.65)',
    borderColor: '#4ea8de',
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  howToButtonText: {
    color: '#cfe8ff',
    fontSize: 14,
  },
  titleBlock: {
    alignItems: 'center',
  },
  title: {
    fontFamily: 'Orbitron_700Bold',
    color: '#e8f4ff',
    fontSize: 40,
    letterSpacing: 4,
    textAlign: 'center',
    textShadowColor: 'rgba(78, 168, 222, 0.8)',
    textShadowRadius: 16,
    textShadowOffset: { width: 0, height: 0 },
  },
  formBlock: {
    alignItems: 'center',
    gap: 12,
  },
  label: {
    color: '#cfe8ff',
    fontSize: 14,
  },
  input: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: 'rgba(10, 14, 24, 0.7)',
    borderColor: '#4ea8de',
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    color: '#e8f4ff',
    fontSize: 16,
  },
  confirmButton: {
    backgroundColor: '#2f7bd6',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 32,
  },
  confirmButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: '#0e1420',
    borderColor: '#4ea8de',
    borderWidth: 1,
    borderRadius: 12,
    padding: 24,
    width: '100%',
    maxWidth: 480,
    gap: 16,
  },
  modalTitle: {
    fontFamily: 'Orbitron_700Bold',
    color: '#e8f4ff',
    fontSize: 20,
  },
  modalBody: {
    color: '#cfe8ff',
    fontSize: 15,
  },
});
