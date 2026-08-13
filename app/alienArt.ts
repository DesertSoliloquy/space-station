// Alien species illustrations — space-station-phase8-prospecting-aliens.md /
// prospector-discoveries.md section 7. Keyed by StationLogEntry.imageId
// ('alien-01'..'alien-10'), matching engine/alienSpecies.ts's species ids.
// Landscape images, same pattern as app/fidgewickArt.ts.
import type { StationLogImageId } from '../types';

export const ALIEN_IMAGES: Partial<Record<StationLogImageId, number>> = {
  'alien-01': require('../assets/aliens/01_aliens_landscape.webp'),
  'alien-02': require('../assets/aliens/02_aliens_landscape.webp'),
  'alien-03': require('../assets/aliens/03_aliens_landscape.webp'),
  'alien-04': require('../assets/aliens/04_aliens_landscape.webp'),
  'alien-05': require('../assets/aliens/05_aliens_landscape.webp'),
  'alien-06': require('../assets/aliens/06_aliens_landscape.webp'),
  'alien-07': require('../assets/aliens/07_aliens_landscape.webp'),
  'alien-08': require('../assets/aliens/08_aliens_landscape.webp'),
  'alien-09': require('../assets/aliens/09_aliens_landscape.webp'),
  'alien-10': require('../assets/aliens/10_aliens_landscape.webp'),
};
