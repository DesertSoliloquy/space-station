// The Phase 6a purchase-screen catalog data — pure, no image assets (those
// live in app/equipmentArt.ts, same separation as ring construction's
// engine/ringConstruction.ts vs app/ringArt.ts). Prices come from
// space-station-economics.md where they existed, and from
// space-station-phase6a-equipment-prices.md for everything else — the
// project owner's own reference doc, explicitly flagged there as
// "tentative... must be addressed after testing." Display mode (browsable
// "set" vs single randomly-picked variant) follows
// space-station-image-naming-convention.md section 13's rule: only
// farming-equipment, medical-supplies-set, the security-* sub-slugs,
// food-water, and it-server-set are sets — everything else shows one
// variant. security-equipment was delivered as a flat 9-variant slug
// (the doc's own approved fallback for the 3-sub-slug split) and is
// treated as one browsable set here.
//
// space-station-phase6a-fix-medical-itserver.md: `medical-equipment` and
// `medical-supplies-set` were originally two separate manifest entries for
// the same purchasable thing; they're now consolidated into one
// (`medical-supplies-set`, "set" display mode). `it-server-hardware` was
// likewise a redundant duplicate of `it-server-set` and is retired
// entirely — neither retired slug appears anywhere in this catalog.
import type { InventoryItemCategory } from '../types';

export type PurchaseCategory =
  | 'food-water'
  | 'medical'
  | 'power-fuel'
  | 'construction-repair'
  | 'security'
  | 'farming'
  | 'it-services'
  | 'small-craft-bay';

export type PurchaseDisplayMode = 'set' | 'random';

export interface EquipmentCatalogEntry {
  slug: string;
  label: string;
  category: PurchaseCategory;
  unitPrice: number;
  displayMode: PurchaseDisplayMode;
  inventoryCategory: InventoryItemCategory;
  variantCount: number;
}

export const EQUIPMENT_CATALOG: EquipmentCatalogEntry[] = [
  {
    slug: 'medical-supplies-set',
    label: 'Medical Supplies Set',
    category: 'medical',
    unitPrice: 280_000,
    displayMode: 'set',
    inventoryCategory: 'consumable-durable',
    // Confirmed against /assets/equipment/medical/ directly — target is 4,
    // currently 4 delivered.
    variantCount: 4,
  },
  {
    slug: 'food-water',
    label: 'Food & Water Supply',
    category: 'food-water',
    unitPrice: 6_800,
    displayMode: 'set',
    inventoryCategory: 'consumable-durable',
    variantCount: 3,
  },
  {
    slug: 'fuel-canister',
    label: 'Fuel Canister',
    category: 'power-fuel',
    unitPrice: 1_200_000,
    displayMode: 'random',
    inventoryCategory: 'equipment',
    variantCount: 1,
  },
  {
    slug: 'alien-energy-pod',
    label: 'Alien Energy Pod',
    category: 'power-fuel',
    unitPrice: 22_000_000,
    displayMode: 'random',
    inventoryCategory: 'equipment',
    variantCount: 1,
  },
  {
    slug: 'battery-pack',
    label: 'Battery Pack',
    category: 'power-fuel',
    unitPrice: 3_800_000,
    displayMode: 'random',
    inventoryCategory: 'equipment',
    variantCount: 2,
  },
  {
    slug: 'propellant-tank-lead208',
    label: 'Propellant Tank (Lead-208)',
    category: 'power-fuel',
    unitPrice: 2_800_000,
    displayMode: 'random',
    inventoryCategory: 'equipment',
    variantCount: 1,
  },
  {
    slug: 'propellant-tank-water',
    label: 'Propellant Tank (Water)',
    category: 'power-fuel',
    unitPrice: 900_000,
    displayMode: 'random',
    inventoryCategory: 'equipment',
    variantCount: 1,
  },
  {
    slug: 'repair-parts-package',
    label: 'Repair Parts Package',
    category: 'construction-repair',
    unitPrice: 3_200_000,
    displayMode: 'random',
    inventoryCategory: 'equipment',
    variantCount: 1,
  },
  {
    slug: 'construction-materials-package',
    label: 'Construction Materials Package',
    category: 'construction-repair',
    unitPrice: 7_000_000,
    displayMode: 'random',
    inventoryCategory: 'equipment',
    variantCount: 2,
  },
  {
    slug: 'regolith-shielding-shipment',
    label: 'Regolith Shielding Shipment',
    category: 'construction-repair',
    unitPrice: 2_400_000,
    displayMode: 'random',
    inventoryCategory: 'equipment',
    variantCount: 1,
  },
  {
    slug: 'security-equipment',
    label: 'Security Equipment',
    category: 'security',
    // Tentative flat price: the pricing doc gave three different
    // sub-slug prices ($900K/$1.1M/$2.8M) for a split that was never
    // actually delivered as separate art; this is the middle value,
    // applied uniformly across all 9 delivered variants.
    unitPrice: 1_100_000,
    displayMode: 'set',
    inventoryCategory: 'equipment',
    variantCount: 9,
  },
  {
    slug: 'farming-equipment',
    label: 'Farming Equipment',
    category: 'farming',
    unitPrice: 2_000_000,
    displayMode: 'set',
    inventoryCategory: 'equipment',
    variantCount: 4,
  },
  {
    slug: 'it-server-set',
    label: 'IT Server Set',
    category: 'it-services',
    unitPrice: 3_800_000,
    displayMode: 'set',
    inventoryCategory: 'equipment',
    variantCount: 4,
  },
  {
    slug: 'small-craft-bay',
    label: 'Small Craft Bay Equipment',
    category: 'small-craft-bay',
    unitPrice: 38_000_000,
    displayMode: 'random',
    inventoryCategory: 'equipment',
    variantCount: 1,
  },
];

// AI logistics is a tiered subscription, not a per-unit purchase — handled
// as its own special case (engine/purchasing.ts) rather than through the
// generic catalog above.
export interface AiLogisticsTier {
  weeks: 1 | 4 | 12;
  price: number;
}
export const AI_LOGISTICS_TIERS: AiLogisticsTier[] = [
  { weeks: 1, price: 4_200_000 },
  { weeks: 4, price: 15_000_000 },
  { weeks: 12, price: 42_000_000 },
];
