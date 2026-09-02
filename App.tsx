import { useEffect, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { ImageBackground, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useFonts, Orbitron_600SemiBold, Orbitron_700Bold } from '@expo-google-fonts/orbitron';
import {
  Figtree_400Regular,
  Figtree_500Medium,
  Figtree_600SemiBold,
  Figtree_700Bold,
} from '@expo-google-fonts/figtree';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { getDb } from './data/sqlite/expoDriver';
import { useGameStore } from './store/gameStore';
import type { SqlDatabase } from './data/sqlite/types';
import type { Difficulty } from './types';
import StartScreen from './app/StartScreen';
import StationCommandScreen from './app/StationCommandScreen';

// space-station-fix-splash-sizing.md: Android 12+'s native SplashScreen API
// (which expo-splash-screen wraps directly) hard-caps any splash image to a
// small centered icon on a fixed ~288dp canvas — confirmed by reading the
// actual plugin source, not just docs; this is a real OS platform
// restriction, not a config mistake, and there's no supported way around it
// for the native splash (app.json's splash config uses the app icon there,
// since that's actually designed for a small centered context — the first
// version used a slice of this busy background photo instead, and squeezed
// into that tiny square canvas it read as a meaningless cropped fragment).
// The native splash is also only ever shown very briefly (it can't outlast
// the JS bundle initializing). So this loading screen — shown for the
// (usually longer) remainder of the wait, fonts + DB load — is a full-bleed
// version of the same background art the real Start screen uses,
// orientation-aware exactly like Start screen, so the perceived experience
// reads as one continuous full-screen image taking over from the brief
// icon flash, rather than icon-splash-then-blank-loading-screen.
const LOADING_LANDSCAPE_BACKGROUND = require('./assets/screens/start-screen_landscape.webp');
const LOADING_PORTRAIT_BACKGROUND = require('./assets/screens/start-screen_portrait.webp');

// Recommended to call in global scope, not inside the component (see
// expo-splash-screen docs) — keeps the native splash up until we explicitly
// hide it once fonts + DB load have both resolved.
SplashScreen.preventAutoHideAsync();

// space-station-phase3-start-status-screens.md: replaces the Phase 2 debug
// screen with the real Start screen (shown only when no save exists yet)
// and Station Status screen (shown once a game is underway). Phase 2's
// tick engine is unchanged — it just keeps running underneath.
export default function App() {
  const [fontsLoaded] = useFonts({
    Orbitron_600SemiBold,
    Orbitron_700Bold,
    Figtree_400Regular,
    Figtree_500Medium,
    Figtree_600SemiBold,
    Figtree_700Bold,
  });
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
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

  const handleConfirmStart = async (stationName: string, stationDirectorName: string, difficulty: Difficulty) => {
    const db = dbRef.current;
    if (!db) return;
    await startNewGame(db, {
      stationName: stationName.trim() || 'Unnamed Station',
      stationDirectorName: stationDirectorName.trim(),
      factionAffiliation: 'earthling-us',
      difficulty,
      gameStartDate: new Date().toISOString().slice(0, 10),
    });
  };

  const ready = fontsLoaded && dbReady && isLoaded;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) {
    return (
      <SafeAreaProvider>
        <ImageBackground
          source={isLandscape ? LOADING_LANDSCAPE_BACKGROUND : LOADING_PORTRAIT_BACKGROUND}
          resizeMode="cover"
          style={styles.loadingContainer}
        >
          <StatusBar style="light" />
        </ImageBackground>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <View style={styles.root}>
        {save && dbRef.current ? (
          <StationCommandScreen save={save} db={dbRef.current} />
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
  },
});
