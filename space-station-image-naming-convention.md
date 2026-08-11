# Project: Space Station — Image Asset Naming Convention

Follow this exactly when exporting art from Midjourney (or anywhere else)
so files drop straight into the project with no renaming or guesswork
later. Every filename below is final — copy it exactly, including
hyphens vs. underscores.

**Update note:** this revision brings the document fully current — every
"pending" single item is now finalized, and the four purchase-tab set
images (`medical-supplies-set`, `food-water`, `ai-logistics-contract`,
`it-server-set`) are added. Nothing remains outstanding as of this
revision. See Section 11 for lessons learned along the way.

**Format note (all filenames below already reflect this):** every
image file uses `.webp`, not `.png`, project-wide — switched to cut
total asset size (the original PNG set ran several hundred MB) while
keeping transparency on the background-removed equipment and ring
images, which plain JPG can't do. Midjourney exports as PNG; convert
each file to WebP before adding it to the project (a free browser
tool like Squoosh works well for this — no install needed, drag a
file in, export as WebP). If you're reading an older note anywhere in
this project that shows a `.png` filename, treat it as `.webp` — this
document has already been updated throughout, but other places
(chat history, earlier file versions) may not have been.

---

## 1. The rules

- **All lowercase.** No capital letters, ever.
- **Hyphens (`-`) join words within one name** — e.g. `local-transport`.
- **Underscores (`_`) separate fields** — e.g. `{slug}_{orientation}`.
- **No spaces, no random IDs, no version numbers baked into the name**
  (if you regenerate an image, overwrite the file — don't append `_v2`;
  the game only ever looks for one exact filename per asset).
- **Always `.webp`**.
- **No drop shadows, glows, or vignettes baked into the art.** The app
  adds its own card borders and shadows.

---

## 2. Background treatment by category

Three different background treatments are in use, based on what works
reliably for each asset type:

### A — Rings without a central hub/spoke structure
Simple donut-shaped rings with no enclosed interior structure. Your local
background-removal software handles these cleanly since there is no
enclosed dark region to confuse the tool.

**Treatment:** transparent background (RGBA PNG), removed locally.

### B — Rings with a central hub/spoke structure
Rings with spokes, a central hub, or other enclosed interior elements
(habitation-medical, engineering-manufacturing, etc.). No background
removal tool — local or otherwise — has produced a clean result for
these, because the enclosed dark interior is indistinguishable from
background to any automated method.

**Treatment:** black background kept as-is. The app renders these inside
a `<View>` with `backgroundColor: '#000'`, so the black blends seamlessly.
The ring's interior reads as deep space — thematically appropriate.

### C — Ships and supply equipment
No enclosed interior; edges are clearly demarcated. Your local software
removes backgrounds cleanly on these.

**Treatment:** transparent background (RGBA PNG), removed locally.

---

## 3. Orientation scheme by category

- **Rings** — generate one landscape composition in Midjourney, then
  rotate 90° for the portrait version. Rotation works cleanly for rings
  since they have no directional pose or painted hull text.
- **Ships and supplies** — generate a landscape composition, then
  generate a **square version** separately via Midjourney's aspect-ratio
  edit (not cropped or rotated). On portrait screens the square fills
  device width, with the buy sheet below it scrolling through remaining
  vertical space.

---

## 4. Folder structure

```
/assets
  /rings
    {ring-slug}_{variant}_{orientation}.webp
  /aliens
    {NN}_aliens_{orientation}.webp
  /fidgewick
    {NN}_fidgewick_{orientation}.webp
  /transports
    /local
      local-transport_{orientation}.webp
    /mining
      mining_{orientation}.webp
  /equipment
    /medical
      medical-supplies-set_{variant}_{orientation}.webp
    /food-water
      food-supplies-package_{orientation}.webp
      water-ice-supply-package_{orientation}.webp
      food-water_{variant}_{orientation}.webp
    /power-fuel
      fuel-canister_{orientation}.webp
      battery-pack_{variant}_{orientation}.webp
      alien-energy-pod_{orientation}.webp
      propellant-tank-lead208_{orientation}.webp
      propellant-tank-water_{orientation}.webp
    /construction-repair
      construction-materials-package_{variant}_{orientation}.webp
      regolith-shielding-shipment_{orientation}.webp
      repair-parts-package_{orientation}.webp
    /security
      security-access-panel_{variant}_{orientation}.webp
      security-turret_{orientation}.webp
      security-scanner_{variant}_{orientation}.webp
    /farming
      farming-equipment_{variant}_{orientation}.webp
    /it-services
      it-server-set_{variant}_{orientation}.webp
      ai-logistics-contract_{orientation}.webp
    /small-craft-bay
      small-craft-bay_{orientation}.webp
  /suites
    orbital-suite_{variant}_{orientation}.webp
  /screens
    start-screen_{orientation}.webp
```

