// Procedural crew-leader name generator (see space-station-phase1-data-model.md
// section 7 — "crew leader naming" open question, resolved as procedural).

const FIRST_NAMES = [
  'Ava', 'Marcus', 'Priya', 'Kenji', 'Lena', 'Oscar', 'Fatima', 'Dmitri',
  'Noor', 'Callum', 'Yuki', 'Esperanza', 'Tomas', 'Aisha', 'Viktor', 'Maya',
  'Hiroshi', 'Sofia', 'Ibrahim', 'Nadia', 'Liam', 'Chidi', 'Ingrid', 'Pavel',
];

const LAST_NAMES = [
  'Okafor', 'Reyes', 'Novak', 'Tanaka', 'Adeyemi', 'Kowalski', 'Singh',
  'Larsen', 'Petrov', 'Abara', 'Nakamura', 'Fischer', 'Alvarez', 'Haddad',
  'Kimura', 'Duval', 'Osei', 'Volkov', 'Mendes', 'Brandt',
];

function pick<T>(pool: T[]): T {
  return pool[Math.floor(Math.random() * pool.length)];
}

export function generateCrewLeaderName(): string {
  return `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
}
