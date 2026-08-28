import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Ring, RingType } from '../types';
import { RING_TOTAL_BUILD_COST } from '../engine/economy';
import { estimateRingMassTons } from '../engine/ringPhysics';
import { TOURIST_ROOMS_PER_LEVEL, TOURIST_LEVEL_GRAVITY_LABEL } from '../engine/tourism';
import { colors, spacing, radius, shadow, font } from './theme';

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
        <View style={[styles.card, shadow.modal]}>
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
    backgroundColor: 'rgba(10,14,26,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing[4],
  },
  card: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.lg,
    padding: spacing[6],
    width: '100%',
    maxWidth: 480,
    maxHeight: '80%',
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
    marginBottom: spacing[3],
  },
  sectionTitle: {
    fontFamily: font.heading600,
    color: colors.accent[500],
    fontSize: 12,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginTop: spacing[3],
    marginBottom: spacing[2],
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    borderBottomColor: colors.divider,
    borderBottomWidth: 1,
  },
  rowLabel: {
    color: colors.textSecondary,
    fontSize: 13,
    fontFamily: font.body,
    flexShrink: 1,
    marginRight: spacing[2],
  },
  rowValue: {
    color: colors.textPrimary,
    fontSize: 13,
    fontFamily: font.bodySemiBold,
  },
  closeButton: {
    marginTop: spacing[3],
    alignItems: 'center',
    paddingVertical: spacing[3],
  },
  closeButtonText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontFamily: font.body,
  },
});