The `/equipment` subfolders group items by package type purely for the
person's own filesystem sanity while copying files in — Claude Code
reads by filename/manifest key regardless of which subfolder something
sits in, so this grouping is a convenience, not a hard requirement. Feel
free to reshuffle any of it; nothing breaks if a file ends up one folder
over from where this doc suggests.

`/transports` currently only has confirmed art for `local-transport` and
`mining`; the other ship types from the data model's `Ship.type` enum
(Earth transport, Luna transport, rescue, outer-planet transport, supply
shuttle, construction/repair) don't have finalized images yet — add
their own subfolders here as that art gets made.

Orbital suites are a separate asset category from rings and equipment.
They are not attached to the spindle (not one of the 8 ring slots) and
have their own purchase screen tab. Four variants, each with landscape
and portrait orientations (portrait = landscape rotated 90° left,
same as rings). Manifest entry: `"orbital-suite": 4`.

`start-screen` is a single full-bleed image, not composited or removed
at runtime — delivered as `start-screen_landscape.webp` (1920×1080) and
`start-screen_portrait.webp` (1080×1920, a direct 90° rotation of the
same source image). See `space-station-screens.md` for the final
prompt and how it was produced.

---

## 5. Ring images (8 ring types × 2 files = 16 files)

Resolution: **2688×1792px** landscape (Midjourney default); portrait is
the same image rotated 90°, so **1792×2688px**.

| Filename | Ring type | Background treatment |
|---|---|---|
| `habitation-medical_landscape.webp` / `_portrait.webp` | Habitation & medical | B — black kept |
| `agriculture-type1_{variant}_landscape.webp` / `_portrait.webp` | Agriculture — Type 1 solid hull (variants 1–3) | A or B |
| `agriculture-type2_{variant}_landscape.webp` / `_portrait.webp` | Agriculture — Type 2 glass landscape (variants 1–5) | A |
| `agriculture-type3_{variant}_landscape.webp` / `_portrait.webp` | Agriculture — Type 3 glass hub-spoke (variants 1–2) | A |
| `engineering-manufacturing_landscape.webp` / `_portrait.webp` | Engineering, manufacturing, maintenance | B — black kept |
| `science-education_landscape.webp` / `_portrait.webp` | Science, education, libraries | A — transparent |
| `entertainment_landscape.webp` / `_portrait.webp` | Entertainment | A or B — depends on generated layout |
| `environment-comms_landscape.webp` / `_portrait.webp` | Environmental control & communications | A or B — depends on generated layout |
| `docking-bay_landscape.webp` / `_portrait.webp` | Docking bay | B — black kept |
| `tourist-arcade_landscape.webp` / `_portrait.webp` | Tourist & arcade | A or B — depends on generated layout |

For rings marked "A or B — depends on generated layout": inspect the
generated image. If the ring has no enclosed interior structure, use
your local software to remove the background (treatment A). If it has
a hub, spokes, or enclosed dark interior, keep the black (treatment B).

---

## 6. Equipment images — finalized manifest

Resolution: **1536×1024px** landscape; square generated fresh at
**1536×1536px** (same width, so it fills the same horizontal space on
a portrait screen). All equipment uses treatment C — transparent
background removed locally.

This section replaces the old "suggested candidates" table with the
**actual finalized variant counts** from the completed art batch.

### Small craft (8) — 1 variant each, unchanged

