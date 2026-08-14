import { useState } from 'react';
import { Alert, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { EQUIPMENT_CATALOG, AI_LOGISTICS_TIERS, type EquipmentCatalogEntry, type PurchaseCategory } from '../engine/equipmentCatalog';
import { EQUIPMENT_IMAGES, AI_LOGISTICS_IMAGE } from './equipmentArt';
import { SUITE_IMAGES } from './suiteArt';
import { ALL_SUITE_NUMBERS, SUITE_PURCHASE_COST, SUITE_WEEKLY_MAINTENANCE, SUITE_WEEKLY_RENTAL_RATE } from '../engine/suites';
import { GRUBSTAKE_TIERS, type GrubstakeTier } from '../engine/prospecting';
import { LANDSCAPE_IMAGE_ASPECT_RATIO } from './imageAspectRatio';
import { useGameStore } from '../store/gameStore';
import type { SqlDatabase } from '../data/sqlite/types';
import type { OrbitalSuite, SuiteNumber } from '../types';

interface PurchaseScreenProps {
  visible: boolean;
  db: SqlDatabase;
  treasury: number;
  orbitalSuites: OrbitalSuite[];
  onClose: () => void;
}

// space-station-economics.md section 19 — interior character per suite.
const SUITE_DESCRIPTIONS: Record<SuiteNumber, string> = {
  1: 'Private pool, amber lounge, dramatic views',
  2: 'Central hub feature, neon entertainment system',
  3: 'Rich but slightly more utilitarian luxury',
  4: 'Chandelier dining, casino, top-tier finishes',
};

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
export default function PurchaseScreen({ visible, db, treasury, orbitalSuites, onClose }: PurchaseScreenProps) {
  const buyEquipment = useGameStore((s) => s.buyEquipment);
  const buyAiLogistics = useGameStore((s) => s.buyAiLogistics);
  const buySuite = useGameStore((s) => s.buySuite);
  const grubstakeProspector = useGameStore((s) => s.grubstakeProspector);

  const handleBuy = async (slug: string, variantIndex: number, quantity: number) => {
    const error = await buyEquipment(db, slug, variantIndex, quantity);
    if (error) Alert.alert('Cannot buy', error);
  };

  const handleBuyAiLogistics = async (weeks: 1 | 4 | 12) => {
    const error = await buyAiLogistics(db, weeks);
    if (error) Alert.alert('Cannot buy', error);
  };

  const handleBuySuite = async (suiteNumber: SuiteNumber) => {
    const error = await buySuite(db, suiteNumber);
    if (error) Alert.alert('Cannot buy', error);
  };

  const handleGrubstake = async (tier: GrubstakeTier) => {
    const error = await grubstakeProspector(db, tier);
    if (error) Alert.alert('Cannot grubstake', error);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <Text style={styles.title}>Purchase Equipment</Text>
          <Text style={styles.treasury}>${treasury.toLocaleString()}</Text>
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Orbital Suites</Text>
            {ALL_SUITE_NUMBERS.map((suiteNumber) => (
              <SuiteCard
                key={suiteNumber}
                suiteNumber={suiteNumber}
                owned={orbitalSuites.find((s) => s.suiteNumber === suiteNumber) ?? null}
                treasury={treasury}
                onBuy={handleBuySuite}
              />
            ))}
          </View>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Prospecting</Text>
            <ProspectingCard treasury={treasury} onGrubstake={handleGrubstake} />
          </View>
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

// Full-aspect-ratio zoomed view — the "set" thumb strip only ever shows
// small 90x60 selectable thumbnails, so this is the only place a player
// can actually see one of those images at real size. Explicit numeric
// width/height (not a CSS `aspectRatio` style) — aspectRatio on an <Image>
// inside a transparent Modal's flex:1 root didn't get bounded correctly
// and rendered the image oversized, bleeding off-screen. Same "compute
// literal pixel dimensions" approach as app/StationRender.tsx's SVG ring
// reveal, for the same reason: flexbox-relative sizing isn't reliable
// here, but plain arithmetic from useWindowDimensions is.
//
// Sized to fit inside BOTH the window's width and height, not width alone
// — filling the full window width and deriving height from the aspect
// ratio works in portrait (tall screen, height to spare), but in
// landscape the window is wide and short, so a width-only height
// calculation overflows well past the actual screen height.
function ImageZoomModal({ source, onClose }: { source: number | null; onClose: () => void }) {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const widthConstrainedHeight = windowWidth / LANDSCAPE_IMAGE_ASPECT_RATIO;
  const fitsWithinWindowHeight = widthConstrainedHeight <= windowHeight;
  const imageWidth = fitsWithinWindowHeight ? windowWidth : windowHeight * LANDSCAPE_IMAGE_ASPECT_RATIO;
  const imageHeight = fitsWithinWindowHeight ? widthConstrainedHeight : windowHeight;

  return (
    <Modal visible={source !== null} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.zoomOverlay}>
        <Pressable style={styles.zoomBackButton} onPress={onClose}>
          <Text style={styles.zoomBackButtonText}>‹ Back</Text>
        </Pressable>
        {source !== null && (
          <Image source={source} style={{ width: imageWidth, height: imageHeight, alignSelf: 'center' }} resizeMode="contain" />
        )}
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
  const [zoomedImage, setZoomedImage] = useState<number | null>(null);

  const totalCost = entry.unitPrice * quantity;
  const affordable = treasury >= totalCost;

  return (
    <View style={styles.card}>
      <Text style={styles.cardLabel}>{entry.label}</Text>
      {entry.displayMode === 'set' ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.variantRow}>
          {images.map((image, i) => (
            <Pressable
              key={i}
              onPress={() => {
                setSelectedVariant(i);
                setZoomedImage(image);
              }}
            >
              <Image
                source={image}
                style={[styles.thumb, i === selectedVariant && styles.thumbSelected]}
                resizeMode="cover"
              />
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <Pressable onPress={() => setZoomedImage(images[selectedVariant])}>
          <Image source={images[selectedVariant]} style={styles.thumbLarge} resizeMode="contain" />
        </Pressable>
      )}
      <ImageZoomModal source={zoomedImage} onClose={() => setZoomedImage(null)} />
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
  const [zoomedImage, setZoomedImage] = useState<number | null>(null);

  return (
    <View style={styles.card}>
      <Text style={styles.cardLabel}>AI Logistics Contract</Text>
      <Pressable onPress={() => setZoomedImage(AI_LOGISTICS_IMAGE)}>
        <Image source={AI_LOGISTICS_IMAGE} style={styles.thumbLarge} resizeMode="contain" />
      </Pressable>
      <ImageZoomModal source={zoomedImage} onClose={() => setZoomedImage(null)} />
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

// space-station-phase8-prospecting-aliens.md — "Grubstake a prospector,
// send them to the outer edge of the solar system, and see what comes
// back." Resolves immediately on purchase (unlike other purchases, this
// one produces a Station News entry right away — see engine/prospecting.ts).
function ProspectingCard({
  treasury,
  onGrubstake,
}: {
  treasury: number;
  onGrubstake: (tier: GrubstakeTier) => void;
}) {
  const tiers = Object.values(GRUBSTAKE_TIERS);
  return (
    <View style={styles.card}>
      <Text style={styles.cardLabel}>Grubstake a Prospector</Text>
      <Text style={styles.suiteDescription}>Most trips find nothing. A few become news. One, maybe, becomes legend.</Text>
      <View style={styles.tierRow}>
        {tiers.map((info) => {
          const affordable = treasury >= info.cost;
          return (
            <Pressable
              key={info.tier}
              disabled={!affordable}
              style={[styles.tierButton, !affordable && styles.buyButtonDisabled]}
              onPress={() => onGrubstake(info.tier)}
            >
              <Text style={styles.buyButtonText}>{info.label}</Text>
              <Text style={styles.tierPrice}>${info.cost.toLocaleString()}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// space-station-phase6a-addendum-suites.md / economics.md section 20 —
// larger card, single Confirm button (no quantity stepper), status label
// reflects not-owned / owned-vacant / owned-occupied.
function SuiteCard({
  suiteNumber,
  owned,
  treasury,
  onBuy,
}: {
  suiteNumber: SuiteNumber;
  owned: OrbitalSuite | null;
  treasury: number;
  onBuy: (suiteNumber: SuiteNumber) => void;
}) {
  const affordable = treasury >= SUITE_PURCHASE_COST;
  const status = !owned ? 'Not owned' : owned.occupied ? 'Occupied' : 'Vacant';
  const [zoomedImage, setZoomedImage] = useState<number | null>(null);

  return (
    <View style={styles.suiteCard}>
      <Text style={styles.cardLabel}>Orbital Suite {suiteNumber}</Text>
      <Pressable onPress={() => setZoomedImage(SUITE_IMAGES[suiteNumber])}>
        <Image source={SUITE_IMAGES[suiteNumber]} style={styles.thumbLarge} resizeMode="contain" />
      </Pressable>
      <ImageZoomModal source={zoomedImage} onClose={() => setZoomedImage(null)} />
      <Text style={styles.suiteDescription}>{SUITE_DESCRIPTIONS[suiteNumber]}</Text>
      <Text style={styles.cardPrice}>
        ${SUITE_WEEKLY_RENTAL_RATE[suiteNumber].toLocaleString()}/week rental — $
        {SUITE_WEEKLY_MAINTENANCE.toLocaleString()}/week maintenance
      </Text>
      <View style={styles.buyRow}>
        <Text style={styles.suiteStatus}>{status}</Text>
        {!owned && (
          <Pressable
            disabled={!affordable}
            style={[styles.buyButton, !affordable && styles.buyButtonDisabled]}
            onPress={() => onBuy(suiteNumber)}
          >
            <Text style={styles.buyButtonText}>Buy (${SUITE_PURCHASE_COST.toLocaleString()})</Text>
          </Pressable>
        )}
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
  suiteCard: {
    borderColor: '#4ea8de',
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  suiteDescription: {
    color: '#cfe8ff',
    fontSize: 13,
    marginBottom: 6,
  },
  suiteStatus: {
    color: '#9fd48a',
    fontSize: 13,
    fontWeight: '600',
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
  // 90x60 already matches LANDSCAPE_IMAGE_ASPECT_RATIO (1.5) — keep it that
  // way if this ever changes (see app/imageAspectRatio.ts).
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
  // Bounded height + resizeMode="contain" (not "cover"/aspectRatio): a card
  // thumbnail needs to stay compact and fit on screen without scrolling
  // through one giant image per card. aspectRatio (full image height) is
  // reserved for the dedicated full-screen zoom view below — see
  // ImageZoomModal and the "set" thumb strip's onPress.
  thumbLarge: {
    width: '100%',
    height: 160,
    borderRadius: 6,
    marginBottom: 8,
    backgroundColor: '#000',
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
  zoomOverlay: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
  },
  zoomBackButton: {
    position: 'absolute',
    top: 50,
    left: 20,
    zIndex: 10,
    paddingVertical: 8,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(20,26,38,0.85)',
    borderRadius: 8,
  },
  zoomBackButtonText: {
    color: '#e8f4ff',
    fontSize: 15,
    fontWeight: '600',
  },
});
