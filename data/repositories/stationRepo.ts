import type { SqlDatabase } from '../sqlite/types';
import type { Station } from '../../types';

interface StationRow {
  id: string;
  name: string;
  station_director_name: string;
  founded_date: string;
  current_date: string;
  faction_affiliation: string | null;
  difficulty: string;
  treasury: number;
  debt_interest_rate: number;
  inflation_index: number;
  wage_multiplier: number;
  reputation_global: number;
  hub_flying_lessons_unlocked: number;
  mass_balance: number;
  total_angular_momentum: number;
  orbital_altitude: number;
  orbital_period: number;
  orbital_decay_rate: number;
  towel_review_story_fired: number;
  fidgewick_toxic_discovery_fired: number;
  celebrity_review_shuffle_queue_json: string;
  tourist_review_shuffle_queue_json: string;
  next_union_negotiation_date: string;
  megacorp_refusal_weeks_remaining: number;
  food_shortage_weeks: number;
}

function fromRow(row: StationRow): Station {
  return {
    id: row.id,
    name: row.name,
    stationDirectorName: row.station_director_name,
    foundedDate: row.founded_date,
    currentDate: row.current_date,
    factionAffiliation: (row.faction_affiliation as Station['factionAffiliation']) ?? null,
    difficulty: row.difficulty as Station['difficulty'],
    treasury: row.treasury,
    debtInterestRate: row.debt_interest_rate,
    inflationIndex: row.inflation_index,
    wageMultiplier: row.wage_multiplier,
    reputationGlobal: row.reputation_global,
    hubFlyingLessonsUnlocked: row.hub_flying_lessons_unlocked === 1,
    massBalance: row.mass_balance,
    totalAngularMomentum: row.total_angular_momentum,
    orbitalAltitude: row.orbital_altitude,
    orbitalPeriod: row.orbital_period,
    orbitalDecayRate: row.orbital_decay_rate,
    towelReviewStoryFired: row.towel_review_story_fired === 1,
    fidgewickToxicDiscoveryFired: row.fidgewick_toxic_discovery_fired === 1,
    celebrityReviewShuffleQueue: JSON.parse(row.celebrity_review_shuffle_queue_json),
    touristReviewShuffleQueue: JSON.parse(row.tourist_review_shuffle_queue_json),
    nextUnionNegotiationDate: row.next_union_negotiation_date,
    megacorpRefusalWeeksRemaining: row.megacorp_refusal_weeks_remaining,
    foodShortageWeeks: row.food_shortage_weeks,
  };
}

export async function getStation(db: SqlDatabase): Promise<Station | null> {
  const row = await db.getFirstAsync<StationRow>('SELECT * FROM station LIMIT 1');
  return row ? fromRow(row) : null;
}

export async function saveStation(db: SqlDatabase, station: Station): Promise<void> {
  await db.runAsync(
    `INSERT INTO station (
      id, name, station_director_name, founded_date, current_date, faction_affiliation, difficulty,
      treasury, debt_interest_rate, inflation_index, wage_multiplier, reputation_global,
      hub_flying_lessons_unlocked, mass_balance, total_angular_momentum,
      orbital_altitude, orbital_period, orbital_decay_rate, towel_review_story_fired,
      fidgewick_toxic_discovery_fired, celebrity_review_shuffle_queue_json, tourist_review_shuffle_queue_json,
      next_union_negotiation_date, megacorp_refusal_weeks_remaining, food_shortage_weeks
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      station_director_name = excluded.station_director_name,
      founded_date = excluded.founded_date,
      current_date = excluded.current_date,
      faction_affiliation = excluded.faction_affiliation,
      difficulty = excluded.difficulty,
      treasury = excluded.treasury,
      debt_interest_rate = excluded.debt_interest_rate,
      inflation_index = excluded.inflation_index,
      wage_multiplier = excluded.wage_multiplier,
      reputation_global = excluded.reputation_global,
      hub_flying_lessons_unlocked = excluded.hub_flying_lessons_unlocked,
      mass_balance = excluded.mass_balance,
      total_angular_momentum = excluded.total_angular_momentum,
      orbital_altitude = excluded.orbital_altitude,
      orbital_period = excluded.orbital_period,
      orbital_decay_rate = excluded.orbital_decay_rate,
      towel_review_story_fired = excluded.towel_review_story_fired,
      fidgewick_toxic_discovery_fired = excluded.fidgewick_toxic_discovery_fired,
      celebrity_review_shuffle_queue_json = excluded.celebrity_review_shuffle_queue_json,
      tourist_review_shuffle_queue_json = excluded.tourist_review_shuffle_queue_json,
      next_union_negotiation_date = excluded.next_union_negotiation_date,
      megacorp_refusal_weeks_remaining = excluded.megacorp_refusal_weeks_remaining,
      food_shortage_weeks = excluded.food_shortage_weeks`,
    [
      station.id,
      station.name,
      station.stationDirectorName,
      station.foundedDate,
      station.currentDate,
      station.factionAffiliation,
      station.difficulty,
      station.treasury,
      station.debtInterestRate,
      station.inflationIndex,
      station.wageMultiplier,
      station.reputationGlobal,
      station.hubFlyingLessonsUnlocked ? 1 : 0,
      station.massBalance,
      station.totalAngularMomentum,
      station.orbitalAltitude,
      station.orbitalPeriod,
      station.orbitalDecayRate,
      station.towelReviewStoryFired ? 1 : 0,
      station.fidgewickToxicDiscoveryFired ? 1 : 0,
      JSON.stringify(station.celebrityReviewShuffleQueue),
      JSON.stringify(station.touristReviewShuffleQueue),
      station.nextUnionNegotiationDate,
      station.megacorpRefusalWeeksRemaining,
      station.foodShortageWeeks,
    ]
  );
}
