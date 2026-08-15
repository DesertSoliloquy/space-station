import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Ring, RingType } from '../types';
import { RING_TOTAL_BUILD_COST } from '../engine/economy';
import { estimateRingMassTons } from '../engine/ringPhysics';
import { TOURIST_ROOMS_PER_LEVEL, TOURIST_LEVEL_GRAVITY_LABEL } from '../engine/tourism';

interface RingDetailModalProps {
  ring: Ring | null;
  onClose: () => void;
}

// space-station-phase4-rings.md step 7: each ring's own detail/status tab —
// thermal display and physics stats from space-station-phase1-data-model.md
// section 2.2. Reachable only for a completed ring; construction-in-progress
// rings don't have meaningful thermal/physics numbers to show yet.
export default function RingDetailModal({ ring, onClose }: RingDetailModalProps) {
  if (!ring) return null;
  const massTons = estimateRingMassTons(RING_TOTAL_BUILD_COST[ring.type as RingType]);
  const isTouristRing = ring.type === 'tourist-arcade';
  const totalGuests = ring.levels.reduce((sum, l) => sum + l.guestCount, 0);

  return (
    <Modal visible={!!ring} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>{ring.name}</Text>
          <Text style={styles.subtitle}>Slot {ring.slotIndex} — Tier {ring.tier}</Text>

          <ScrollView>
            {isTouristRing && (
              <>
                <Text style={styles.sectionTitle}>Tourism</Text>
                <Row label="Tourists on board" value={`${totalGuests} / ${ring.capacityGuests}`} />
                {ring.levels.map((level, i) => (
                  <Row
                    key={level.id}
                    label={`Level ${i + 1} (${TOURIST_LEVEL_GRAVITY_LABEL[i] ?? ''})`}
                    value={`${level.guestCount} / ${TOURIST_ROOMS_PER_LEVEL} guests`}
                  />
                ))}
              </>
            )}

            <Text style={styles.sectionTitle}>Thermal</Text>
            <Row label="Heat generated" value={`${Math.round(ring.heatGenerated).toLocaleString()} J/tick`} />
            <Row label="Heat radiated" value={`${Math.round(ring.heatRadiated).toLocaleString()} J/tick`} />
            <Row label="Radiator efficiency" value={`${Math.round(ring.radiatorEfficiency * 100)}%`} />

            <Text style={styles.sectionTitle}>Physics</Text>
            <Row label="Edge speed" value={`${ring.edgeSpeed.toFixed(1)} m/s`} />
            <Row label="Gravity level" value={`${(ring.gravityLevel * 100).toFixed(0)}% g`} />
            <Row label="Mass contribution" value={`${massTons.toLocaleString()} t`} />
            {ring.levels.map((level, i) => (
              <Row
                key={level.id}
                label={`Level ${i + 1} Coriolis deflection`}
                value={`${level.coriolisDeflection} (r=${level.radiusFromHub}m)`}
              />
            ))}
          </ScrollView>

          <Pressable style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeButtonText}>Close</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: '#0e1420',
    borderColor: '#4ea8de',
    borderWidth: 1,
    borderRadius: 12,
    padding: 20,
    width: '100%',
    maxWidth: 480,
    maxHeight: '80%',
  },
  title: {
    fontFamily: 'Orbitron_700Bold',
    color: '#e8f4ff',
    fontSize: 18,
  },
  subtitle: {
    color: '#8a94a6',
    fontSize: 13,
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: 'Orbitron_600SemiBold',
    color: '#4ea8de',
    fontSize: 12,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginTop: 12,
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    borderBottomColor: '#1a2231',
    borderBottomWidth: 1,
  },
  rowLabel: {
    color: '#cfe8ff',
    fontSize: 13,
    flexShrink: 1,
    marginRight: 8,
  },
  rowValue: {
    color: '#e8f4ff',
    fontSize: 13,
    fontWeight: '600',
  },
  closeButton: {
    marginTop: 12,
    alignItems: 'center',
    paddingVertical: 12,
  },
  closeButtonText: {
    color: '#8a94a6',
    fontSize: 14,
  },
});
