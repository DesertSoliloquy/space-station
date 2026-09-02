# Note: Missing Art (Resolved)

Resolved 2026-08-31. All five files were supplied and wired in:

- `assets/equipment/power-fuel/pv-array-expansion_landscape.webp`
- `assets/equipment/power-fuel/lagrange-solar-battery_landscape.webp`
- `assets/equipment/power-fuel/generator-fuel_landscape.webp`
- `assets/transports/luna/luna-mining-craft_landscape.webp`
- `assets/transports/belt/belt-mining-craft_landscape.webp`

The three power-fuel images are exported from `app/equipmentArt.ts`
(`PV_ARRAY_EXPANSION_IMAGE`, `LAGRANGE_SOLAR_UTILITY_IMAGE`,
`GENERATOR_FUEL_IMAGE`) and render on their purchase cards in
`PurchasingTab.tsx`. The two mining-craft images are exported from
`app/transportArt.ts` (`LUNA_MINING_CRAFT_IMAGE`,
`BELT_MINING_CRAFT_IMAGE`) and render on the buy-craft controls in
`MiningOperationsScreen.tsx`. `typecheck` passes.

The old unused generic `assets/transports/mining/mining_portrait.webp`
is still sitting on disk and is no longer referenced anywhere — safe
to delete whenever you're doing asset cleanup, not urgent.
