import type { SqlDatabase } from '../sqlite/types';
import type { Faction, TradeOffer } from '../../types';

interface FactionRow {
  id: string;
  name: string;
  standing: number;
  relationship_state: string;
  last_interaction_date: string | null;
  trade_offers_active_json: string;
  special_flags_json: string;
  published_treasury: number | null;
  published_weekly_income: number | null;
}

function fromRow(row: FactionRow): Faction {
  return {
    id: row.id,
    name: row.name as Faction['name'],
    standing: row.standing,
    relationshipState: row.relationship_state as Faction['relationshipState'],
    lastInteractionDate: row.last_interaction_date,
    tradeOffersActive: JSON.parse(row.trade_offers_active_json) as TradeOffer[],
    specialFlags: JSON.parse(row.special_flags_json) as Record<string, unknown>,
    publishedTreasury: row.published_treasury,
    publishedWeeklyIncome: row.published_weekly_income,
  };
}

export async function getAllFactions(db: SqlDatabase): Promise<Faction[]> {
  const rows = await db.getAllAsync<FactionRow>('SELECT * FROM factions');
  return rows.map(fromRow);
}

export async function saveFaction(db: SqlDatabase, faction: Faction): Promise<void> {
  await db.runAsync(
    `INSERT INTO factions (
      id, name, standing, relationship_state, last_interaction_date, trade_offers_active_json,
      special_flags_json, published_treasury, published_weekly_income
    )
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       standing = excluded.standing,
       relationship_state = excluded.relationship_state,
       last_interaction_date = excluded.last_interaction_date,
       trade_offers_active_json = excluded.trade_offers_active_json,
       special_flags_json = excluded.special_flags_json,
       published_treasury = excluded.published_treasury,
       published_weekly_income = excluded.published_weekly_income`,
    [
      faction.id,
      faction.name,
      faction.standing,
      faction.relationshipState,
      faction.lastInteractionDate,
      JSON.stringify(faction.tradeOffersActive),
      JSON.stringify(faction.specialFlags),
      faction.publishedTreasury,
      faction.publishedWeeklyIncome,
    ]
  );
}
