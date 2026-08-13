// The 10 finalized alien species from prospector-discoveries.md section 7
// (the current, active discovery system — section 6's alien-pets concept is
// retired). Pure catalog + selection/income logic; art stays in
// app/alienArt.ts per the project's engine/app image-asset separation.
//
// ID/clade note: section 7's clade table (`A: 01,02,07`, `B: 16,19`,
// `C: 10,12`, `Singletons: 03,04,11,15`) references 11 distinct species ids
// against only 10 delivered asset pairs (assets/aliens/01..10) — a leftover
// from an earlier, larger candidate roster. Per direction, ids 05/06/08/09
// (the only ones with real art left unassigned by the table) fill the
// clades' now-short slots, chosen for visual/thematic fit: 05+06 are both
// mechanical-jointed toad/frog-like creatures (clade B), 08+10 are both
// spiky fur/armor-plated creatures (clade C). That leaves one fewer
// singleton (three instead of four) since only 10 species exist, not 11.
import type { AlienDiscovery, StationLogImageId } from '../types';
import { generateId } from './id';

export type AlienClade = 'A' | 'B' | 'C' | 'singleton';

export interface AlienSpeciesInfo {
  id: string; // '01'-'10', matches assets/aliens/{id}_aliens_{orientation}.webp
  clade: AlienClade;
  binomialName: string;
  commonName: string;
  /** "Moved to land roughly N million years ago" journal framing (section 7). */
  landedMillionYearsAgo: number;
  /** Short description grounded in the actual finished art. */
  journalBlurb: string;
}

export const ALIEN_SPECIES: AlienSpeciesInfo[] = [
  {
    id: '01',
    clade: 'A',
    binomialName: 'Corollopsis caeruleum',
    commonName: 'Blue Rosette Drifter',
    landedMillionYearsAgo: 34,
    journalBlurb:
      'A tentacled, deep-blue creature whose mantle unfolds into layered, shell-like plates etched with a lace-fine floral pattern around its single central eye.',
  },
  {
    id: '02',
    clade: 'A',
    binomialName: 'Corollopsis binoculus',
    commonName: 'Twin-Eyed Rosette',
    landedMillionYearsAgo: 31,
    journalBlurb:
      'A close relative of the Blue Rosette Drifter, sharing its tentacled, hexagonally-plated mantle, but distinguished by a pair of golden eyes rather than one.',
  },
  {
    id: '03',
    clade: 'singleton',
    binomialName: 'Florirostrum unguiculatum',
    commonName: 'Clawed Bloomhead',
    landedMillionYearsAgo: 12,
    journalBlurb:
      'A dark, flower-headed creature whose petal-like crown opens around a dense, beaked cluster; its long, curling limbs end in hooked claws. Confirmed standalone, with no known relatives among the other nine.',
  },
  {
    id: '04',
    clade: 'singleton',
    binomialName: 'Pallidovela ossea',
    commonName: 'Pale Sailskull',
    landedMillionYearsAgo: 58,
    journalBlurb:
      'A bone-pale, octopus-like creature with a tall, sail-shaped cranial shell and long, sinewy tentacles. Its nearest known relatives, if any, remain unidentified.',
  },
  {
    id: '05',
    clade: 'B',
    binomialName: 'Anurotectus aurantiacus',
    commonName: 'Saffron Jointed Toad',
    landedMillionYearsAgo: 21,
    journalBlurb:
      'A squat, toad-like creature with saffron-and-teal honeycombed skin and sharply articulated, almost mechanical-looking joints at every limb.',
  },
  {
    id: '06',
    clade: 'B',
    binomialName: 'Anurotectus maculosus',
    commonName: 'Spotted Jointed Toad',
    landedMillionYearsAgo: 19,
    journalBlurb:
      'A relative of the Saffron Jointed Toad, sharing its stiffly-jointed limbs, but patterned in cream and gold spots over a pale teal-and-gold shell.',
  },
  {
    id: '07',
    clade: 'A',
    binomialName: 'Corollopsis viridifolia',
    commonName: 'Leafwing Skitterer',
    landedMillionYearsAgo: 27,
    journalBlurb:
      'The most visually distant member of the Rosette clade — a many-legged, leaf-green creature with translucent, vein-etched crab-like plates and a pair of dark, watchful eyes.',
  },
  {
    id: '08',
    clade: 'C',
    binomialName: 'Spinicarapax violaceus',
    commonName: 'Violet Bristleback',
    landedMillionYearsAgo: 44,
    journalBlurb:
      'A fur-and-plate armored creature, deep blue shading to violet bristles along a triple-ridged, spiny carapace.',
  },
  {
    id: '09',
    clade: 'singleton',
    binomialName: 'Araneopilus caeruleus',
    commonName: 'Blue-Furred Stalker',
    landedMillionYearsAgo: 8,
    journalBlurb:
      'A long-legged, densely-furred blue creature with a row of dark, glassy eyes across a low, wide head. No confirmed relatives among the roster.',
  },
  {
    id: '10',
    clade: 'C',
    binomialName: 'Spinicarapax aurigemma',
    commonName: 'Gilded Bristleback',
    landedMillionYearsAgo: 41,
    journalBlurb:
      'A larger relative of the Violet Bristleback, its blue-purple armor studded with gold-flecked nodules and tipped in heavy, curved claws.',
  },
];

