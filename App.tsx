import { useEffect, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Button, StyleSheet, Text, View } from 'react-native';
import { getDb } from './data/sqlite/expoDriver';
import { useGameStore } from './store/gameStore';
import type { SqlDatabase } from './data/sqlite/types';

// Phase 2 debug screen (space-station-phase2-simulation-loop.md): no real
// UI yet — just the three numbers proving the tick engine is alive, a
// manual "Advance 1 week" button, and the real 20-real-minute background
// timer. Phase 3 replaces this with the actual start/status screens.
export default function App() {
  const [status, setStatus] = useState('Loading save data...');
  const dbRef = useRef<SqlDatabase | null>(null);
  const save = useGameStore((s) => s.save);
  const isLoaded = useGameStore((s) => s.isLoaded);
  const loadFromDb = useGameStore((s) => s.loadFromDb);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const advanceOneWeek = useGameStore((s) => s.advanceOneWeek);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const db = await getDb();
      dbRef.current = db;
      await loadFromDb(db);
      if (cancelled) return;
      const current = useGameStore.getState().save;
      if (!current) {
        await startNewGame(db, {
          stationName: 'Unnamed Station',
          stationDirectorName: 'Director',
          factionAffiliation: 'earthling-us',
          difficulty: 'moderate',
          gameStartDate: new Date().toISOString().slice(0, 10),
        });
      }
      if (!cancelled) setStatus('Save data loaded.');
    })();
    return () => {
      cancelled = true;
    };
  }, [loadFromDb, startNewGame]);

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

  const handleAdvanceWeek = () => {
    const db = dbRef.current;
    if (db) advanceOneWeek(db);
  };

  const totalCrewTenureWeeks = save?.crewLeaders.reduce((sum, leader) => sum + leader.tenureWeeks, 0) ?? 0;

  return (
    <View style={styles.container}>
      <Text style={styles.text}>Space Station — Phase 2 OK</Text>
      {isLoaded && save ? (
        <>
          <Text style={styles.metric}>Game date: {save.station.currentDate}</Text>
          <Text style={styles.metric}>Treasury: ${save.station.treasury.toLocaleString()}</Text>
          <Text style={styles.metric}>Total crew tenure: {totalCrewTenureWeeks} week(s)</Text>
          <View style={styles.button}>
            <Button title="Advance 1 week" onPress={handleAdvanceWeek} />
          </View>
        </>
      ) : (
        <Text style={styles.subtext}>{status}</Text>
      )}
      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  text: {
    color: '#fff',
    fontSize: 20,
    marginBottom: 16,
  },
  metric: {
    color: '#fff',
    fontSize: 16,
    marginTop: 4,
  },
  subtext: {
    color: '#8a8a8a',
    fontSize: 14,
    marginTop: 8,
  },
  button: {
    marginTop: 20,
  },
});
