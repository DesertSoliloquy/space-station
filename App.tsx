import { useEffect, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { useFonts, Orbitron_600SemiBold, Orbitron_700Bold } from '@expo-google-fonts/orbitron';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { getDb } from './data/sqlite/expoDriver';
import { useGameStore } from './store/gameStore';
import type { SqlDatabase } from './data/sqlite/types';
import StartScreen from './app/StartScreen';
import StatusScreen from './app/StatusScreen';

// space-station-phase3-start-status-screens.md: replaces the Phase 2 debug
// screen with the real Start screen (shown only when no save exists yet)
// and Station Status screen (shown once a game is underway). Phase 2's
// tick engine is unchanged — it just keeps running underneath.
export default function App() {
  const [fontsLoaded] = useFonts({ Orbitron_600SemiBold, Orbitron_700Bold });
  const dbRef = useRef<SqlDatabase | null>(null);
  const save = useGameStore((s) => s.save);
  const isLoaded = useGameStore((s) => s.isLoaded);
  const loadFromDb = useGameStore((s) => s.loadFromDb);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const advanceOneWeek = useGameStore((s) => s.advanceOneWeek);
  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const db = await getDb();
      dbRef.current = db;
      await loadFromDb(db);
      if (!cancelled) setDbReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [loadFromDb]);

  // Real background clock: one tick every `realMinutesPerGameWeek` minutes.
  useEffect(() => {
    if (!save) return;
    const intervalMs = save.gameClock.realMinutesPerGameWeek * 60 * 1000;
    const id = setInterval(() => {
      const db = dbRef.current;
      if (db) advanceOneWeek(db);
    }, intervalMs);
    return () => clearInterval(id);
  }, [save?.gameClock.realMinutesPerGameWeek, advanceOneWeek]);

  const handleConfirmStart = async (stationDirectorName: string) => {
    const db = dbRef.current;
    if (!db) return;
    await startNewGame(db, {
      stationName: 'Unnamed Station',
      stationDirectorName: stationDirectorName.trim(),
      factionAffiliation: 'earthling-us',
      difficulty: 'moderate',
      gameStartDate: new Date().toISOString().slice(0, 10),
    });
  };

  if (!fontsLoaded || !dbReady || !isLoaded) {
    return (
      <SafeAreaProvider>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading...</Text>
          <StatusBar style="light" />
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <View style={styles.root}>
        {save && dbRef.current ? (
          <StatusScreen save={save} db={dbRef.current} />
        ) : (
          <StartScreen onConfirm={handleConfirmStart} />
        )}
        <StatusBar style="light" />
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: '#8a94a6',
    fontSize: 14,
  },
});
