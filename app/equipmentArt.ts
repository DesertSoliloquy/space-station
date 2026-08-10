// Image assets for the Phase 6a purchase-screen catalog, keyed by slug —
// kept separate from engine/equipmentCatalog.ts (pure pricing/display-mode
// data) the same way app/ringArt.ts is kept separate from
// engine/ringConstruction.ts. Landscape images only; several filenames
// deviate from space-station-image-naming-convention.md as delivered
// (referenced here as they actually exist rather than renamed):
// battery-pack has a duplicated "_landscape_1_landscape" pattern,
// small-craft-bay uses underscores instead of hyphens, security-equipment
// variants 8/9 carry a "-removed-bg" suffix, propellant-tank-water has no
// properly-named file at all (an unrenamed Midjourney export), and the
// medical-supplies-set files are still named `medical-equipment_N` on disk
// even though space-station-phase6a-fix-medical-itserver.md renamed the
// slug — referenced as delivered rather than renamed, same policy as the
// others above.
export const EQUIPMENT_IMAGES: Record<string, number[]> = {
  'medical-supplies-set': [
    require('../assets/equipment/medical/medical-equipment_1_landscape.png'),
    require('../assets/equipment/medical/medical-equipment_2_landscape.png'),
    require('../assets/equipment/medical/medical-equipment_3_landscape.png'),
    require('../assets/equipment/medical/medical-equipment_4_landscape.png'),
  ],
  'food-water': [
    require('../assets/equipment/food-water/food-water_1_landscape.png'),
    require('../assets/equipment/food-water/food-water_2_landscape.png'),
    require('../assets/equipment/food-water/food-water_3_landscape.png'),
  ],
  'fuel-canister': [require('../assets/equipment/power-fuel/fuel-canister_landscape.png')],
  'alien-energy-pod': [require('../assets/equipment/power-fuel/alien-energy-pod_landscape.png')],
  'battery-pack': [
    require('../assets/equipment/power-fuel/battery-pack_landscape_1_landscape.png'),
    require('../assets/equipment/power-fuel/battery-pack_landscape_2_landscape.png'),
  ],
  'propellant-tank-lead208': [require('../assets/equipment/power-fuel/propellant-tank-lead208_landscape.png')],
  'propellant-tank-water': [
    require('../assets/equipment/power-fuel/desertphile_A_single_futuristic_sci-fi_water_propellant_tank_a__b8fe30b3-0088-4303-ba3c-01167eaf9a92-removed-bg.png'),
  ],
  'repair-parts-package': [require('../assets/equipment/construction-repair/repair-parts-package_landscape.png')],
  'construction-materials-package': [
    require('../assets/equipment/construction-repair/construction-materials-package_1_landscape.png'),
    require('../assets/equipment/construction-repair/construction-materials-package_2_landscape.png'),
  ],
  'regolith-shielding-shipment': [
    require('../assets/equipment/construction-repair/regolith-shielding-shipment_landscape.png'),
  ],
  'security-equipment': [
    require('../assets/equipment/security/security-equipment_1_landscape.png'),
    require('../assets/equipment/security/security-equipment_2_landscape.png'),
    require('../assets/equipment/security/security-equipment_3_landscape.png'),
    require('../assets/equipment/security/security-equipment_4_landscape.png'),
    require('../assets/equipment/security/security-equipment_5_landscape.png'),
    require('../assets/equipment/security/security-equipment_6_landscape.png'),
    require('../assets/equipment/security/security-equipment_7_landscape.png'),
    require('../assets/equipment/security/security-equipment_8_landscape-removed-bg.png'),
    require('../assets/equipment/security/security-equipment_9_landscape-removed-bg.png'),
  ],
  'farming-equipment': [
    require('../assets/equipment/farming/farming-equipment_1_landscape.png'),
    require('../assets/equipment/farming/farming-equipment_2_landscape.png'),
    require('../assets/equipment/farming/farming-equipment_3_landscape.png'),
    require('../assets/equipment/farming/farming-equipment_4_landscape.png'),
  ],
  'it-server-set': [
    require('../assets/equipment/it-services/it-server-set_1_landscape.png'),
    require('../assets/equipment/it-services/it-server-set_2_landscape.png'),
    require('../assets/equipment/it-services/it-server-set_3_landscape.png'),
    require('../assets/equipment/it-services/it-server-set_4_landscape.png'),
  ],
  'small-craft-bay': [require('../assets/equipment/small-craft-bay/small_craft_bay_landscape.png')],
};

export const AI_LOGISTICS_IMAGE = require('../assets/equipment/it-services/ai-logistics-contract_landscape.png');
