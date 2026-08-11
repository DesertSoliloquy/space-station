// Maps each ring type to its landscape/portrait source image, per
// space-station-image-naming-convention.md section 5. One file deviates
// from the documented pattern as delivered: `agriculture` shipped as one
// generic image rather than the type1/2/3 variant scheme.
import type { RingType } from '../types';

export interface RingArt {
  landscape: number;
  portrait: number;
}

export const RING_ART: Record<RingType, RingArt> = {
  'habitation-medical': {
    landscape: require('../assets/rings/habitation-medical_landscape.webp'),
    portrait: require('../assets/rings/habitation-medical_portrait.webp'),
  },
  agriculture: {
    landscape: require('../assets/rings/agriculture_landscape.webp'),
    portrait: require('../assets/rings/agriculture_portrait.webp'),
  },
  'engineering-manufacturing': {
    landscape: require('../assets/rings/engineering-manufacturing_landscape.webp'),
    portrait: require('../assets/rings/engineering-manufacturing_portrait.webp'),
  },
  'science-education': {
    landscape: require('../assets/rings/science-education_landscape.webp'),
    portrait: require('../assets/rings/science-education_portrait.webp'),
  },
  entertainment: {
    landscape: require('../assets/rings/entertainment_landscape.webp'),
    portrait: require('../assets/rings/entertainment_portrait.webp'),
  },
  'environment-comms': {
    landscape: require('../assets/rings/environment-comms_landscape.webp'),
    portrait: require('../assets/rings/environment-comms_portrait.webp'),
  },
  'docking-bay': {
    landscape: require('../assets/rings/docking-bay_landscape.webp'),
    portrait: require('../assets/rings/docking-bay_portrait.webp'),
  },
  'tourist-arcade': {
    landscape: require('../assets/rings/tourist-arcade_landscape.webp'),
    portrait: require('../assets/rings/tourist-arcade_portrait.webp'),
  },
};