export function getAlienSpecies(id: string): AlienSpeciesInfo | null {
  return ALIEN_SPECIES.find((s) => s.id === id) ?? null;
}

export function alienImageId(speciesId: string): StationLogImageId {
  return `alien-${speciesId}` as StationLogImageId;
}

// space-station-phase8-prospecting-aliens.md: "weighting by clade." Not
// otherwise specified, so — matching this project's convention for
// underspecified pacing (see engine/stationNews.ts) — each clade (with each
// singleton counting as its own one-member clade) gets equal weight, and a
// multi-member clade splits its share evenly across its still-undiscovered
// species. This means a lone singleton is just as likely to turn up as any
// entire 3-species clade, keeping "no fixed publish order" genuinely even
// at the clade level rather than favoring big clades by raw species count.
export function pickUndiscoveredSpecies(discoveries: AlienDiscovery[]): AlienSpeciesInfo | null {
  const discoveredIds = new Set(discoveries.map((d) => d.speciesId));
  const undiscovered = ALIEN_SPECIES.filter((s) => !discoveredIds.has(s.id));
  if (undiscovered.length === 0) return null;

  const clades = new Map<AlienClade | string, AlienSpeciesInfo[]>();
  for (const species of undiscovered) {
    // Singletons each act as their own clade-of-one for weighting.
    const key = species.clade === 'singleton' ? `singleton-${species.id}` : species.clade;
    const existing = clades.get(key) ?? [];
    existing.push(species);
    clades.set(key, existing);
  }

  const cladeGroups = [...clades.values()];
  const chosenClade = cladeGroups[Math.floor(Math.random() * cladeGroups.length)];
  return chosenClade[Math.floor(Math.random() * chosenClade.length)];
}

// Not specified in the docs beyond "a standing small income line" — sized
// well below patent royalties (engine/patents.ts: $150k-$900k/week), since
// a discovery isn't gated behind approval/cost the way a patent is.
const WEEKLY_RESEARCH_INCOME_RANGE: [number, number] = [40_000, 180_000];

export function rollWeeklyResearchIncome(): number {
  const [min, max] = WEEKLY_RESEARCH_INCOME_RANGE;
  return Math.round(min + Math.random() * (max - min));
}

export function makeAlienDiscovery(speciesId: string, discoveredDate: string): AlienDiscovery {
  return {
    id: generateId(),
    speciesId,
    discoveredDate,
    alive: true,
    lostDate: null,
    weeklyResearchIncome: rollWeeklyResearchIncome(),
  };
}

export function computeWeeklyAlienResearchIncome(discoveries: AlienDiscovery[]): number {
  return discoveries.reduce((total, d) => (d.alive ? total + d.weeklyResearchIncome : total), 0);
}

// "Losing the creature (any natural/accidental cause) ends the income" —
// carried forward from the retired section 6. Deliberately low and
// deliberately the *only* way alive ever flips to false: there is no
// player-facing action anywhere that can end a discovery's income by
// harming it, per the hard no-vivisection rule.
const NATURAL_LOSS_CHANCE_PER_TICK = 0.004;

export interface AlienLossResult {
  discoveries: AlienDiscovery[];
  lost: AlienDiscovery[];
}

export function rollAlienNaturalLoss(discoveries: AlienDiscovery[], nextDate: string): AlienLossResult {
  const lost: AlienDiscovery[] = [];
  const nextDiscoveries = discoveries.map((d) => {
    if (!d.alive) return d;
    if (Math.random() >= NATURAL_LOSS_CHANCE_PER_TICK) return d;
    const updated: AlienDiscovery = { ...d, alive: false, lostDate: nextDate };
    lost.push(updated);
    return updated;
  });
  return { discoveries: nextDiscoveries, lost };
}
