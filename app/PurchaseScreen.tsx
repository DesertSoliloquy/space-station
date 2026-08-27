import { useState } from 'react';
import { Alert, Image, Modal, Platform, Pressable, ScrollView, SectionList, StyleSheet, Text, ToastAndroid, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAudioPlayer } from 'expo-audio';
import { EQUIPMENT_CATALOG, AI_LOGISTICS_TIERS, type EquipmentCatalogEntry, type PurchaseCategory } from '../engine/equipmentCatalog';
import { EQUIPMENT_IMAGES, AI_LOGISTICS_IMAGE } from './equipmentArt';
import { SUITE_IMAGES } from './suiteArt';
import { OUTER_PLANET_TRANSPORT_IMAGE } from './transportArt';
import { ALL_SUITE_NUMBERS, SUITE_PURCHASE_COST, SUITE_WEEKLY_MAINTENANCE, SUITE_WEEKLY_RENTAL_RATE } from '../engine/suites';
import { GRUBSTAKE_TIERS, type GrubstakeTier } from '../engine/prospecting';
import {
  PV_ARRAY_EXPANSION_COST,
  PV_ARRAY_EXPANSION_EU,
  LAGRANGE_EXPANSION_COST,
  LAGRANGE_EXPANSION_EU,
  GENERATOR_FUEL_UNIT_PRICE,
  GENERATOR_FUEL_ENERGY_YIELD,
} from '../engine/energy';
import { useGameStore } from '../store/gameStore';
import type { SqlDatabase } from '../data/sqlite/types';
import type { OrbitalSuite, SuiteNumber, Milestone } from '../types';