| Filename (landscape) | Filename (square) | Craft type |
|---|---|---|
| `local-transport_landscape.webp` | `local-transport_square.webp` | Local crew transport |
| `earth-transport_landscape.webp` | `earth-transport_square.webp` | Earth transport |
| `luna-transport_landscape.webp` | `luna-transport_square.webp` | Luna transport |
| `rescue_landscape.webp` | `rescue_square.webp` | Rescue craft |
| `outer-planet-transport_landscape.webp` | `outer-planet-transport_square.webp` | Outer-planet transport |
| `supply-shuttle_landscape.webp` | `supply-shuttle_square.webp` | Supply shuttle |
| `construction-repair_landscape.webp` | `construction-repair_square.webp` | Construction/repair craft |
| `mining_landscape.webp` | `mining_square.webp` | Mining craft |

Ships are identifiable designs, not generic commodities, so a single
image per type remains correct.

### Supplies and equipment — finalized variant counts

| Item | Slug | Variants | Status |
|---|---|---|---|
| Repair parts package | `repair-parts-package` | 1 | **done** |
| Food supplies package | `food-supplies-package` | 1 | **done** |
| Water/ice supply package | `water-ice-supply-package` | see Section 9 (split into ice + water) | **done** |
| Alien energy pod | `alien-energy-pod` | 1 | **done** |
| Battery pack | `battery-pack` | 2 (dark modular casing + transparent copper-cell casing) | **done** |
| Fuel canister | `fuel-canister` | 1 | **done** |
| Farming equipment | `farming-equipment` | 4 | **done** |
| Regolith shielding shipment | `regolith-shielding-shipment` | 1 | **done** |
| Propellant tank (lead-208) | `propellant-tank-lead208` | 1 | **done** |
| Propellant tank (water) | `propellant-tank-water` | 1 | **done** |
| Construction materials package | `construction-materials-package` | 2 | **done** |
| Small craft bay equipment | `small-craft-bay` | 1 (renamed — see Section 9) | **done** |
| Security equipment | see Section 10 — restructured into 3 sub-slugs | 9 total | **done** |
| Medical supplies (equipment + purchase-tab, merged) | `medical-supplies-set` | up to 4 (in progress — see Section 21a) | **in progress** |
| Food & water supply (purchase-tab) | `food-water` | 3 | **done** |
| AI logistics contract (purchase-tab) | `ai-logistics-contract` | 1 | **done** |
| IT server (purchase-tab; supersedes the retired `it-server-hardware` equipment-tab item) | `it-server-set` | 4 | **done** |

Every item in this table is finalized except `medical-supplies-set`,
which is mid-consolidation — see Section 21a.

### Finalized single-item picks (variant = 1)

- **`alien-energy-pod`** — bent/twisted organic device, black and clear
  plastic casing, gold starburst light core. Kept as a favorite even
  before it had a confirmed game slot; now used both as the standard
  purchasable energy pod art and as the art for the rare "Foundling"
  prospector discovery (see the Prospector Discoveries document).
- **`fuel-canister`** — single yellow/white cylindrical pressurized tank,
  black background, glowing red porthole window, industrial pipe fitting
  on top. Chosen over multi-tank candidates, which read too much like
  the battery-pack art.
- **`repair-parts-package`** — worn white/red case with a tool-viewing
  window.
- **`food-supplies-package`** — tray of almonds, berries, kiwi, and
  apricots; deliberately avoided anything reading as a medical cross.
- **`regolith-shielding-shipment`** — red-latch case with mesh windows
  showing the shielding material inside.
- **`propellant-tank-lead208`** — dark metallic tank, red aft lens,
  dense visible pellets through the window.
- **`propellant-tank-water`** — brighter, less-rusted tank, closer style
  match to the other tanks than the ornate brass/copper alternative that
  was passed over.
- **`ai-logistics-contract`** — the one purchase-tab item that is not a
  physical object: an abstract holographic emblem, two interlocking
  glass hexagons (orange and white), light-trail/sparkle detail, kept on
  its black background (treatment B) rather than transparent, since the
  glass/light effect didn't survive local background removal.

