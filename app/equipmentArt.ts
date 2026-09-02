// Image assets for the Phase 6a purchase-screen catalog, keyed by slug —
// kept separate from engine/equipmentCatalog.ts (pure pricing/display-mode
// data) the same way app/ringArt.ts is kept separate from
// engine/ringConstruction.ts. Landscape images only; a couple of filenames
// still deviate from space-station-image-naming-convention.md as delivered
// (referenced here as they actually exist rather than renamed):
// battery-pack has a duplicated "_landscape_1_landscape" pattern,
// small-craft-bay uses underscores instead of hyphens, and the
// medical-supplies-set files are still named `medical-equipment_N` on disk
// even though space-station-phase6a-fix-medical-itserver.md renamed the
// slug — referenced as delivered rather than renamed, same policy as the
// others above.
export const EQUIPMENT_IMAGES: Record<string, number[]> = {
  'medical-supplies-set': [
    require('../assets/equipment/medical/medical-equipment_1_landscape.webp'),
    require('../assets/equipment/medical/medical-equipment_2_landscape.webp'),
    require('../assets/equipment/medical/medical-equipment_3_landscape.webp'),
    require('../assets/equipment/medical/medical-equipment_4_landscape.webp'),
  ],
  'food-water': [
    require('../assets/equipment/food-water/food-water_1_landscape.webp'),
    require('../assets/equipment/food-water/food-water_2_landscape.webp'),
    require('../assets/equipment/food-water/food-water_3_landscape.webp'),
  ],
  'fuel-canister': [require('../assets/equipment/power-fuel/fuel-canister_landscape.webp')],
  'alien-energy-pod': [require('../assets/equipment/power-fuel/alien-energy-pod_landscape.webp')],
  'battery-pack': [
    require('../assets/equipment/power-fuel/battery-pack_landscape_1_landscape.webp'),
    require('../assets/equipment/power-fuel/battery-pack_landscape_2_landscape.webp'),
  ],
  'propellant-tank-lead208': [require('../assets/equipment/power-fuel/propellant-tank-lead208_landscape.webp')],
  'propellant-tank-water': [require('../assets/equipment/power-fuel/propellant-tank-water_landscape.webp')],
  'repair-parts-package': [require('../assets/equipment/construction-repair/repair-parts-package_landscape.webp')],
  'construction-materials-package': [
    require('../assets/equipment/construction-repair/construction-materials-package_1_landscape.webp'),
    require('../assets/equipment/construction-repair/construction-materials-package_2_landscape.webp'),
  ],
  'regolith-shielding-shipment': [
    require('../assets/equipment/construction-repair/regolith-shielding-shipment_landscape.webp'),
  ],
  'security-equipment': [
    require('../assets/equipment/security/security-equipment_1_landscape.webp'),
    require('../assets/equipment/security/security-equipment_2_landscape.webp'),
    require('../assets/equipment/security/security-equipment_3_landscape.webp'),
    require('../assets/equipment/security/security-equipment_4_landscape.webp'),
    require('../assets/equipment/security/security-equipment_5_landscape.webp'),
    require('../assets/equipment/security/security-equipment_6_landscape.webp'),
    require('../assets/equipment/security/security-equipment_7_landscape.webp'),
    require('../assets/equipment/security/security-equipment_8_landscape.webp'),
    require('../assets/equipment/security/security-equipment_9_landscape.webp'),
  ],
  'farming-equipment': [
    require('../assets/equipment/farming/farming-equipment_1_landscape.webp'),
    require('../assets/equipment/farming/farming-equipment_2_landscape.webp'),
    require('../assets/equipment/farming/farming-equipment_3_landscape.webp'),
    require('../assets/equipment/farming/farming-equipment_4_landscape.webp'),
  ],
  'it-server-set': [
    require('../assets/equipment/it-services/it-server-set_1_landscape.webp'),
    require('../assets/equipment/it-services/it-server-set_2_landscape.webp'),
    require('../assets/equipment/it-services/it-server-set_3_landscape.webp'),
    require('../assets/equipment/it-services/it-server-set_4_landscape.webp'),
  ],
  'small-craft-bay': [require('../assets/equipment/small-craft-bay/small_craft_bay_landscape.webp')],
};

export const AI_LOGISTICS_IMAGE = require('../assets/equipment/it-services/ai-logistics-contract_landscape.webp');

// space-station-note-missing-art.md — these three energy-tab items were
// text-only until this art was delivered.
export const PV_ARRAY_EXPANSION_IMAGE = require('../assets/equipment/power-fuel/pv-array-expansion_landscape.webp');
export const LAGRANGE_SOLAR_UTILITY_IMAGE = require('../assets/equipment/power-fuel/lagrange-solar-battery_landscape.webp');
export const GENERATOR_FUEL_IMAGE = require('../assets/equipment/power-fuel/generator-fuel_landscape.webp');

// The docking-bay capacity expansion (engine/dockingBay.ts) moved onto its
// own Purchasing-tab card in place of the old Small Craft Bay Equipment
// slot — reusing the same art since it's the same physical space, not the
// still-existing, now UI-unreachable 'small-craft-bay' equipment item.
export const DOCKING_BAY_EXPANSION_IMAGE = require('../assets/equipment/small-craft-bay/small_craft_bay_landscape.webp');