interface PurchaseScreenProps {
  visible: boolean;
  db: SqlDatabase;
  treasury: number;
  orbitalSuites: OrbitalSuite[];
  milestones: Milestone[];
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

type PurchaseRow =
  | { kind: 'suite'; suiteNumber: SuiteNumber }
  | { kind: 'prospecting' }
  | { kind: 'equipment'; entry: EquipmentCatalogEntry }
  | { kind: 'ai-logistics' }
  | { kind: 'energy-pv' }
  | { kind: 'energy-lagrange' }
  | { kind: 'energy-fuel' };

function rowKey(row: PurchaseRow): string {
  switch (row.kind) {
    case 'suite':
      return `suite-${row.suiteNumber}`;
    case 'prospecting':
      return 'prospecting';
    case 'equipment':
      return `equipment-${row.entry.slug}`;
    case 'ai-logistics':
      return 'ai-logistics';
    case 'energy-pv':
      return 'energy-pv';
    case 'energy-lagrange':
      return 'energy-lagrange';
    case 'energy-fuel':
      return 'energy-fuel';
  }
}

// space-station-phase6a-purchasing.md: the equipment purchase screen. "Set"
// categories (farming-equipment, medical-supplies-set, security-*,
// food-water, it-server-set per the naming convention doc) show every
// variant for the player to pick from; everything else shows one
// (randomly chosen) variant, per the manifest's existing rule.
export default function PurchaseScreen({ visible, db, treasury, orbitalSuites, milestones, onClose }: PurchaseScreenProps) {
  const insets = useSafeAreaInsets();
  const buyEquipment = useGameStore((s) => s.buyEquipment);
  const buyAiLogistics = useGameStore((s) => s.buyAiLogistics);
  const buySuite = useGameStore((s) => s.buySuite);
  const grubstakeProspector = useGameStore((s) => s.grubstakeProspector);
  const buyPvArrayExpansion = useGameStore((s) => s.buyPvArrayExpansion);
  const buyLagrangeExpansion = useGameStore((s) => s.buyLagrangeExpansion);
  const buyGeneratorFuel = useGameStore((s) => s.buyGeneratorFuel);
  const [zoomedImage, setZoomedImage] = useState<number | null>(null);
  const pingPlayer = useAudioPlayer(require('../assets/sounds/ping.wav'));

  // Confirms a successful purchase: a short toast (the only lightweight,
  // reliably-rendering notice mechanism available here — this session has
  // already found several custom-overlay rendering bugs on real Android
  // hardware, so a native OS-level toast is deliberately preferred over
  // another hand-rolled banner component) plus a "ping" sound.
  // ToastAndroid is Android-only, which matches this project's Android-
  // first scope (AGENTS.md — iOS deferred to Phase 10).
  const notifyPurchase = (message: string) => {
    if (Platform.OS === 'android') ToastAndroid.show(message, ToastAndroid.SHORT);
    pingPlayer.seekTo(0);
    pingPlayer.play();
  };

  // space-station-addendum-achievements.md — engine/purchasing.ts's
  // buyEquipment/buyAiLogistics both run checkMilestones() internally and
  // fold any newly-unlocked entry straight into the persisted save, but
  // the store's action signature stays a plain `Promise<string | null>`
  // (matching every other action) rather than a one-off richer return
  // type — so the notification is detected here instead, by diffing
  // milestones.length against the store's freshest state right after the
  // await resolves. A short delay keeps it from visually colliding with
  // the purchase toast above.
  const notifyIfMilestoneUnlocked = (milestonesBefore: number) => {
    const current = useGameStore.getState().save?.milestones ?? [];
    if (current.length <= milestonesBefore) return;
    const newest = current[current.length - 1];
    setTimeout(() => Alert.alert(`Achievement Unlocked: ${newest.title}`, newest.flavorText), 400);
  };

  // Every handler below is wrapped in try/catch rather than only checking
  // the returned error string — an unhandled rejection from a thrown
  // exception (e.g. a SQLite write failure) otherwise vanishes silently in
  // a release build, with no crash and no visible feedback at all.
  const handleBuy = async (slug: string, variantIndex: number, quantity: number, label: string) => {
    const milestonesBefore = milestones.length;
    try {
      const error = await buyEquipment(db, slug, variantIndex, quantity);
      if (error) Alert.alert('Cannot buy', error);
      else {
        notifyPurchase(`Purchased ${label} ×${quantity}`);
        notifyIfMilestoneUnlocked(milestonesBefore);
      }
    } catch (err) {
      Alert.alert('Purchase failed', err instanceof Error ? err.message : String(err));
    }
  };

  const handleBuyAiLogistics = async (weeks: 1 | 4 | 12) => {
    const milestonesBefore = milestones.length;
    try {
      const error = await buyAiLogistics(db, weeks);
      if (error) Alert.alert('Cannot buy', error);
      else {
        notifyPurchase(`AI logistics contract purchased (${weeks} wk)`);
        notifyIfMilestoneUnlocked(milestonesBefore);
      }
    } catch (err) {
      Alert.alert('Purchase failed', err instanceof Error ? err.message : String(err));
    }
  };

  const handleBuySuite = async (suiteNumber: SuiteNumber) => {
    try {
      const error = await buySuite(db, suiteNumber);
      if (error) Alert.alert('Cannot buy', error);
      else notifyPurchase(`Orbital Suite ${suiteNumber} purchased`);
    } catch (err) {
      Alert.alert('Purchase failed', err instanceof Error ? err.message : String(err));
    }
  };

  const handleGrubstake = async (tier: GrubstakeTier) => {
    try {
      const error = await grubstakeProspector(db, tier);
      if (error) Alert.alert('Cannot grubstake', error);
      else notifyPurchase('Prospector grubstaked');
    } catch (err) {
      Alert.alert('Grubstake failed', err instanceof Error ? err.message : String(err));
    }
  };

  const handleBuyPvArray = async () => {
    try {
      const error = await buyPvArrayExpansion(db);
      if (error) Alert.alert('Cannot buy', error);
      else notifyPurchase(`PV array expanded (+${PV_ARRAY_EXPANSION_EU} EU)`);
    } catch (err) {
      Alert.alert('Purchase failed', err instanceof Error ? err.message : String(err));
    }
  };

  const handleBuyLagrange = async () => {
    try {
      const error = await buyLagrangeExpansion(db);
      if (error) Alert.alert('Cannot buy', error);
      else notifyPurchase(`Lagrange solar utility expanded (+${LAGRANGE_EXPANSION_EU} EU)`);
    } catch (err) {
      Alert.alert('Purchase failed', err instanceof Error ? err.message : String(err));
    }
  };

  const handleBuyGeneratorFuel = async (quantity: number) => {
    try {
      const error = await buyGeneratorFuel(db, quantity);
      if (error) Alert.alert('Cannot buy', error);
      else notifyPurchase(`Generator fuel purchased ×${quantity}`);
    } catch (err) {
      Alert.alert('Purchase failed', err instanceof Error ? err.message : String(err));
    }
  };

  // A plain ScrollView here previously kept every card (and every large
  // image on it — suites, equipment "set" strips, thumbLarge images) always
  // mounted at once, for as long as the Purchase screen stayed open.
  // Android's native image decoder has a hard bitmap-memory-pool cap, and
  // scrolling far enough through the full catalog reliably ran it dry —
  // images further down the list simply stopped rendering. SectionList
  // virtualizes: rows scrolled off-screen actually unmount, letting that
  // memory get reclaimed, the same way any long image-heavy list needs to
  // work on Android.
  const sections: { title: string; data: PurchaseRow[] }[] = [
    {
      title: 'Orbital Suites',
      data: ALL_SUITE_NUMBERS.map((suiteNumber) => ({ kind: 'suite' as const, suiteNumber })),
    },
    { title: 'Prospecting', data: [{ kind: 'prospecting' as const }] },
    {
      title: 'Energy',
      data: [{ kind: 'energy-pv' as const }, { kind: 'energy-lagrange' as const }, { kind: 'energy-fuel' as const }],
    },
    ...CATEGORY_ORDER.map((category) => {
      const items = EQUIPMENT_CATALOG.filter((e) => e.category === category);
      if (items.length === 0 && category !== 'it-services') return null;
      const data: PurchaseRow[] = items.map((entry) => ({ kind: 'equipment' as const, entry }));
      if (category === 'it-services') data.push({ kind: 'ai-logistics' as const });
      return { title: CATEGORY_LABELS[category], data };
    }).filter((s): s is { title: string; data: PurchaseRow[] } => s !== null),
  ];

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View
        style={[
          styles.screen,
          { paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right },
        ]}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Purchase Equipment</Text>
          <Text style={styles.treasury}>${treasury.toLocaleString()}</Text>
        </View>
        <SectionList
          sections={sections}
          keyExtractor={rowKey}
          contentContainerStyle={styles.content}
          renderSectionHeader={({ section }) => <Text style={styles.sectionTitle}>{section.title}</Text>}
          renderItem={({ item }) => {
            switch (item.kind) {
              case 'suite':
                return (
                  <SuiteCard
                    suiteNumber={item.suiteNumber}
                    owned={orbitalSuites.find((s) => s.suiteNumber === item.suiteNumber) ?? null}
                    treasury={treasury}
                    onBuy={handleBuySuite}
                    onZoom={setZoomedImage}
                  />
                );
              case 'prospecting':
                return <ProspectingCard treasury={treasury} onGrubstake={handleGrubstake} onZoom={setZoomedImage} />;
              case 'equipment':
                return <EquipmentCard entry={item.entry} treasury={treasury} onBuy={handleBuy} onZoom={setZoomedImage} />;
              case 'ai-logistics':
                return <AiLogisticsCard treasury={treasury} onBuy={handleBuyAiLogistics} onZoom={setZoomedImage} />;
              case 'energy-pv':
                return (
                  <EnergyExpansionCard
                    label="PV Array Expansion"
                    description="Station-mounted solar panels — cheaper, but output rises and falls with solar/orbital conditions."
                    cost={PV_ARRAY_EXPANSION_COST}
                    euGained={PV_ARRAY_EXPANSION_EU}
                    treasury={treasury}
                    onBuy={handleBuyPvArray}
                  />
                );
              case 'energy-lagrange':
                return (
                  <EnergyExpansionCard
                    label="Lagrange Solar Utility"
                    description="Solar collection at a Lagrange point — pricier, but steady, full-capacity output at all times."
                    cost={LAGRANGE_EXPANSION_COST}
                    euGained={LAGRANGE_EXPANSION_EU}
                    treasury={treasury}
                    onBuy={handleBuyLagrange}
                  />
                );
              case 'energy-fuel':
                return <GeneratorFuelCard treasury={treasury} onBuy={handleBuyGeneratorFuel} />;
            }
          }}
          // Off-screen images can be released more eagerly than the
          // (generous, list-of-text-rows-oriented) RN defaults, since each
          // row here is one or more large decoded bitmaps rather than text.
          windowSize={2}
          maxToRenderPerBatch={3}
          updateCellsBatchingPeriod={50}
          removeClippedSubviews
        />
        <Pressable style={styles.closeButton} onPress={onClose}>
          <Text style={styles.closeButtonText}>Close</Text>
        </Pressable>
        {/* Full-aspect-ratio zoomed view, rendered as a plain absolutely-
            positioned overlay within this same (already-open) Modal rather
            than as a second, nested <Modal> — the "set" thumb strip only
            ever shows small 90x60 selectable thumbnails, so this is the
            only place a player can actually see one of those images at
            real size.
            Rendered as a sibling inside this same (already-open) Modal
            rather than a second nested Modal — that was one of several
            theories chased before an onError handler surfaced the real
            cause: Android's native image decoder (Fresco) has a hard
            bitmap-memory-pool cap, and this app's many large WebP images
            fill it close to the ceiling over a real play session. A
            near-full-screen decode didn't fit in the little headroom
            left and failed natively with no JS exception — invisible
            until onError below caught it. Fixed by capping this view's
            size well under full-screen (see zoomImage in styles) so its
            decode request is a fraction of what it was. onError stays as
            a safety net in case an even longer session or a lower-memory
            device runs the pool dry again. */}
        {zoomedImage !== null && (
          <View style={styles.zoomOverlay}>
            <Pressable style={styles.zoomBackButton} onPress={() => setZoomedImage(null)}>
              <Text style={styles.zoomBackButtonText}>‹ Back</Text>
            </Pressable>
            <Image
              source={zoomedImage}
              style={styles.zoomImage}
              resizeMode="contain"
              onError={() => {
                // Dismiss first: leaving zoomedImage set kept this opaque,
                // full-screen overlay mounted with nothing but the Back
                // button reachable — every other tap (including Buy) was
                // silently swallowed by it until Back was tapped explicitly.
                setZoomedImage(null);
                Alert.alert(
                  'Image unavailable',
                  'Not enough memory to display this image right now — try closing and reopening the Purchase screen.'
                );
              }}
            />
          </View>
        )}
      </View>
    </Modal>
  );
}

