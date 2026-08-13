// Fidgewick illustrations — space-station-phase7a-addendum-fidgewick.md.
// Keyed by StationLogEntry.imageId. Landscape images only, matching the
// pattern used elsewhere for station-log-adjacent art.
import type { StationLogImageId } from '../types';

export const FIDGEWICK_IMAGES: Partial<Record<StationLogImageId, number>> = {
  'fidgewick-1': require('../assets/fidgewick/01_fidgewick_landscape.webp'),
  'fidgewick-2': require('../assets/fidgewick/02_fidgewick_landscape.webp'),
  'fidgewick-3': require('../assets/fidgewick/03_fidgewick_landscape.webp'),
};