**Retired:** `it-server-hardware` (elongated white/gray modular
transport pod on sci-fi tank treads) is no longer an active manifest
entry — superseded by `it-server-set` below. Its files can stay on
disk or be deleted; they're just not referenced anymore.

### Finalized multi-item sets

- **`farming-equipment`** (4 variants) — kept all four candidates as
  distinct hydroponic/farming module variants rather than narrowing to
  one: basil-only unit, mixed leafy-greens unit, sensor-dense mixed-crop
  unit, and a weathered/rustic unit. The buy screen shows this as a
  browsable 4-item set, not a randomly-rotating single slug.
- **`medical-supplies-set`** (target: 4 variants, currently
  consolidating — see Section 21a) — merges the old separate
  `medical-equipment` (4 variants) and `medical-supplies-set` (1
  variant) into one purchase-tab set, since they were the same
  purchasable thing under two different names. **Worth a visual
  double-check before finalizing:** this doc's earlier notes describe
  the old `medical-equipment` batch as confirmed true-red, not pink —
  but that may be a mix-up with the separate `medical-supplies-set`
  selection process, which explicitly did reject pink candidates (01,
  03, 04) in favor of one true-red pick (02). Worth eyeballing
  whichever existing files you're keeping before locking them in as
  variants 1-2, rather than trusting either old note blindly.
- **`battery-pack`** (2 variants) — dark modular casing, and a
  transparent casing showing copper cell blocks. Made via ChatGPT rather
  than Midjourney; square versions produced in Paintshop Pro rather than
  Midjourney's aspect-edit tool.
- **`construction-materials-package`** (2 variants) — both have glowing
  lit interiors visible through a window, which is now the intended
  signature trait for this category going forward. A third candidate
  with a different label style and no interior lighting was dropped.
- **`food-water`** (3 variants, purchase-tab) — a blue plastic water
  container paired with a strapped food crate, on a steel platform.
  Reached only after two earlier full-batch rejections (generic ration
  crates with a recurring red-cross bias; then over-worn/yellow-tinted
  housings). All three kept, including one with a small wood-pallet
  detail nested under the crate — judged charming/retro rather than a
  flaw worth re-rolling for. Background-removal treatment for this set
  was not explicitly confirmed and should be verified (treatment C is
  the default assumption, matching every other equipment item, but
  double-check before relying on it).
- **`it-server-set`** (4 variants, purchase-tab) — translucent server
  units with visible internal circuitry, blue-tending-purple/magenta
  interior lighting (an intentional exception to the project's usual
  avoid-pink rule — explicitly liked for this item), isolated on black
  and background-removed to transparent, confirmed clean on both
  landscape and square. This is now the only IT-server manifest entry —
  `it-server-hardware` is retired. A fifth candidate with a rounded/
  capsule silhouette was dropped for reading too close to the finalized
  `battery-pack` shape.

---

## 7. Where each is used

- **Ring images** — the outside-view spindle display and the per-ring
  radial construction-progress reveal (Phase 1 doc, section 2.2a).
  Black-background rings render inside a black-filled `<View>`;
  transparent rings render directly over the app background.
- **Equipment landscape images** — the top art zone of the solid-panel
  buying-screen cards on landscape-oriented screens.
- **Equipment square images** — on portrait-oriented screens, the square
  image fills the card's art zone at full device width; the buy-sheet
  panel (cost, quantity, confirm button) fills and scrolls through
  whatever vertical space remains below.

---

## 8. If you add a new item later

Pick a lowercase, hyphenated slug not already in use. Equipment:
`{slug}_landscape.webp` / `{slug}_square.webp`. Rings:
`{slug}_landscape.webp` / `{slug}_portrait.webp`. As long as the slug
is unique and the pattern matches, no code changes are needed beyond
registering the new item in its data table.

---

## 9. Renames since the last version of this document

- **`docking-hydraulics-equipment`** → **`small-craft-bay`**. The
  "docking bay" naming was ambiguous against the ring type of the same
  name; renamed throughout the build and screens. Settled on the best
  available render (a cluttered, equipment-dense opening) rather than
  continuing to chase a literal docking collar image, to avoid sinking
  further time into this one asset.
