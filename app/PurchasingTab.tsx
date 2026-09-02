import { useState } from 'react';
import { Alert, Image, Platform, Pressable, ScrollView, StyleSheet, Text, ToastAndroid, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAudioPlayer } from 'expo-audio';
import { EQUIPMENT_CATALOG, AI_LOGISTICS_TIERS, type EquipmentCatalogEntry, type PurchaseCategory } from '../engine/equipmentCatalog';
import {
  EQUIPMENT_IMAGES,
  AI_LOGISTICS_IMAGE,
  PV_ARRAY_EXPANSION_IMAGE,
  LAGRANGE_SOLAR_UTILITY_IMAGE,
  GENERATOR_FUEL_IMAGE,
  DOCKING_BAY_EXPANSION_IMAGE,
} from './equipmentArt';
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
import { DOCKING_BAY_EXPANSION_COST, DOCKING_BAY_CAPACITY_PER_TIER } from '../engine/dockingBay';
import { getInventoryQuantity } from '../engine/inventory';
import { useGameStore } from '../store/gameStore';
import type { SqlDatabase } from '../data/sqlite/types';
import type { OrbitalSuite, SuiteNumber, Milestone, StationInventoryItem } from '../types';
import { colors, spacing, radius, shadow, font } from './theme';

interface PurchasingTabProps {
  db: SqlDatabase;
  treasury: number;
  orbitalSuites: OrbitalSuite[];
  stationInventory: StationInventoryItem[];
  milestones: Milestone[];
}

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
  // Renamed from "Small Craft Bay" — this tab now sells the docking-bay
  // capacity expansion (engine/dockingBay.ts's expandDockingBay, moved
  // here from Mining Operations) rather than Small Craft Bay Equipment.
  // The PurchaseCategory slug stays 'small-craft-bay' internally (still a
  // real, still-catalogued equipment item — see engine/equipmentCatalog.ts
  // — just no longer reachable from this screen) to avoid touching the
  // catalog data model or scripts/verify-phase6a.ts's affordability test.
  'small-craft-bay': 'Docking Bay',
};

