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
    landscape: require('../assets/rings/habitation-medical_landscape.png'),
    portrait: require('../assets/rings/habitation-medical_portrait.png'),
  },
  agriculture: {
    landscape: require('../assets/rings/agriculture_landscape.png'),
    portrait: require('../assets/rings/agriculture_portrait.png'),
  },
  'engineering-manufacturing': {
    landscape: require('../assets/rings/engineering-manufacturing_landscape.png'),
    portrait: require('../assets/rings/engineering-manufacturing_portrait.png'),
  },
  'science-education': {
    landscape: require('../assets/rings/science-education_landscape.png'),
    portrait: require('../assets/rings/science-education_portrait.png'),
  },
  entertainment: {
    landscape: require('../assets/rings/entertainment_landscape.png'),
    portrait: require('../assets/rings/entertainment_portrait.png'),
  },
  'environment-comms': {
    landscape: require('../assets/rings/environment-comms_landscape.png'),
    portrait: require('../assets/rings/environment-comms_portrait.png'),
  },
  'docking-bay': {
    landscape: require('../assets/rings/docking-bay_landscape.png'),
    portrait: require('../assets/rings/docking-bay_portrait.png'),
  },
  'tourist-arcade': {
    landscape: require('../assets/rings/tourist-arcade_landscape.png'),
    portrait: require('../assets/rings/tourist-arcade_portrait.png'),
  },
};