- **`water-ice-supply-package`** — split into two separate systems, not
  just a rename:
  - **Ice** becomes a minable raw commodity (asteroid belt/Luna)
    alongside iron and copper, subject to the same market/mining
    mechanics. Per the existing rule (Section 6, "no dedicated Midjourney
    art for raw ore commodities"), ice gets **no illustrated art** — it
    appears as a market/cargo line item only.
  - **Water** becomes a purchasable finished good (bought from Earth, or
    produced on-station from processed ice via electrolysis, feeding the
    existing O2/H2 system). Water art should lean toward the industrial
    pressure-tank design rather than a jerrycan, for style consistency
    with the fuel canister and other tank-shaped equipment.

---

## 10. Security equipment — restructured into three sub-slugs

**Flagging this as a judgment call for your review**, since it's a
bigger structural change than a simple variant-count update.

The original single `security-equipment` slug (1 variant) doesn't fit
what actually got produced. Two early prompt attempts at a generic
sealed "security case" failed to read as security-specific at all —
they were visually indistinguishable from the fuel canister and
construction materials categories. Switching to an actual device-shape
approach worked far better, but it produced three genuinely different
silhouettes rather than one item with color variants. Proposed
structure:

| Slug | Variants | What it is |
|---|---|---|
| `security-access-panel` | 4 | Wall-mounted door/access control units — varied keypad and biometric-scan styles (palm scan, fingerprint scan) |
| `security-turret` | 1 | Rotating surveillance sensor pod — blue/amber/white LED triad, neutral-gray lens glass (see Section 11 on the pink-cast fix) |
| `security-scanner` | 4 | Handheld security devices — stun-gun-style scanner, boxy dual-screen unit, wand-style scanner, chrome/gold flashlight-style scanner |

**9 total images** across the category, all following the standard
`{slug}_{variant}_{orientation}.webp` pattern like any other multi-variant
item. If you'd rather keep this simpler — e.g., collapse it back to a
single `security-equipment` slug with 9 variants shown as one browsable
set, the way `farming-equipment` works — that's a valid alternative;
flag which you prefer and the manifest/data table can be adjusted
either way before this goes into the build.

---

## 11. Production lessons learned this batch

Worth keeping on record since they'll apply to every future art batch,
not just this one.

- **Combine `--no` exclusions into one flag.** Midjourney treats
  multiple separate `--no X` flags as *summed* into a single negative
  weight rather than applied as independent exclusions — which can
  produce a broken/over-weighted result. Use one combined flag instead:
  `--no shadow watermarks logos`. This is now the standard closing flag
  for every equipment prompt, alongside `--ar 3:2 --stylize 678 --v 7`.
- **Watermarks on square regenerations.** Midjourney was intermittently
  adding unwanted watermarks specifically when regenerating the square
  version of an already-approved landscape image. Fixed by making sure
  `watermarks` is present in the combined `--no` flag on every square
  regeneration, not just the initial landscape generation. Confirmed
  working as of the IT server hardware batch.
- **Recurring pink/magenta color-cast bias.** Midjourney pushes reds
  toward pink even when explicitly told "true red, not pink" — this
  showed up on the medical crosses previously, and again on the security
  turret's camera LED. Explicit correction language ("true red, not
  pink") had mixed results. The more reliable fix, used on the turret,
  is to **avoid the red/pink range of the palette entirely** — specify
  a different color family (dull blue, amber, white LEDs; neutral-gray
  lens glass) rather than trying to force red to render correctly.
  Worth trying this avoidance approach first on any future item where
  red is not essential to the design.
- **Prompting for a category, not just a theme.** The "security" case
  failures (Section 10) are a general lesson: a themed color/label
  treatment on an otherwise generic sealed-case shape isn't enough to
  make an item read as its intended category once several categories
  share the same case silhouette (fuel, construction materials,
  batteries, and the failed security attempts all converged on the same
  look). When a category is starting to blend into its neighbors, change
  the object's actual shape/function, not just its surface dressing.
- **Numbered candidate filenames.** When reviewing multiple candidates
  before choosing a final image, plain sequential numbers (`01.webp`,
  `02.webp`, `03.webp`...) are the easiest to manage and discuss against —
  this is a review-stage convention only, distinct from the final
  delivered filenames in this document.

---

## 12. Production workflow (updated)

1. Generate art in Midjourney on a **black background**, using the
   combined `--no shadow watermarks logos` flag.
2. **Rings:** generate the landscape composition, rotate 90° for portrait.
   Inspect the layout — if no enclosed interior, remove background locally
   (treatment A); if hub/spokes present, keep black (treatment B).
3. **Equipment:** generate landscape, then generate square via Midjourney's
   aspect-ratio edit (re-adding the combined `--no` flag on the square
   regeneration too). Remove backgrounds locally (treatment C).
4. Review candidates using sequential numbered filenames, choose the
   final image(s) per Section 6/10.
5. Export with the exact final filenames from this document.
6. Drop into `/assets/rings/` or `/assets/equipment/` accordingly, and
   update `/assets/manifest.json` (Section 13) with the new variant count.

---

## 13. The asset manifest

A single JSON file (`/assets/manifest.json`) tells the engine how many
variants each slug has, so it knows exactly which files to expect and
how many to pick from. Updated to reflect the finalized batch:

```json
{
  "food-supplies-package": 1,
  "repair-parts-package": 1,
  "battery-pack": 2,
  "alien-energy-pod": 1,
  "local-transport": 1,
  "mining": 1,
  "fuel-canister": 1,
  "farming-equipment": 4,
  "construction-materials-package": 2,
  "small-craft-bay": 1,
  "security-access-panel": 4,
  "security-turret": 1,
  "security-scanner": 4,
  "regolith-shielding-shipment": 1,
  "propellant-tank-lead208": 1,
  "propellant-tank-water": 1,
  "orbital-suite": 4,
  "medical-supplies-set": 2,
  "food-water": 3,
  "ai-logistics-contract": 1,
  "it-server-set": 4
}
```

`medical-supplies-set` is set to 2 for now — update it to match however
many of the up-to-4 target variants are actually in the folder as more
art lands (see Section 21a). `medical-equipment` and `it-server-hardware`
are removed from this manifest entirely; they're retired, not just set
to 0.

When you add a new variant image, increment the number in the manifest
and drop the file — no code rebuild needed. The engine reads the
manifest at launch and picks `Math.floor(Math.random() * count) + 1`
for each item that session, **except** for items designed as browsable
sets rather than randomly-rotating single slugs (`farming-equipment`,
`medical-supplies-set`, the `security-*` sub-slugs, `food-water`, and
`it-server-set`) — those show all variants together on the buy screen
rather than picking one at random. Flag in the manifest or a separate
`displayMode` field (`"random"` vs `"set"`) per slug so the buy-screen
code knows which behavior to use.

---

## 14. Outstanding items

One: `medical-supplies-set` needs 2 more variants to reach its target
of 4 (see Section 21a immediately below). Every other equipment, ring,
transport, and purchase-tab category has finalized art.

## 21a. Medical supplies consolidation (in progress)

`medical-equipment` and `medical-supplies-set` used to be two separate
manifest entries for what turned out to be the same purchasable thing —
one dating from earlier in the project before the purchase-tab "set"
pattern existed, the other created later once it did. They're now
merged into one: `medical-supplies-set`, target 4 variants.

**Current status:** 2 candidate images being kept from the earlier
batches (pick whichever ones you're confident read as true red rather
than pink — see the visual-double-check note in Section 6's
`medical-supplies-set` entry above), renamed to the standard
convention:

```
medical-supplies-set_1_landscape.webp / _1_square.webp
medical-supplies-set_2_landscape.webp / _2_square.webp
```

**Still to do:** generate 2 more variants (or however many land you on
a satisfying set of 4 — matching count to whatever actually gets made
matters more than hitting exactly 4), continuing the same numbering:
`medical-supplies-set_3_...`, `_4_...`. Put all four in
`/assets/equipment/medical/`, replacing whatever `medical-equipment_*`
and old single `medical-supplies-set_*` files were there before.
