import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { RingType } from '../types';
import { BUILDABLE_RING_TYPES } from '../engine/ringConstruction';
import { RING_TOTAL_BUILD_COST } from '../engine/economy';
import { colors, spacing, radius, shadow, font, RING_TYPE_FAMILY, RING_FAMILY_COLOR } from './theme';

const RING_TYPE_LABELS: Record<RingType, string> = {
  'habitation-medical': 'Habitation & Medical',
  agriculture: 'Agriculture',
  'engineering-manufacturing': 'Engineering & Manufacturing',
  'science-education': 'Science & Education',
  entertainment: 'Entertainment',
  'environment-comms': 'Environment & Comms',
  'docking-bay': 'Docking Bay',
  'tourist-arcade': 'Tourist & Arcade',
};

// space-station-mining-operations.md-era ring blurbs — one line each,
// matching the mockup's card anatomy (swatch, name, cost, blurb).
const RING_TYPE_BLURB: Partial<Record<RingType, string>> = {
  'habitation-medical': 'Crew quarters and the medical bay. Raises crew morale.',
  agriculture: 'Hydroponics. Cuts the food and water you have to ship up.',
  'engineering-manufacturing': 'Fabrication and repair. Lowers construction costs.',
  'science-education': 'Research grants and patent income.',
  entertainment: 'Theatres and bars. Lifts guest reviews station-wide.',
  'tourist-arcade': 'Guest capacity and the arcade. Strongest steady income.',
};

interface RingTypePickerProps {
  visible: boolean;
  slotIndex: number | null;
  treasury: number;
  onCancel: () => void;
  onSelect: (ringType: RingType) => void;
}

export default function RingTypePicker({ visible, slotIndex, treasury, onCancel, onSelect }: RingTypePickerProps) {
  // space-station-fix-ring-purchase-confirm.md — picking a type used to
  // purchase immediately; this holds the pick until Confirm is tapped.
  // Reset whenever the modal closes (Cancel, Android back, or a
  // completed purchase), so it never carries a stale selection into the
  // next slot this picker is opened for.
  const [selectedType, setSelectedType] = useState<RingType | null>(null);

  useEffect(() => {
    if (!visible) setSelectedType(null);
  }, [visible]);

  const selectedCost = selectedType ? RING_TOTAL_BUILD_COST[selectedType] : 0;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={[styles.card, shadow.modal]}>
          <View style={styles.headerRow}>
            <Text style={styles.title}>Build on slot {slotIndex}</Text>
            <Pressable onPress={onCancel}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>
          <Text style={styles.subtitle}>Construction takes several weeks and draws energy once active.</Text>
          <ScrollView>
            <View style={styles.grid}>
              {BUILDABLE_RING_TYPES.map((type) => {
                const cost = RING_TOTAL_BUILD_COST[type];
                const affordable = treasury >= cost;
                const family = RING_TYPE_FAMILY[type];
                const selected = selectedType === type;
                return (
                  <Pressable
                    key={type}
                    disabled={!affordable}
                    style={[styles.option, !affordable && styles.optionDisabled, selected && styles.optionSelected]}
                    onPress={() => setSelectedType((prev) => (prev === type ? null : type))}
                  >
                    <View style={styles.optionHeader}>
                      <View style={[styles.swatch, { borderColor: RING_FAMILY_COLOR[family] }]} />
                      <Text style={styles.optionLabel}>{RING_TYPE_LABELS[type]}</Text>
                      <Text style={styles.optionCost}>${cost.toLocaleString()}</Text>
                    </View>
                    <Text style={styles.optionBlurb}>
                      {RING_TYPE_BLURB[type] ?? ''}
                      {!affordable ? ' (insufficient funds)' : ''}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
          <View style={styles.footer}>
            <Text style={styles.footerSummary}>
              {selectedType ? `${RING_TYPE_LABELS[selectedType]} — $${selectedCost.toLocaleString()}` : 'Select a ring type above'}
            </Text>
            <Pressable
              style={[styles.confirmButton, !selectedType && styles.confirmButtonDisabled]}
              disabled={!selectedType}
              onPress={() => selectedType && onSelect(selectedType)}
            >
              <Text style={styles.confirmButtonText}>Confirm</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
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
    maxWidth: 720,
    maxHeight: '88%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  title: {
    fontFamily: font.heading700,
    color: colors.textPrimary,
    fontSize: 22,
  },
  cancelText: {
    marginLeft: 'auto',
    color: colors.accent[500],
    fontSize: 14,
    fontFamily: font.body,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    fontFamily: font.body,
    marginTop: 4,
    marginBottom: spacing[4],
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[3],
  },
  option: {
    flexBasis: '47%',
    flexGrow: 1,
    borderRadius: radius.lg,
    padding: spacing[3],
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.neutral[700],
  },
  optionDisabled: {
    opacity: 0.45,
  },
  optionSelected: {
    borderColor: colors.accent[500],
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  swatch: {
    width: 26,
    height: 26,
    borderRadius: radius.pill,
    borderWidth: 7,
    flexShrink: 0,
  },
  optionLabel: {
    color: colors.textPrimary,
    fontSize: 15,
    fontFamily: font.bodySemiBold,
    flexShrink: 1,
  },
  optionCost: {
    marginLeft: 'auto',
    color: colors.accent[400],
    fontSize: 14,
    fontFamily: font.bodySemiBold,
  },
  optionBlurb: {
    color: colors.textSecondary,
    fontSize: 13,
    fontFamily: font.body,
    marginTop: 6,
    lineHeight: 18,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    marginTop: spacing[4],
    paddingTop: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  footerSummary: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: 13,
    fontFamily: font.body,
  },
  confirmButton: {
    backgroundColor: colors.accent[500],
    borderRadius: radius.md,
    paddingVertical: 10,
    paddingHorizontal: spacing[6],
    alignItems: 'center',
  },
  confirmButtonDisabled: {
    backgroundColor: colors.neutral[700],
  },
  confirmButtonText: {
    color: colors.bg,
    fontSize: 14,
    fontFamily: font.bodySemiBold,
  },
});
