import { useState } from 'react';
import { Alert, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { EQUIPMENT_CATALOG, AI_LOGISTICS_TIERS, type EquipmentCatalogEntry, type PurchaseCategory } from '../engine/equipmentCatalog';
import { EQUIPMENT_IMAGES, AI_LOGISTICS_IMAGE } from './equipmentArt';
import { useGameStore } from '../store/gameStore';
import type { SqlDatabase } from '../data/sqlite/types';

interface PurchaseScreenProps {
  visible: boolean;
  db: SqlDatabase;
  treasury: number;
  onClose: () => void;
}

const CATEGORY_LABELS: Record<PurchaseCategory, string> = {
  medical: 'Medical',
  'food-water': 'Food & Water',
  'power-fuel': 'Power & Fuel',
  'construction-repair': 'Construction & Repair',
  security: 'Security',
  farming: 'Farming',
  'it-services': 'IT Services',
  'small-craft-bay': 'Small Craft Bay',
};

const CATEGORY_ORDER: PurchaseCategory[] = [
  'medical',
  'food-water',
  'power-fuel',
  'construction-repair',
  'security',
  'farming',
  'it-services',
  'small-craft-bay',
];

// space-station-phase6a-purchasing.md: the equipment purchase screen. "Set"
// categories (farming-equipment, medical-supplies-set, security-*,
// food-water, it-server-set per the naming convention doc) show every
// variant for the player to pick from; everything else shows one
// (randomly chosen) variant, per the manifest's existing rule.
export default function PurchaseScreen({ visible, db, treasury, onClose }: PurchaseScreenProps) {
  const buyEquipment = useGameStore((s) => s.buyEquipment);
  const buyAiLogistics = useGameStore((s) => s.buyAiLogistics);

  const handleBuy = async (slug: string, variantIndex: number, quantity: number) => {
    const error = await buyEquipment(db, slug, variantIndex, quantity);
    if (error) Alert.alert('Cannot buy', error);
  };

  const handleBuyAiLogistics = async (weeks: 1 | 4 | 12) => {
    const error = await buyAiLogistics(db, weeks);
    if (error) Alert.alert('Cannot buy', error);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <Text style={styles.title}>Purchase Equipment</Text>
          <Text style={styles.treasury}>${treasury.toLocaleString()}</Text>
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          {CATEGORY_ORDER.map((category) => {
            const items = EQUIPMENT_CATALOG.filter((e) => e.category === category);
            if (items.length === 0 && category !== 'it-services') return null;
            return (
              <View key={category} style={styles.section}>
                <Text style={styles.sectionTitle}>{CATEGORY_LABELS[category]}</Text>
                {items.map((entry) => (
                  <EquipmentCard key={entry.slug} entry={entry} treasury={treasury} onBuy={handleBuy} />
                ))}
                {category === 'it-services' && (
                  <AiLogisticsCard treasury={treasury} onBuy={handleBuyAiLogistics} />
                )}
              </View>
            );
          })}
        </ScrollView>
        <Pressable style={styles.closeButton} onPress={onClose}>
          <Text style={styles.closeButtonText}>Close</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

function EquipmentCard({
  entry,
  treasury,
  onBuy,
}: {
  entry: EquipmentCatalogEntry;
  treasury: number;
  onBuy: (slug: string, variantIndex: number, quantity: number) => void;
}) {
  const images = EQUIPMENT_IMAGES[entry.slug] ?? [];
  const [randomVariant] = useState(() => Math.floor(Math.random() * images.length));
  const [selectedVariant, setSelectedVariant] = useState(entry.displayMode === 'set' ? 0 : randomVariant);
  const [quantity, setQuantity] = useState(1);

  const totalCost = entry.unitPrice * quantity;
  const affordable = treasury >= totalCost;

  return (
    <View style={styles.card}>
      <Text style={styles.cardLabel}>{entry.label}</Text>
      {entry.displayMode === 'set' ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.variantRow}>
          {images.map((image, i) => (
            <Pressable key={i} onPress={() => setSelectedVariant(i)}>
              <Image
                source={image}
                style={[styles.thumb, i === selectedVariant && styles.thumbSelected]}
                resizeMode="cover"
              />
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <Image source={images[selectedVariant]} style={styles.thumbLarge} resizeMode="cover" />
      )}
      <Text style={styles.cardPrice}>${entry.unitPrice.toLocaleString()} each</Text>
      <View style={styles.buyRow}>
        <View style={styles.stepper}>
          <Pressable style={styles.stepperButton} onPress={() => setQuantity((q) => Math.max(1, q - 1))}>
            <Text style={styles.stepperButtonText}>-</Text>
          </Pressable>
          <Text style={styles.stepperValue}>{quantity}</Text>
          <Pressable style={styles.stepperButton} onPress={() => setQuantity((q) => q + 1)}>
            <Text style={styles.stepperButtonText}>+</Text>
          </Pressable>
        </View>
        <Pressable
          disabled={!affordable}
          style={[styles.buyButton, !affordable && styles.buyButtonDisabled]}
          onPress={() => onBuy(entry.slug, selectedVariant, quantity)}
        >
          <Text style={styles.buyButtonText}>Buy (${totalCost.toLocaleString()})</Text>
        </Pressable>
      </View>
    </View>
  );
}

function AiLogisticsCard({
  treasury,
  onBuy,
}: {
  treasury: number;
  onBuy: (weeks: 1 | 4 | 12) => void;
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardLabel}>AI Logistics Contract</Text>
      <Image source={AI_LOGISTICS_IMAGE} style={styles.thumbLarge} resizeMode="cover" />
      <View style={styles.tierRow}>
        {AI_LOGISTICS_TIERS.map((tier) => {
          const affordable = treasury >= tier.price;
          return (
            <Pressable
              key={tier.weeks}
              disabled={!affordable}
              style={[styles.tierButton, !affordable && styles.buyButtonDisabled]}
              onPress={() => onBuy(tier.weeks)}
            >
              <Text style={styles.buyButtonText}>{tier.weeks} wk</Text>
              <Text style={styles.tierPrice}>${tier.price.toLocaleString()}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#05070c',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 50,
    borderBottomColor: '#1a2231',
    borderBottomWidth: 1,
  },
  title: {
    fontFamily: 'Orbitron_700Bold',
    color: '#e8f4ff',
    fontSize: 18,
  },
  treasury: {
    color: '#9fd48a',
    fontSize: 15,
    fontWeight: '600',
  },
  content: {
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontFamily: 'Orbitron_600SemiBold',
    color: '#4ea8de',
    fontSize: 13,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  card: {
    borderColor: '#2a3444',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  cardLabel: {
    color: '#e8f4ff',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  variantRow: {
    marginBottom: 8,
  },
  thumb: {
    width: 90,
    height: 60,
    borderRadius: 6,
    marginRight: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  thumbSelected: {
    borderColor: '#4ea8de',
  },
  thumbLarge: {
    width: '100%',
    height: 110,
    borderRadius: 6,
    marginBottom: 8,
  },
  cardPrice: {
    color: '#cfe8ff',
    fontSize: 13,
    marginBottom: 10,
  },
  buyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepperButton: {
    borderColor: '#2a3444',
    borderWidth: 1,
    borderRadius: 6,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperButtonText: {
    color: '#e8f4ff',
    fontSize: 16,
  },
  stepperValue: {
    color: '#e8f4ff',
    fontSize: 15,
    minWidth: 24,
    textAlign: 'center',
  },
  buyButton: {
    backgroundColor: '#2f7bd6',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  buyButtonDisabled: {
    backgroundColor: '#2a3444',
  },
  buyButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  tierRow: {
    flexDirection: 'row',
    gap: 10,
  },
  tierButton: {
    flex: 1,
    backgroundColor: '#2f7bd6',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  tierPrice: {
    color: '#dceaff',
    fontSize: 11,
    marginTop: 2,
  },
  closeButton: {
    padding: 16,
    alignItems: 'center',
    borderTopColor: '#1a2231',
    borderTopWidth: 1,
  },
  closeButtonText: {
    color: '#8a94a6',
    fontSize: 14,
  },
});
