// SQLite schema for the save file. Table names/columns are snake_case to
// match SQL convention; the repository layer maps them to/from the
// camelCase TypeScript interfaces in /types.
//
// Grouped per space-station-phase1-data-model.md section 3, with two
// additions not in that list: `spindle` and `station_inventory`, each of
// which is a distinct entity (2.1b, 2.6) with no other table it naturally
// shares with.

export const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS station (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    station_director_name TEXT NOT NULL,
    founded_date TEXT NOT NULL,
    current_date TEXT NOT NULL,
    faction_affiliation TEXT,
    difficulty TEXT NOT NULL,
    treasury REAL NOT NULL,
    debt_interest_rate REAL NOT NULL,
    inflation_index REAL NOT NULL,
    wage_multiplier REAL NOT NULL,
    reputation_global REAL NOT NULL,
    hub_flying_lessons_unlocked INTEGER NOT NULL,
    mass_balance REAL NOT NULL,
    total_angular_momentum REAL NOT NULL,
    orbital_altitude REAL NOT NULL,
    orbital_period REAL NOT NULL,
    orbital_decay_rate REAL NOT NULL,
    towel_review_story_fired INTEGER NOT NULL DEFAULT 0,
    fidgewick_toxic_discovery_fired INTEGER NOT NULL DEFAULT 0,
    celebrity_review_shuffle_queue_json TEXT NOT NULL DEFAULT '[]',
    tourist_review_shuffle_queue_json TEXT NOT NULL DEFAULT '[]',
    next_union_negotiation_date TEXT NOT NULL DEFAULT '1970-01-01',
    megacorp_refusal_weeks_remaining INTEGER NOT NULL DEFAULT 0,
    food_shortage_weeks INTEGER NOT NULL DEFAULT 0
  )`,

  `CREATE TABLE IF NOT EXISTS spindle (
    id TEXT PRIMARY KEY,
    heat_generated REAL NOT NULL,
    heat_radiated REAL NOT NULL,
    radiator_efficiency REAL NOT NULL,
    newtons_required REAL NOT NULL,
    newtons_applied REAL NOT NULL,
    newtons_remainder REAL NOT NULL
  )`,

  `CREATE TABLE IF NOT EXISTS station_energy (
    id TEXT PRIMARY KEY,
    pv_array_capacity REAL NOT NULL,
    pv_expansions_purchased INTEGER NOT NULL DEFAULT 0,
    lagrange_capacity REAL NOT NULL,
    solar_fill_percent REAL NOT NULL,
    shortfall_penalty_percent REAL NOT NULL
  )`,

  `CREATE TABLE IF NOT EXISTS rings (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slot_index INTEGER NOT NULL,
    type TEXT NOT NULL,
    status TEXT NOT NULL,
    tier INTEGER NOT NULL,
    gravity_level REAL NOT NULL,
    construction_start_date TEXT,
    completion_date TEXT,
    maintenance_debt REAL NOT NULL,
    capacity_workers INTEGER NOT NULL,
    capacity_guests INTEGER NOT NULL,
    assigned_leader_id TEXT,
    assigned_worker_count INTEGER NOT NULL,
    required_worker_count INTEGER NOT NULL,
    morale_local REAL NOT NULL,
    radiation_shielding REAL NOT NULL,
    radiation_exposure_risk REAL NOT NULL,
    construction_progress_percent REAL NOT NULL,
    agriculture_ring_type TEXT,
    heat_generated REAL NOT NULL,
    heat_radiated REAL NOT NULL,
    radiator_efficiency REAL NOT NULL,
    edge_speed REAL NOT NULL,
    levels_json TEXT NOT NULL
  )`,

  `CREATE TABLE IF NOT EXISTS crew_leaders (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    skill_level REAL NOT NULL,
    age INTEGER NOT NULL,
    status TEXT NOT NULL,
    assigned_ring_id TEXT,
    morale REAL NOT NULL,
    traits_json TEXT NOT NULL,
    tenure_weeks INTEGER NOT NULL,
    vacation_return_date TEXT
  )`,

  `CREATE TABLE IF NOT EXISTS crew_pools (
    ring_id TEXT PRIMARY KEY,
    count INTEGER NOT NULL,
    average_skill REAL NOT NULL,
    morale_average REAL NOT NULL,
    vacancy_count INTEGER NOT NULL,
    wage_index REAL NOT NULL,
    real_wage_trend TEXT NOT NULL
  )`,

  `CREATE TABLE IF NOT EXISTS crew_source_events (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL,
    date TEXT NOT NULL,
    count INTEGER NOT NULL,
    ring_id TEXT,
    note TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_crew_source_events_date ON crew_source_events(date)`,

  `CREATE TABLE IF NOT EXISTS ships (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL,
    status TEXT NOT NULL,
    location TEXT NOT NULL,
    weeks_until_arrival INTEGER,
    assigned_crew_leader_id TEXT,
    condition REAL NOT NULL,
    cargo_json TEXT NOT NULL,
    id_integer INTEGER NOT NULL,
    callsign TEXT NOT NULL,
    commerce_loops_completed INTEGER NOT NULL,
    lifetime_value_delivered REAL NOT NULL,
    first_launch_date TEXT,
    estimated_cargo_value REAL,
    actual_cargo_value REAL,
    fuel_consumed_total INTEGER NOT NULL,
    age INTEGER NOT NULL DEFAULT 0
  )`,

  `CREATE TABLE IF NOT EXISTS factions (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    standing REAL NOT NULL,
    relationship_state TEXT NOT NULL,
    last_interaction_date TEXT,
    trade_offers_active_json TEXT NOT NULL,
    special_flags_json TEXT NOT NULL,
    published_treasury REAL,
    published_weekly_income REAL
  )`,

  `CREATE TABLE IF NOT EXISTS budget_ledger (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    category TEXT NOT NULL,
    amount REAL NOT NULL,
    direction TEXT NOT NULL,
    ring_id TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_budget_ledger_date ON budget_ledger(date)`,

  `CREATE TABLE IF NOT EXISTS mineral_market (
    mineral_type TEXT PRIMARY KEY,
    current_price REAL NOT NULL,
    price_history_json TEXT NOT NULL
  )`,

  `CREATE TABLE IF NOT EXISTS supply_contracts (
    id TEXT PRIMARY KEY,
    source TEXT NOT NULL,
    good_type TEXT NOT NULL,
    quality REAL NOT NULL,
    price_modifier REAL NOT NULL,
    defect_risk REAL
  )`,

  `CREATE TABLE IF NOT EXISTS mining_incidents (
    id TEXT PRIMARY KEY,
    trigger_date TEXT NOT NULL,
    source_faction_id TEXT NOT NULL,
    craft_lost INTEGER NOT NULL,
    craft_value_lost REAL NOT NULL,
    caution_period_weeks INTEGER NOT NULL,
    yield_reduction_percent REAL NOT NULL,
    resolved_date TEXT
  )`,

  `CREATE TABLE IF NOT EXISTS station_inventory (
    id TEXT PRIMARY KEY,
    category TEXT NOT NULL,
    item_type TEXT NOT NULL,
    acquired_date TEXT NOT NULL,
    condition REAL NOT NULL,
    purchase_cost REAL NOT NULL,
    current_sell_value REAL NOT NULL,
    is_listed INTEGER NOT NULL,
    notes TEXT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1
  )`,

  `CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    trigger_date TEXT NOT NULL,
    category TEXT NOT NULL,
    source_faction_id TEXT,
    description TEXT NOT NULL,
    choices_json TEXT NOT NULL,
    resolved INTEGER NOT NULL,
    resolution_choice_id TEXT,
    result_summary TEXT
  )`,

  `CREATE TABLE IF NOT EXISTS milestones (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    flavor_text TEXT NOT NULL,
    unlocked_date TEXT,
    trigger_condition TEXT NOT NULL
  )`,

  `CREATE TABLE IF NOT EXISTS station_log (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'mining',
    headline TEXT NOT NULL,
    body TEXT NOT NULL,
    related_entity_id TEXT,
    image_id TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_station_log_date ON station_log(date)`,

  `CREATE TABLE IF NOT EXISTS pending_log_followups (
    id TEXT PRIMARY KEY,
    publish_date TEXT NOT NULL,
    category TEXT NOT NULL,
    headline TEXT NOT NULL,
    body TEXT NOT NULL,
    related_entity_id TEXT
  )`,

  `CREATE TABLE IF NOT EXISTS tourist_reviews (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    sentiment TEXT NOT NULL,
    author_type TEXT NOT NULL,
    text TEXT NOT NULL,
    ring_referenced TEXT,
    dots INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE INDEX IF NOT EXISTS idx_tourist_reviews_date ON tourist_reviews(date)`,

  `CREATE TABLE IF NOT EXISTS game_clock (
    id TEXT PRIMARY KEY,
    real_minutes_per_game_week REAL NOT NULL,
    game_start_date TEXT NOT NULL,
    game_current_date TEXT NOT NULL,
    game_end_date TEXT NOT NULL
  )`,

  `CREATE TABLE IF NOT EXISTS orbital_suites (
    id TEXT PRIMARY KEY,
    suite_number INTEGER NOT NULL,
    purchased_date TEXT NOT NULL,
    condition REAL NOT NULL,
    occupied INTEGER NOT NULL,
    weeks_remaining INTEGER,
    weeks_until_re_rental_roll INTEGER
  )`,

  `CREATE TABLE IF NOT EXISTS morning_meeting_tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    cost REAL NOT NULL,
    timeframe_weeks INTEGER NOT NULL,
    created_date TEXT NOT NULL,
    status TEXT NOT NULL,
    approved_date TEXT,
    resolved_date TEXT,
    source TEXT NOT NULL DEFAULT 'debug',
    related_entity_id TEXT,
    rejection_consequence_json TEXT
  )`,

  `CREATE TABLE IF NOT EXISTS patents (
    id TEXT PRIMARY KEY,
    discovered_date TEXT NOT NULL,
    status TEXT NOT NULL,
    research_cost REAL NOT NULL,
    weekly_royalty REAL NOT NULL,
    approved_date TEXT,
    royalty_start_date TEXT,
    interference_delay_weeks INTEGER NOT NULL DEFAULT 0
  )`,

  `CREATE TABLE IF NOT EXISTS refugee_groups (
    id TEXT PRIMARY KEY,
    arrived_date TEXT NOT NULL,
    headcount INTEGER NOT NULL,
    total_funding_cost REAL NOT NULL,
    reimbursed_so_far REAL NOT NULL,
    weekly_reimbursement REAL NOT NULL,
    reimbursement_weeks_remaining INTEGER NOT NULL,
    crew_joined_so_far INTEGER NOT NULL
  )`,

  `CREATE TABLE IF NOT EXISTS alien_discoveries (
    id TEXT PRIMARY KEY,
    species_id TEXT NOT NULL,
    discovered_date TEXT NOT NULL,
    alive INTEGER NOT NULL DEFAULT 1,
    lost_date TEXT,
    weekly_research_income REAL NOT NULL
  )`,
];

// Migrations for existing on-device databases that predate a schema change.
// `CREATE TABLE IF NOT EXISTS` above only creates tables that don't exist
// yet — it never adds a column to a table that already exists. Without
// this, an existing save missing a new column would fail the moment
// something tries to read it (e.g. JSON.parse on an undefined column
// value), and since that happens during initial load, the app never gets
// past the loading screen at all. Each statement here is either an
// idempotent `ALTER TABLE ... ADD COLUMN ...` for one column added after
// that table's original CREATE TABLE statement above, or (for a value
// change rather than a new column, like the ship-type reclassification
// below) a plain `UPDATE` that naturally no-ops once already applied.
export const MIGRATION_STATEMENTS: string[] = [
  `ALTER TABLE station ADD COLUMN celebrity_review_shuffle_queue_json TEXT NOT NULL DEFAULT '[]'`,
  `ALTER TABLE station ADD COLUMN tourist_review_shuffle_queue_json TEXT NOT NULL DEFAULT '[]'`,
  // 1970-01-01 (always in the past) rather than a computed "52 weeks from
  // now" — existing saves get the union negotiation immediately available
  // once migrated, rather than waiting another full year from whenever
  // they happen to update.
  `ALTER TABLE station ADD COLUMN next_union_negotiation_date TEXT NOT NULL DEFAULT '1970-01-01'`,
  // space-station-mining-operations.md section 4a — the old generic
  // 'mining' ShipType is retired in favor of 'luna-mining-craft' /
  // 'belt-mining-craft'. Status already tells us which for any ship
  // currently mid-loop; docked (and any terminal worn/sold) craft have no
  // status hint, so they fall back to an even split by id_integer parity,
  // the same "roughly even split" the doc itself suggests for the
  // otherwise-ambiguous starting docked fleet.
  `UPDATE ships SET type = 'luna-mining-craft' WHERE type = 'mining' AND status IN ('outbound-luna', 'mining-luna', 'inbound-luna')`,
  `UPDATE ships SET type = 'belt-mining-craft' WHERE type = 'mining' AND status IN ('outbound-belt', 'mining-belt', 'inbound-belt')`,
  `UPDATE ships SET type = 'luna-mining-craft' WHERE type = 'mining' AND id_integer % 2 = 0`,
  `UPDATE ships SET type = 'belt-mining-craft' WHERE type = 'mining' AND id_integer % 2 = 1`,
  // space-station-addendum-energy-completion.md — a tracked purchase count,
  // separate from pv_array_capacity, which existing saves have no way to
  // back-derive exactly once PV_ARRAY_EXPANSION_EU is retuned.
  `ALTER TABLE station_energy ADD COLUMN pv_expansions_purchased INTEGER NOT NULL DEFAULT 0`,
  // space-station-addendum-megacorp-refusal.md
  `ALTER TABLE station ADD COLUMN megacorp_refusal_weeks_remaining INTEGER NOT NULL DEFAULT 0`,
  // space-station-addendum-mining-wear.md
  `ALTER TABLE ships ADD COLUMN age INTEGER NOT NULL DEFAULT 0`,
  // space-station-fix-vacation-ships.md
  `ALTER TABLE crew_leaders ADD COLUMN vacation_return_date TEXT`,
  // space-station-fix-resource-consumption-farming.md
  `ALTER TABLE station ADD COLUMN food_shortage_weeks INTEGER NOT NULL DEFAULT 0`,
];

/** Applies every CREATE TABLE statement, then every migration — tolerating
 * "duplicate column" errors, since a database already on the current
 * schema (freshly created, or already migrated) hits that for each
 * migration attempted again. Shared by both SqlDatabase drivers so neither
 * can drift out of sync with the other's migration handling. */
export async function applySchemaAndMigrations(db: { execAsync(source: string): Promise<void> }): Promise<void> {
  for (const statement of SCHEMA_STATEMENTS) {
    await db.execAsync(statement);
  }
  for (const statement of MIGRATION_STATEMENTS) {
    try {
      await db.execAsync(statement);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (!message.toLowerCase().includes('duplicate column')) throw err;
    }
  }
}
