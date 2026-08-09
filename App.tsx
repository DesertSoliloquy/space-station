import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { getDb } from './data/sqlite/expoDriver';
import { useGameStore } from './store/gameStore';

// Phase 1 has no gameplay screens yet (space-station-roadmap.md, Phase 1) —
// this just proves the data layer boots on-device: open the DB, load an
// existing save if one exists, otherwise start a default new game.
export default function App() {
  const [status, setStatus] = useState('Loading save data...');
  const save = useGameStore((s) => s.save);
  const isLoaded = useGameStore((s) => s.isLoaded);
  const loadFromDb = useGameStore((s) => s.loadFromDb);
  const startNewGame = useGameStore((s) => s.startNewGame);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const db = await getDb();
      await loadFromDb(db);
      if (cancelled) return;
      const current = useGameStore.getState().save;
      if (!current) {
        await startNewGame(db, {
          stationName: 'Unnamed Station',
          stationDirectorName: 'Director',
          factionAffiliation: 'earthling-us',
          gameStartDate: new Date().toISOString().slice(0, 10),
        });
      }
      if (!cancelled) setStatus('Save data loaded.');
    })();
    return () => {
      cancelled = true;
    };
  }, [loadFromDb, startNewGame]);

  return (
    <View style={styles.container}>
      <Text style={styles.text}>Space Station — Phase 1 OK</Text>
      <Text style={styles.subtext}>
        {isLoaded && save ? `Station: ${save.station.name}` : status}
      </Text>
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
  },
  text: {
    color: '#fff',
    fontSize: 20,
  },
  subtext: {
    color: '#8a8a8a',
    fontSize: 14,
    marginTop: 8,
  },
});
