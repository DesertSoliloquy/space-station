import type { SqlDatabase } from '../sqlite/types';
import type { MineralMarket, MineralPricePoint } from '../../types';

interface MineralMarketRow {
  mineral_type: string;
  current_price: number;
  price_history_json: string;
}

function fromRow(row: MineralMarketRow): MineralMarket {
  return {
    mineralType: row.mineral_type as MineralMarket['mineralType'],
    currentPrice: row.current_price,
    priceHistory: JSON.parse(row.price_history_json) as MineralPricePoint[],
  };
}

export async function getAllMineralMarkets(db: SqlDatabase): Promise<MineralMarket[]> {
  const rows = await db.getAllAsync<MineralMarketRow>('SELECT * FROM mineral_market');
  return rows.map(fromRow);
}

export async function saveMineralMarket(db: SqlDatabase, market: MineralMarket): Promise<void> {
  await db.runAsync(
    `INSERT INTO mineral_market (mineral_type, current_price, price_history_json)
     VALUES (?, ?, ?)
     ON CONFLICT(mineral_type) DO UPDATE SET
       current_price = excluded.current_price,
       price_history_json = excluded.price_history_json`,
    [market.mineralType, market.currentPrice, JSON.stringify(market.priceHistory)]
  );
}
