import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { RingType } from '../types';
import { BUILDABLE_RING_TYPES } from '../engine/ringConstruction';
import { RING_TOTAL_BUILD_COST } from '../engine/economy';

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

interface RingTypePickerProps {
  visible: boolean;
  slotIndex: number | null;
  treasury: number;
  onCancel: () => void;
  onSelect: (ringType: RingType) => void;
}

export default function RingTypePicker({ visible, slotIndex, treasury, onCancel, onSelect }: RingTypePickerProps) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>Build in Slot {slotIndex}</Text>
          <ScrollView>
            {BUILDABLE_RING_TYPES.map((type) => {
              const cost = RING_TOTAL_BUILD_COST[type];
              const affordable = treasury >= cost;
              return (
                <Pressable
                  key={type}
                  disabled={!affordable}
                  style={[styles.option, !affordable && styles.optionDisabled]}
                  onPress={() => onSelect(type)}
                >
                  <Text style={[styles.optionLabel, !affordable && styles.optionLabelDisabled]}>
                    {RING_TYPE_LABELS[type]}
                  </Text>
                  <Text style={[styles.optionCost, !affordable && styles.optionLabelDisabled]}>
                    ${cost.toLocaleString()}
                    {!affordable ? ' (insufficient funds)' : ''}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <Pressable style={styles.cancelButton} onPress={onCancel}>
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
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
    marginBottom: 16,
  },
  option: {
    borderColor: '#2a3444',
    borderWidth: 1,
    borderRadius: 8,
    padding: 14,
    marginBottom: 10,
  },
  optionDisabled: {
    opacity: 0.5,
  },
  optionLabel: {
    color: '#e8f4ff',
    fontSize: 15,
    fontWeight: '600',
  },
  optionCost: {
    color: '#cfe8ff',
    fontSize: 13,
    marginTop: 4,
  },
  optionLabelDisabled: {
    color: '#5a6478',
  },
  cancelButton: {
    marginTop: 8,
    alignItems: 'center',
    paddingVertical: 12,
  },
  cancelButtonText: {
    color: '#8a94a6',
    fontSize: 14,
  },
});