const CATEGORY_NOTES: Record<PurchaseCategory, string> = {
  medical: 'Licence requirements and crew/tourist health.',
  'food-water': 'Consumed every week — keep a real reserve.',
  'power-fuel': 'Propellant, generator fuel, batteries and pods.',
  'construction-repair': 'Hull work and ring construction support.',
  security: 'Checkpoints and incident response.',
  farming: 'Offsets what you have to ship up.',
  'it-services': 'Guest network and station systems.',
  'small-craft-bay': 'Expand docking bay capacity.',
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

type TabCategory = 'suites' | 'prospecting' | 'energy' | PurchaseCategory;

const RAIL: { id: TabCategory; label: string; note: string }[] = [
  { id: 'suites', label: 'Orbital Suites', note: 'Capital purchase, one at a time — up to 4 total.' },
  { id: 'prospecting', label: 'Prospecting', note: 'Grubstake a prospector and see what comes back.' },
  { id: 'energy', label: 'Energy', note: 'Station-wide power capacity and generator fuel.' },
  ...CATEGORY_ORDER.map((id) => ({ id, label: CATEGORY_LABELS[id], note: CATEGORY_NOTES[id] })),
];

// Everything on this tab goes through the cart and "Confirm purchase" —
// including capital items (suites, energy expansions, AI logistics,
// prospecting grubstakes), not just equipment. Every kind but 'suite'
// carries a `quantity` (a suite can only ever be owned once, so it's a
// toggle rather than a count); a grubstake's quantity means "roll this
// tier N times," each an independent outcome resolved on confirm.
type CartLine =
  | { kind: 'equipment'; slug: string; variantIndex: number; quantity: number }
  | { kind: 'suite'; suiteNumber: SuiteNumber }
  | { kind: 'pv-expansion'; quantity: number }
  | { kind: 'lagrange-expansion'; quantity: number }
  | { kind: 'generator-fuel'; quantity: number }
  | { kind: 'docking-bay-expansion'; quantity: number }
  | { kind: 'ai-logistics'; weeks: 1 | 4 | 12; quantity: number }
  | { kind: 'prospecting'; tier: GrubstakeTier; quantity: number };

function equipmentCartKey(slug: string, variantIndex: number): string {
  return `equipment::${slug}::${variantIndex}`;
}
function suiteCartKey(suiteNumber: SuiteNumber): string {
  return `suite::${suiteNumber}`;
}
function aiLogisticsCartKey(weeks: number): string {
  return `ai-logistics::${weeks}`;
}
function prospectingCartKey(tier: GrubstakeTier): string {
  return `prospecting::${tier}`;
}

/** Adds `amount` to a quantity-bearing cart line, creating it if it
 * doesn't exist yet. Not used for 'suite' lines (no quantity concept). */
function bumpQuantity(
  setCart: React.Dispatch<React.SetStateAction<Record<string, CartLine>>>,
  key: string,
  amount: number,
  makeLine: (quantity: number) => CartLine
) {
  setCart((prev) => {
    const existing = prev[key];
    const existingQuantity = existing && existing.kind !== 'suite' ? existing.quantity : 0;
    return { ...prev, [key]: makeLine(existingQuantity + amount) };
  });
}

interface CartLineInfo {
  name: string;
  unitPrice: number;
}

function describeCartLine(line: CartLine): CartLineInfo | null {
  switch (line.kind) {
    case 'equipment': {
      const entry = EQUIPMENT_CATALOG.find((e) => e.slug === line.slug);
      return entry ? { name: entry.label, unitPrice: entry.unitPrice } : null;
    }
    case 'suite':
      return { name: `Orbital Suite ${line.suiteNumber}`, unitPrice: SUITE_PURCHASE_COST };
    case 'pv-expansion':
      return { name: 'PV Array Expansion', unitPrice: PV_ARRAY_EXPANSION_COST };
    case 'lagrange-expansion':
      return { name: 'Lagrange Solar Utility', unitPrice: LAGRANGE_EXPANSION_COST };
    case 'generator-fuel':
      return { name: 'Generator Fuel', unitPrice: GENERATOR_FUEL_UNIT_PRICE };
    case 'docking-bay-expansion':
      return { name: 'Docking Bay Expansion', unitPrice: DOCKING_BAY_EXPANSION_COST };
    case 'ai-logistics': {
      const tier = AI_LOGISTICS_TIERS.find((t) => t.weeks === line.weeks);
      return tier ? { name: `AI Logistics (${line.weeks} wk)`, unitPrice: tier.price } : null;
    }
    case 'prospecting': {
      const info = GRUBSTAKE_TIERS[line.tier];
      return info ? { name: `Grubstake — ${info.label}`, unitPrice: info.cost } : null;
    }
  }
}

function lineQuantity(line: CartLine): number {
  return line.kind === 'suite' ? 1 : line.quantity;
}

// Station Command redesign — category rail | item grid | sticky order
// panel, replacing the previous single long SectionList.
//
// Uses a plain ScrollView (not the old PurchaseScreen's SectionList) for
// the outer page: that virtualization existed because the old layout
// stacked every category's cards in one long list, and Android's image
// decoder ran out of headroom scrolling through all of them. This layout
// only ever mounts one category's (small, bounded) item set at a time —
// switching category unmounts the previous one's images entirely — so the
// underlying memory concern is addressed structurally instead. The cart
// list itself is a plain View inside that same outer scroll, not its own
// nested ScrollView: a same-axis ScrollView nested inside another one
// fights it for touch gestures on Android and effectively stops
// scrolling — the whole page scrolling as one unit is both simpler and
// the only way the cart list reliably scrolls at all.
export default function PurchasingTab({ db, treasury, orbitalSuites, stationInventory, milestones }: PurchasingTabProps) {
  const insets = useSafeAreaInsets();
  const buyEquipment = useGameStore((s) => s.buyEquipment);
  const buyAiLogistics = useGameStore((s) => s.buyAiLogistics);
  const buySuite = useGameStore((s) => s.buySuite);
  const grubstakeProspector = useGameStore((s) => s.grubstakeProspector);
  const buyPvArrayExpansion = useGameStore((s) => s.buyPvArrayExpansion);
  const buyLagrangeExpansion = useGameStore((s) => s.buyLagrangeExpansion);
  const buyGeneratorFuel = useGameStore((s) => s.buyGeneratorFuel);
  const expandDockingBay = useGameStore((s) => s.expandDockingBay);
  const [activeCategory, setActiveCategory] = useState<TabCategory>('suites');
  const [cart, setCart] = useState<Record<string, CartLine>>({});
  const [buyMessage, setBuyMessage] = useState('');
  const [zoomedImage, setZoomedImage] = useState<number | null>(null);
  // Guards against a second tap starting a second run through the cart
  // (each line is its own SQLite transaction) before the first finishes —
  // same purpose as gameStore's isAdvancingWeek, kept local here since
  // nothing outside this button can trigger a purchase.
  const [isConfirming, setIsConfirming] = useState(false);
  const pingPlayer = useAudioPlayer(require('../assets/sounds/ping.wav'));

  const notifyPurchase = (message: string) => {
    if (Platform.OS === 'android') ToastAndroid.show(message, ToastAndroid.SHORT);
    pingPlayer.seekTo(0);
    pingPlayer.play();
  };

  const notifyIfMilestoneUnlocked = (milestonesBefore: number) => {
    const current = useGameStore.getState().save?.milestones ?? [];
    if (current.length <= milestonesBefore) return;
    const newest = current[current.length - 1];
    setTimeout(() => Alert.alert(`Achievement Unlocked: ${newest.title}`, newest.flavorText), 400);
  };

  const handleAddEquipmentToCart = (slug: string, variantIndex: number, quantity: number) => {
    bumpQuantity(setCart, equipmentCartKey(slug, variantIndex), quantity, (q) => ({
      kind: 'equipment',
      slug,
      variantIndex,
      quantity: q,
    }));
    setBuyMessage('');
  };

  // Only one of each suite number can ever be owned, so — unlike the
  // quantity-bearing kinds — there's no meaningful "add more"; adding an
  // already-cart-added suite again is a no-op (the card itself disables
  // the button once it's in the cart).
  const handleAddSuiteToCart = (suiteNumber: SuiteNumber) => {
    setCart((prev) => ({ ...prev, [suiteCartKey(suiteNumber)]: { kind: 'suite', suiteNumber } }));
    setBuyMessage('');
  };

  const handleAddPvExpansion = () => {
    bumpQuantity(setCart, 'pv-expansion', 1, (quantity) => ({ kind: 'pv-expansion', quantity }));
    setBuyMessage('');
  };

  const handleAddLagrangeExpansion = () => {
    bumpQuantity(setCart, 'lagrange-expansion', 1, (quantity) => ({ kind: 'lagrange-expansion', quantity }));
    setBuyMessage('');
  };

  const handleAddGeneratorFuelToCart = (quantity: number) => {
    bumpQuantity(setCart, 'generator-fuel', quantity, (q) => ({ kind: 'generator-fuel', quantity: q }));
    setBuyMessage('');
  };

  const handleAddDockingBayExpansion = () => {
    bumpQuantity(setCart, 'docking-bay-expansion', 1, (quantity) => ({ kind: 'docking-bay-expansion', quantity }));
    setBuyMessage('');
  };

  const handleAddAiLogisticsToCart = (weeks: 1 | 4 | 12) => {
    bumpQuantity(setCart, aiLogisticsCartKey(weeks), 1, (quantity) => ({ kind: 'ai-logistics', weeks, quantity }));
    setBuyMessage('');
  };

  const handleAddProspectingToCart = (tier: GrubstakeTier) => {
    bumpQuantity(setCart, prospectingCartKey(tier), 1, (quantity) => ({ kind: 'prospecting', tier, quantity }));
    setBuyMessage('');
  };

  const handleCartQuantity = (key: string, delta: number) => {
    setCart((prev) => {
      const existing = prev[key];
      if (!existing || existing.kind === 'suite') return prev;
      const nextQuantity = existing.quantity + delta;
      if (nextQuantity <= 0) {
        const { [key]: _removed, ...rest } = prev;
        return rest;
      }
      return { ...prev, [key]: { ...existing, quantity: nextQuantity } };
    });
  };

  const handleRemoveCartLine = (key: string) => {
    setCart((prev) => {
      const { [key]: _removed, ...rest } = prev;
      return rest;
    });
  };

  interface DisplayCartLine {
    key: string;
    name: string;
    detail: string;
    lineTotal: number;
    quantity: number;
    line: CartLine;
  }

  const cartLines: DisplayCartLine[] = Object.entries(cart)
    .map(([key, line]): DisplayCartLine | null => {
      const info = describeCartLine(line);
      if (!info) return null;
      const quantity = lineQuantity(line);
      return {
        key,
        name: info.name,
        detail: `$${info.unitPrice.toLocaleString()} each · $${(info.unitPrice * quantity).toLocaleString()}`,
        lineTotal: info.unitPrice * quantity,
        quantity,
        line,
      };
    })
    .filter((x): x is DisplayCartLine => x !== null);
  const cartTotal = cartLines.reduce((sum, { lineTotal }) => sum + lineTotal, 0);
  const cashAfter = treasury - cartTotal;
  const confirmDisabled = cartLines.length === 0 || cashAfter < 0 || isConfirming;

  const handleConfirmOrder = async () => {
    if (isConfirming) return;
    setIsConfirming(true);
    const milestonesBefore = milestones.length;
    try {
      for (const { line } of cartLines) {
        let error: string | null = null;
        switch (line.kind) {
          case 'equipment':
            error = await buyEquipment(db, line.slug, line.variantIndex, line.quantity);
            break;
          case 'suite':
            error = await buySuite(db, line.suiteNumber);
            break;
          case 'generator-fuel':
            error = await buyGeneratorFuel(db, line.quantity);
            break;
          case 'docking-bay-expansion':
            for (let i = 0; i < line.quantity && !error; i++) error = await expandDockingBay(db);
            break;
          case 'pv-expansion':
            for (let i = 0; i < line.quantity && !error; i++) error = await buyPvArrayExpansion(db);
            break;
          case 'lagrange-expansion':
            for (let i = 0; i < line.quantity && !error; i++) error = await buyLagrangeExpansion(db);
            break;
          case 'ai-logistics':
            for (let i = 0; i < line.quantity && !error; i++) error = await buyAiLogistics(db, line.weeks);
            break;
          case 'prospecting':
            for (let i = 0; i < line.quantity && !error; i++) error = await grubstakeProspector(db, line.tier);
            break;
        }
        if (error) {
          Alert.alert('Cannot complete order', error);
          return;
        }
      }
      setCart({});
      notifyPurchase('Order placed.');
      setBuyMessage('Order placed.');
      notifyIfMilestoneUnlocked(milestonesBefore);
    } catch (err) {
      Alert.alert('Order failed', err instanceof Error ? err.message : String(err));
    } finally {
      setIsConfirming(false);
    }
  };

  const activeRailEntry = RAIL.find((r) => r.id === activeCategory)!;

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.grid,
          {
            paddingBottom: insets.bottom + spacing[6],
            paddingLeft: insets.left + spacing[6],
            paddingRight: insets.right + spacing[6],
          },
        ]}
      >
        <View style={styles.rail}>
          <Text style={styles.railTitle}>Catalog</Text>
          {RAIL.map((cat) => {
            const active = cat.id === activeCategory;
            return (
              <Pressable
                key={cat.id}
                style={[styles.railButton, active && styles.railButtonActive]}
                onPress={() => setActiveCategory(cat.id)}
              >
                <Text style={[styles.railButtonText, active && styles.railButtonTextActive]}>{cat.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.itemColumn}>
          <Text style={styles.categoryTitle}>{activeRailEntry.label}</Text>
          <Text style={styles.categoryNote}>{activeRailEntry.note}</Text>
          <View style={styles.itemGrid}>
            {activeCategory === 'suites' &&
              ALL_SUITE_NUMBERS.map((suiteNumber) => (
                <SuiteCard
                  key={suiteNumber}
                  suiteNumber={suiteNumber}
                  owned={orbitalSuites.find((s) => s.suiteNumber === suiteNumber) ?? null}
                  inCart={suiteCartKey(suiteNumber) in cart}
                  treasury={treasury}
                  cartTotal={cartTotal}
                  onAdd={handleAddSuiteToCart}
                  onZoom={setZoomedImage}
                />
              ))}
            {activeCategory === 'prospecting' && (
              <ProspectingCard treasury={treasury} cartTotal={cartTotal} onAdd={handleAddProspectingToCart} onZoom={setZoomedImage} />
            )}
            {activeCategory === 'energy' && (
              <>
                <EnergyExpansionCard
                  label="PV Array Expansion"
                  description="Station-mounted solar panels — cheaper, but output rises and falls with solar/orbital conditions."
                  image={PV_ARRAY_EXPANSION_IMAGE}
                  cost={PV_ARRAY_EXPANSION_COST}
                  euGained={PV_ARRAY_EXPANSION_EU}
                  treasury={treasury}
                  cartTotal={cartTotal}
                  onAdd={handleAddPvExpansion}
                  onZoom={setZoomedImage}
                />
                <EnergyExpansionCard
                  label="Lagrange Solar Utility"
                  description="Solar collection at a Lagrange point — pricier, but steady, full-capacity output at all times."
                  image={LAGRANGE_SOLAR_UTILITY_IMAGE}
                  cost={LAGRANGE_EXPANSION_COST}
                  euGained={LAGRANGE_EXPANSION_EU}
                  treasury={treasury}
                  cartTotal={cartTotal}
                  onAdd={handleAddLagrangeExpansion}
                  onZoom={setZoomedImage}
                />
                <GeneratorFuelCard
                  onHand={getInventoryQuantity(stationInventory, 'generator-fuel')}
                  treasury={treasury}
                  cartTotal={cartTotal}
                  onAdd={handleAddGeneratorFuelToCart}
                  onZoom={setZoomedImage}
                />
              </>
            )}
            {activeCategory === 'small-craft-bay' && (
              <DockingBayExpansionCard treasury={treasury} cartTotal={cartTotal} onAdd={handleAddDockingBayExpansion} onZoom={setZoomedImage} />
            )}
            {/* 'small-craft-bay' excluded here — its Purchasing-tab slot now
                shows the docking-bay expansion above instead of the old
                Small Craft Bay Equipment catalog item. */}
            {CATEGORY_ORDER.includes(activeCategory as PurchaseCategory) && activeCategory !== 'small-craft-bay' && (
              <>
                {EQUIPMENT_CATALOG.filter((e) => e.category === activeCategory).map((entry) => (
                  <EquipmentCard
                    key={entry.slug}
                    entry={entry}
                    onHand={getInventoryQuantity(stationInventory, entry.slug)}
                    onAdd={handleAddEquipmentToCart}
                    onZoom={setZoomedImage}
                  />
                ))}
                {activeCategory === 'it-services' && (
                  <AiLogisticsCard treasury={treasury} cartTotal={cartTotal} onAdd={handleAddAiLogisticsToCart} onZoom={setZoomedImage} />
                )}
              </>
            )}
          </View>
        </View>

        <View style={[styles.orderPanel, shadow.resting]}>
          <Text style={styles.categoryTitle}>Order</Text>
          <Text style={styles.categoryNote}>Nothing is purchased until you confirm</Text>
          <View style={styles.cartList}>
            {cartLines.length === 0 ? (
              <View style={styles.cartEmpty}>
                <Text style={styles.cartEmptyText}>Nothing ordered yet.</Text>
              </View>
            ) : (
              cartLines.map(({ key, name, detail, quantity, line }) => (
                <View key={key} style={styles.cartLine}>
                  <View style={styles.cartLineInfo}>
                    <Text style={styles.cartLineName}>{name}</Text>
                    <Text style={styles.cartLineDetail}>{detail}</Text>
                  </View>
                  {line.kind === 'suite' ? (
                    <Pressable style={styles.stepperButton} onPress={() => handleRemoveCartLine(key)}>
                      <Text style={styles.stepperButtonText}>×</Text>
                    </Pressable>
                  ) : (
                    <>
                      <Pressable style={styles.stepperButton} onPress={() => handleCartQuantity(key, -1)}>
                        <Text style={styles.stepperButtonText}>-</Text>
                      </Pressable>
                      <Text style={styles.cartLineQty}>{quantity}</Text>
                      <Pressable style={styles.stepperButton} onPress={() => handleCartQuantity(key, 1)}>
                        <Text style={styles.stepperButtonText}>+</Text>
                      </Pressable>
                    </>
                  )}
                </View>
              ))
            )}
          </View>
          <View style={styles.orderTotalRow}>
            <Text style={styles.categoryNote}>Order total</Text>
            <Text style={styles.orderTotalValue}>${cartTotal.toLocaleString()}</Text>
          </View>
          <View style={styles.cashAfterRow}>
            <Text style={styles.categoryNote}>Cash after purchase</Text>
            <Text style={[styles.cashAfterValue, cashAfter < 0 && styles.cashAfterNegative]}>
              ${Math.round(cashAfter).toLocaleString()}
            </Text>
          </View>
          <Pressable
            style={[styles.confirmButton, confirmDisabled && styles.confirmButtonDisabled, !confirmDisabled && shadow.emphasis]}
            disabled={confirmDisabled}
            onPress={handleConfirmOrder}
          >
            <Text style={styles.confirmButtonText}>{isConfirming ? 'Placing order…' : 'Confirm purchase'}</Text>
          </Pressable>
          {!!buyMessage && <Text style={styles.buyMessage}>{buyMessage}</Text>}
        </View>
      </ScrollView>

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
              setZoomedImage(null);
              Alert.alert(
                'Image unavailable',
                'Not enough memory to display this image right now — try switching categories and back.'
              );
            }}
          />
        </View>
      )}
    </View>
  );
}

