// Procedural crew-leader name generator (see space-station-phase1-data-model.md
// section 7 — "crew leader naming" open question, resolved as procedural).
// space-station-content-design.md section 1.2: named leaders are
// gender-balanced — equal numbers of women and men. Split into two
// equal-size first-name pools and pick between them 50/50 so the
// generated population balances out, without persisting a gender field
// anywhere (the data model doesn't have one, and nothing else needs it).

const FEMALE_FIRST_NAMES = [
  'Ava', 'Priya', 'Lena', 'Fatima', 'Noor', 'Yuki',
  'Esperanza', 'Aisha', 'Maya', 'Sofia', 'Nadia', 'Ingrid',
];

const MALE_FIRST_NAMES = [
  'Marcus', 'Kenji', 'Oscar', 'Dmitri', 'Callum', 'Tomas',
  'Viktor', 'Hiroshi', 'Ibrahim', 'Liam', 'Chidi', 'Pavel',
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
  const firstNamePool = Math.random() < 0.5 ? FEMALE_FIRST_NAMES : MALE_FIRST_NAMES;
  return `${pick(firstNamePool)} ${pick(LAST_NAMES)}`;
}