function EquipmentCard({
  entry,
  treasury,
  onBuy,
  onZoom,
}: {
  entry: EquipmentCatalogEntry;
  treasury: number;
  onBuy: (slug: string, variantIndex: number, quantity: number, label: string) => void;
  onZoom: (image: number) => void;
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
            <Pressable
              key={i}
              onPress={() => {
                setSelectedVariant(i);
                onZoom(image);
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
        <Pressable onPress={() => onZoom(images[selectedVariant])}>
          <Image source={images[selectedVariant]} style={styles.thumbLarge} resizeMode="contain" />
        </Pressable>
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
          style={[styles.buyButton, !affordable && styles.buyButtonDisabled]}
          onPress={() => onBuy(entry.slug, selectedVariant, quantity, entry.label)}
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
  onZoom,
}: {
  treasury: number;
  onBuy: (weeks: 1 | 4 | 12) => void;
  onZoom: (image: number) => void;
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardLabel}>AI Logistics Contract</Text>
      <Pressable onPress={() => onZoom(AI_LOGISTICS_IMAGE)}>
        <Image source={AI_LOGISTICS_IMAGE} style={styles.thumbLarge} resizeMode="contain" />
      </Pressable>
      <View style={styles.tierRow}>
        {AI_LOGISTICS_TIERS.map((tier) => {
          const affordable = treasury >= tier.price;
          return (
            <Pressable
              key={tier.weeks}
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

// space-station-content-design.md Part 3 — repeatable capacity expansions.
// Text-only (no image) unlike the other cards here: neither the PV array
// nor the Lagrange utility has commissioned art, so this deliberately
// doesn't route through the generic EquipmentCard (which always renders an
// Image).
function EnergyExpansionCard({
  label,
  description,
  cost,
  euGained,
  treasury,
  onBuy,
}: {
  label: string;
  description: string;
  cost: number;
  euGained: number;
  treasury: number;
  onBuy: () => void;
}) {
  const affordable = treasury >= cost;
  return (
    <View style={styles.card}>
      <Text style={styles.cardLabel}>{label}</Text>
      <Text style={styles.suiteDescription}>{description}</Text>
      <Text style={styles.cardPrice}>+{euGained} EU capacity</Text>
      <Pressable style={[styles.buyButton, !affordable && styles.buyButtonDisabled]} onPress={onBuy}>
        <Text style={styles.buyButtonText}>Buy (${cost.toLocaleString()})</Text>
      </Pressable>
    </View>
  );
}

// Alien quark-gluon batteries reuse the existing Alien Energy Pod catalog
// item (Power & Fuel category above) rather than a new entry here — see
// engine/energy.ts.
function GeneratorFuelCard({ treasury, onBuy }: { treasury: number; onBuy: (quantity: number) => void }) {
  const [quantity, setQuantity] = useState(1);
  const totalCost = GENERATOR_FUEL_UNIT_PRICE * quantity;
  const affordable = treasury >= totalCost;
  return (
    <View style={styles.card}>
      <Text style={styles.cardLabel}>Generator Fuel</Text>
      <Text style={styles.suiteDescription}>
        Powers the backup generator, the last-resort energy source once solar and battery supply fall short — each
        unit covers {GENERATOR_FUEL_ENERGY_YIELD} EU of shortfall.
      </Text>
      <Text style={styles.cardPrice}>${GENERATOR_FUEL_UNIT_PRICE.toLocaleString()} each</Text>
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
        <Pressable style={[styles.buyButton, !affordable && styles.buyButtonDisabled]} onPress={() => onBuy(quantity)}>
          <Text style={styles.buyButtonText}>Buy (${totalCost.toLocaleString()})</Text>
        </Pressable>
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
  onZoom,
}: {
  treasury: number;
  onGrubstake: (tier: GrubstakeTier) => void;
  onZoom: (image: number) => void;
}) {
  const tiers = Object.values(GRUBSTAKE_TIERS);
  return (
    <View style={styles.card}>
      <Text style={styles.cardLabel}>Grubstake a Prospector</Text>
      {/* prospector-discoveries.md section 1 — the outer-planet transport
          is the art shown for the approval moment (the prospector's ship
          departing), same across all three tiers. */}
      <Pressable onPress={() => onZoom(OUTER_PLANET_TRANSPORT_IMAGE)}>
        <Image source={OUTER_PLANET_TRANSPORT_IMAGE} style={styles.thumbLarge} resizeMode="contain" />
      </Pressable>
      <Text style={styles.suiteDescription}>Most trips find nothing. A few become news. One, maybe, becomes legend.</Text>
      <View style={styles.tierRow}>
        {tiers.map((info) => {
          const affordable = treasury >= info.cost;
          return (
            <Pressable
              key={info.tier}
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
  onZoom,
}: {
  suiteNumber: SuiteNumber;
  owned: OrbitalSuite | null;
  treasury: number;
  onBuy: (suiteNumber: SuiteNumber) => void;
  onZoom: (image: number) => void;
}) {
  const affordable = treasury >= SUITE_PURCHASE_COST;
  const status = !owned ? 'Not owned' : owned.occupied ? 'Occupied' : 'Vacant';

  return (
    <View style={styles.suiteCard}>
      <Text style={styles.cardLabel}>Orbital Suite {suiteNumber}</Text>
      <Pressable onPress={() => onZoom(SUITE_IMAGES[suiteNumber])}>
        <Image source={SUITE_IMAGES[suiteNumber]} style={styles.thumbLarge} resizeMode="contain" />
      </Pressable>
      <Text style={styles.suiteDescription}>{SUITE_DESCRIPTIONS[suiteNumber]}</Text>
      <Text style={styles.cardPrice}>
        ${SUITE_WEEKLY_RENTAL_RATE[suiteNumber].toLocaleString()}/week rental — $
        {SUITE_WEEKLY_MAINTENANCE.toLocaleString()}/week maintenance
      </Text>
      <View style={styles.buyRow}>
        <Text style={styles.suiteStatus}>{status}</Text>
        {!owned && (
          <Pressable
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
  sectionTitle: {
    fontFamily: 'Orbitron_600SemiBold',
    color: '#4ea8de',
    fontSize: 13,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginTop: 14,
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
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Deliberately short of the full screen (not just cosmetic padding):
  // Android's native image decoder (Fresco) has a hard bitmap-memory-pool
  // cap, and after a real play session this app's many large WebP images
  // fill it close to the ceiling. Decode target size scales with rendered
  // area, so a near-full-screen zoom (previously width/height: '100%')
  // requested a decode that didn't fit in the little headroom left,
  // failing with a native "Pool hard cap violation" — invisible to JS (no
  // thrown error) until an onError handler surfaced the real message.
  // 65% linear (~42% area) balances that against the view being large
  // enough to actually call "zoomed in" — a first pass at 55% survived
  // roughly a dozen taps in a row before running out again, so this is a
  // real ceiling on a memory-constrained device, not a one-time fix; the
  // Purchase screen's own baseline footprint (list virtualization window,
  // and the always-resident ring renders behind every modal) was tightened
  // alongside this to buy back some of that headroom.
  zoomImage: {
    width: '65%',
    height: '65%',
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