function EquipmentCard({
  entry,
  onHand,
  onAdd,
  onZoom,
}: {
  entry: EquipmentCatalogEntry;
  onHand: number;
  onAdd: (slug: string, variantIndex: number, quantity: number, label: string) => void;
  onZoom: (image: number) => void;
}) {
  const images = EQUIPMENT_IMAGES[entry.slug] ?? [];
  const [randomVariant] = useState(() => Math.floor(Math.random() * images.length));
  const [selectedVariant, setSelectedVariant] = useState(entry.displayMode === 'set' ? 0 : randomVariant);
  const [quantity, setQuantity] = useState(1);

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
      <View style={styles.priceRow}>
        <Text style={styles.cardPrice}>${entry.unitPrice.toLocaleString()}</Text>
        <Text style={styles.onHandText}>on hand {onHand.toLocaleString()}</Text>
      </View>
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
          style={styles.addButton}
          onPress={() => onAdd(entry.slug, selectedVariant, quantity, entry.label)}
        >
          <Text style={styles.addButtonText}>Add</Text>
        </Pressable>
      </View>
    </View>
  );
}

function AiLogisticsCard({
  treasury,
  cartTotal,
  onAdd,
  onZoom,
}: {
  treasury: number;
  cartTotal: number;
  onAdd: (weeks: 1 | 4 | 12) => void;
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
          const affordable = treasury - cartTotal >= tier.price;
          return (
            <Pressable
              key={tier.weeks}
              style={[styles.tierButton, !affordable && styles.buyButtonDisabled]}
              onPress={() => onAdd(tier.weeks)}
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

function EnergyExpansionCard({
  label,
  description,
  image,
  cost,
  euGained,
  treasury,
  cartTotal,
  onAdd,
  onZoom,
}: {
  label: string;
  description: string;
  image: number;
  cost: number;
  euGained: number;
  treasury: number;
  cartTotal: number;
  onAdd: () => void;
  onZoom: (image: number) => void;
}) {
  const affordable = treasury - cartTotal >= cost;
  return (
    <View style={styles.card}>
      <Text style={styles.cardLabel}>{label}</Text>
      <Pressable onPress={() => onZoom(image)}>
        <Image source={image} style={styles.thumbLarge} resizeMode="contain" />
      </Pressable>
      <Text style={styles.cardDescription}>{description}</Text>
      <Text style={styles.cardPrice}>+{euGained} EU capacity</Text>
      <Pressable style={[styles.buyButton, !affordable && styles.buyButtonDisabled]} onPress={onAdd}>
        <Text style={styles.buyButtonText}>Add (${cost.toLocaleString()})</Text>
      </Pressable>
    </View>
  );
}

// Moved here from the Mining Operations tab's "Expand Docking Bay" button
// (same engine/dockingBay.ts expandDockingBay call, same cost/capacity
// constants) so it can go through the cart/Confirm-purchase flow like
// every other capital item on this screen.
function DockingBayExpansionCard({
  treasury,
  cartTotal,
  onAdd,
  onZoom,
}: {
  treasury: number;
  cartTotal: number;
  onAdd: () => void;
  onZoom: (image: number) => void;
}) {
  const affordable = treasury - cartTotal >= DOCKING_BAY_EXPANSION_COST;
  return (
    <View style={styles.card}>
      <Text style={styles.cardLabel}>Expand Docking Bay</Text>
      <Pressable onPress={() => onZoom(DOCKING_BAY_EXPANSION_IMAGE)}>
        <Image source={DOCKING_BAY_EXPANSION_IMAGE} style={styles.thumbLarge} resizeMode="contain" />
      </Pressable>
      <Text style={styles.cardDescription}>Adds another tier to the docking bay ring, raising docked-ship capacity.</Text>
      <Text style={styles.cardPrice}>+{DOCKING_BAY_CAPACITY_PER_TIER} capacity</Text>
      <Pressable style={[styles.buyButton, !affordable && styles.buyButtonDisabled]} onPress={onAdd}>
        <Text style={styles.buyButtonText}>Add (${DOCKING_BAY_EXPANSION_COST.toLocaleString()})</Text>
      </Pressable>
    </View>
  );
}

function GeneratorFuelCard({
  onHand,
  treasury,
  cartTotal,
  onAdd,
  onZoom,
}: {
  onHand: number;
  treasury: number;
  cartTotal: number;
  onAdd: (quantity: number) => void;
  onZoom: (image: number) => void;
}) {
  const [quantity, setQuantity] = useState(1);
  const totalCost = GENERATOR_FUEL_UNIT_PRICE * quantity;
  const affordable = treasury - cartTotal >= totalCost;
  return (
    <View style={styles.card}>
      <Text style={styles.cardLabel}>Generator Fuel</Text>
      <Pressable onPress={() => onZoom(GENERATOR_FUEL_IMAGE)}>
        <Image source={GENERATOR_FUEL_IMAGE} style={styles.thumbLarge} resizeMode="contain" />
      </Pressable>
      <Text style={styles.cardDescription}>
        Powers the backup generator once solar and battery supply fall short — each unit covers{' '}
        {GENERATOR_FUEL_ENERGY_YIELD} EU of shortfall.
      </Text>
      <View style={styles.priceRow}>
        <Text style={styles.cardPrice}>${GENERATOR_FUEL_UNIT_PRICE.toLocaleString()}</Text>
        <Text style={styles.onHandText}>on hand {onHand.toLocaleString()}</Text>
      </View>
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
        <Pressable style={[styles.buyButton, !affordable && styles.buyButtonDisabled]} onPress={() => onAdd(quantity)}>
          <Text style={styles.buyButtonText}>Add (${totalCost.toLocaleString()})</Text>
        </Pressable>
      </View>
    </View>
  );
}

function ProspectingCard({
  treasury,
  cartTotal,
  onAdd,
  onZoom,
}: {
  treasury: number;
  cartTotal: number;
  onAdd: (tier: GrubstakeTier) => void;
  onZoom: (image: number) => void;
}) {
  const tiers = Object.values(GRUBSTAKE_TIERS);
  return (
    <View style={styles.card}>
      <Text style={styles.cardLabel}>Grubstake a Prospector</Text>
      <Pressable onPress={() => onZoom(OUTER_PLANET_TRANSPORT_IMAGE)}>
        <Image source={OUTER_PLANET_TRANSPORT_IMAGE} style={styles.thumbLarge} resizeMode="contain" />
      </Pressable>
      <Text style={styles.cardDescription}>
        Most trips find nothing. A few become news. One, maybe, becomes legend. Resolved when you confirm the order.
      </Text>
      <View style={styles.tierRow}>
        {tiers.map((info) => {
          const affordable = treasury - cartTotal >= info.cost;
          return (
            <Pressable
              key={info.tier}
              style={[styles.tierButton, !affordable && styles.buyButtonDisabled]}
              onPress={() => onAdd(info.tier)}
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

function SuiteCard({
  suiteNumber,
  owned,
  inCart,
  treasury,
  cartTotal,
  onAdd,
  onZoom,
}: {
  suiteNumber: SuiteNumber;
  owned: OrbitalSuite | null;
  inCart: boolean;
  treasury: number;
  cartTotal: number;
  onAdd: (suiteNumber: SuiteNumber) => void;
  onZoom: (image: number) => void;
}) {
  // Affordability accounts for what's already queued in the cart, not just
  // raw treasury — otherwise a player could add more than they can afford
  // across several lines before Confirm catches it.
  const affordable = treasury - cartTotal >= SUITE_PURCHASE_COST;
  const status = !owned ? 'Not owned' : owned.occupied ? 'Occupied' : 'Vacant';

  return (
    <View style={[styles.card, styles.suiteCard]}>
      <Text style={styles.cardLabel}>Orbital Suite {suiteNumber}</Text>
      <Pressable onPress={() => onZoom(SUITE_IMAGES[suiteNumber])}>
        <Image source={SUITE_IMAGES[suiteNumber]} style={styles.thumbLarge} resizeMode="contain" />
      </Pressable>
      <Text style={styles.cardDescription}>{SUITE_DESCRIPTIONS[suiteNumber]}</Text>
      <Text style={styles.cardPrice}>
        ${SUITE_WEEKLY_RENTAL_RATE[suiteNumber].toLocaleString()}/week — ${SUITE_WEEKLY_MAINTENANCE.toLocaleString()}/week upkeep
      </Text>
      <View style={styles.buyRow}>
        <Text style={styles.suiteStatus}>{status}</Text>
        {!owned && (
          <Pressable
            style={[styles.addButton, (inCart || !affordable) && styles.buyButtonDisabled]}
            disabled={inCart || !affordable}
            onPress={() => onAdd(suiteNumber)}
          >
            <Text style={styles.addButtonText}>
              {inCart ? 'In order' : `Add to order ($${SUITE_PURCHASE_COST.toLocaleString()})`}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: spacing[6],
    gap: spacing[6],
  },
  rail: {
    flexBasis: 200,
    flexGrow: 0,
    gap: 4,
  },
  railTitle: {
    fontFamily: font.heading600,
    color: colors.textPrimary,
    fontSize: 17,
    marginBottom: 8,
  },
  railButton: {
    borderRadius: radius.pill,
    paddingVertical: 10,
    paddingHorizontal: spacing[4],
  },
  railButtonActive: {
    backgroundColor: colors.accent2[200],
  },
  railButtonText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontFamily: font.body,
  },
  railButtonTextActive: {
    color: colors.accent2[800],
    fontFamily: font.bodySemiBold,
  },
  itemColumn: {
    flexBasis: 320,
    flexGrow: 1,
  },
  categoryTitle: {
    fontFamily: font.heading600,
    color: colors.textPrimary,
    fontSize: 19,
  },
  categoryNote: {
    color: colors.textSecondary,
    fontSize: 13,
    fontFamily: font.body,
    marginTop: 2,
    marginBottom: spacing[3],
  },
  itemGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[3],
  },
  card: {
    flexBasis: 260,
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing[4],
  },
  suiteCard: {
    borderWidth: 1,
    borderColor: colors.accent[500],
  },
  cardLabel: {
    color: colors.textPrimary,
    fontSize: 16,
    fontFamily: font.bodySemiBold,
    marginBottom: 8,
  },
  cardDescription: {
    color: colors.textSecondary,
    fontSize: 13,
    fontFamily: font.body,
    lineHeight: 18,
    marginBottom: 8,
  },
  cardPrice: {
    fontFamily: font.heading600,
    color: colors.accent[400],
    fontSize: 17,
  },
  onHandText: {
    marginLeft: 'auto',
    color: colors.textSecondary,
    fontSize: 12,
    fontFamily: font.body,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    marginBottom: spacing[3],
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
    borderColor: colors.accent[500],
  },
  thumbLarge: {
    width: '100%',
    height: 160,
    borderRadius: 6,
    marginBottom: 8,
    backgroundColor: '#000',
  },
  buyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepperButton: {
    borderColor: colors.divider,
    borderWidth: 1,
    borderRadius: 6,
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperButtonText: {
    color: colors.textPrimary,
    fontSize: 16,
  },
  stepperValue: {
    color: colors.textPrimary,
    fontSize: 14,
    fontFamily: font.bodySemiBold,
    minWidth: 20,
    textAlign: 'center',
  },
  addButton: {
    backgroundColor: colors.accent[500],
    borderRadius: radius.md,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  addButtonText: {
    color: colors.bg,
    fontSize: 14,
    fontFamily: font.bodySemiBold,
  },
  buyButton: {
    backgroundColor: colors.accent[500],
    borderRadius: radius.md,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  buyButtonDisabled: {
    backgroundColor: colors.neutral[700],
  },
  buyButtonText: {
    color: colors.bg,
    fontSize: 13,
    fontFamily: font.bodySemiBold,
    textAlign: 'center',
  },
  tierRow: {
    flexDirection: 'row',
    gap: 10,
  },
  tierButton: {
    flex: 1,
    backgroundColor: colors.accent[500],
    borderRadius: radius.md,
    paddingVertical: 10,
    alignItems: 'center',
  },
  tierPrice: {
    color: colors.bg,
    fontSize: 11,
    marginTop: 2,
    fontFamily: font.body,
  },
  suiteStatus: {
    color: colors.accent[400],
    fontSize: 13,
    fontFamily: font.bodySemiBold,
  },
  orderPanel: {
    flexBasis: 300,
    flexGrow: 0,
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.lg,
    padding: spacing[6],
  },
  cartList: {
    marginTop: spacing[3],
  },
  cartEmpty: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.neutral[700],
    borderRadius: radius.md,
    padding: spacing[6],
    alignItems: 'center',
  },
  cartEmptyText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontFamily: font.body,
  },
  cartLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    paddingVertical: spacing[2],
    borderBottomColor: colors.divider,
    borderBottomWidth: 1,
  },
  cartLineInfo: {
    flex: 1,
    minWidth: 0,
  },
  cartLineName: {
    color: colors.textPrimary,
    fontSize: 14,
    fontFamily: font.bodySemiBold,
  },
  cartLineDetail: {
    color: colors.textSecondary,
    fontSize: 12,
    fontFamily: font.body,
  },
  cartLineQty: {
    color: colors.textPrimary,
    fontSize: 14,
    fontFamily: font.bodySemiBold,
    minWidth: 18,
    textAlign: 'center',
  },
  orderTotalRow: {
    marginTop: spacing[4],
  },
  orderTotalValue: {
    fontFamily: font.heading700,
    color: colors.accent[400],
    fontSize: 26,
    marginTop: 2,
  },
  cashAfterRow: {
    marginTop: spacing[3],
  },
  cashAfterValue: {
    color: colors.textPrimary,
    fontSize: 15,
    fontFamily: font.bodySemiBold,
    marginTop: 2,
  },
  cashAfterNegative: {
    color: colors.accent2[500],
  },
  confirmButton: {
    backgroundColor: colors.accent[500],
    borderRadius: radius.md,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: spacing[4],
  },
  confirmButtonDisabled: {
    backgroundColor: colors.neutral[700],
  },
  confirmButtonText: {
    color: colors.bg,
    fontSize: 14,
    fontFamily: font.bodySemiBold,
  },
  buyMessage: {
    color: colors.accent[400],
    fontSize: 12,
    fontFamily: font.body,
    marginTop: spacing[2],
    minHeight: 16,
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
  zoomImage: {
    width: '65%',
    height: '65%',
  },
  zoomBackButton: {
    position: 'absolute',
    top: 20,
    left: 20,
    zIndex: 10,
    paddingVertical: 8,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(20,26,38,0.85)',
    borderRadius: 8,
  },
  zoomBackButtonText: {
    color: colors.textPrimary,
    fontSize: 15,
    fontFamily: font.bodySemiBold,
  },
});
