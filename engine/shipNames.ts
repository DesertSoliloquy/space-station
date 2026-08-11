// Mining transport callsigns — space-station-mining-operations.md section 8.
// Display format: "MT-047 Calypso" (idInteger + callsign).

const MINING_THEMED = [
  'Ironclad', 'Prospector', 'Deep Seam', 'Dustrunner', 'Ore Hound', 'Regolith',
  'Payload', 'Gravel Queen', "Belter's Pride", 'Vesta Run', 'Long Haul',
  'Silent Yield', 'Ceres Bound', 'Nickel Jack', 'Crater Dancer', 'Null G',
  'Black Dust', 'Stony Iron', 'Mass Driver', 'Perihelion',
];

const ODYSSEY_WOMEN = [
  'Circe', 'Calypso', 'Penelope', 'Nausicaa', 'Athena', 'Anticlea', 'Arete',
  'Eurycleia', 'Melantho', 'Iphthime', 'Charybdis', 'Leucothea',
];

const GREEK_MYTHOLOGY = [
  'Demeter', 'Persephone', 'Artemis', 'Hera', 'Aphrodite', 'Hestia', 'Hecate',
  'Selene', 'Eos', 'Iris', 'Nemesis', 'Nike', 'Tyche', 'Eris', 'Nyx', 'Gaia',
  'Rhea', 'Themis', 'Mnemosyne', 'Thetis', 'Amphitrite', 'Galatea', 'Medusa',
  'Ariadne', 'Phaedra', 'Medea', 'Cassandra', 'Andromache', 'Hecuba', 'Helen',
  'Clytemnestra', 'Electra', 'Antigone', 'Ismene', 'Atalanta', 'Psyche', 'Echo',
  'Daphne', 'Io', 'Europa', 'Semele', 'Alcmene', 'Danae', 'Arachne', 'Niobe',
];

const ALL_CALLSIGNS = [...MINING_THEMED, ...ODYSSEY_WOMEN, ...GREEK_MYTHOLOGY];

export function generateShipCallsign(): string {
  return ALL_CALLSIGNS[Math.floor(Math.random() * ALL_CALLSIGNS.length)];
}

export function formatShipDisplayName(idInteger: number, callsign: string): string {
  return `MT-${String(idInteger).padStart(3, '0')} ${callsign}`;
}
