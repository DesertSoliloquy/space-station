import type { SqlDatabase } from '../sqlite/types';
import type { StationInventoryItem } from '../../types';

interface StationInventoryRow {
  id: string;
  category: string;
  item_type: string;
  acquired_date: string;
  condition: number;
  purchase_cost: number;
  current_sell_value: number;
  is_listed: number;
  notes: string;
  quantity: number;
}

function fromRow(row: StationInventoryRow): StationInventoryItem {
  return {
    id: row.id,
    category: row.category as StationInventoryItem['category'],
    itemType: row.item_type,
    acquiredDate: row.acquired_date,
    condition: row.condition,
    purchaseCost: row.purchase_cost,
    currentSellValue: row.current_sell_value,
    isListed: row.is_listed === 1,
    notes: row.notes,
    quantity: row.quantity,
  };
}

export async function getAllStationInventoryItems(db: SqlDatabase): Promise<StationInventoryItem[]> {
  const rows = await db.getAllAsync<StationInventoryRow>('SELECT * FROM station_inventory');
  return rows.map(fromRow);
}

export async function saveStationInventoryItem(db: SqlDatabase, item: StationInventoryItem): Promise<void> {
  await db.runAsync(
    `INSERT INTO station_inventory (
      id, category, item_type, acquired_date, condition, purchase_cost, current_sell_value, is_listed, notes, quantity
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      category = excluded.category,
      item_type = excluded.item_type,
      acquired_date = excluded.acquired_date,
      condition = excluded.condition,
      purchase_cost = excluded.purchase_cost,
      current_sell_value = excluded.current_sell_value,
      is_listed = excluded.is_listed,
      notes = excluded.notes,
      quantity = excluded.quantity`,
    [
      item.id,
      item.category,
      item.itemType,
      item.acquiredDate,
      item.condition,
      item.purchaseCost,
      item.currentSellValue,
      item.isListed ? 1 : 0,
      item.notes,
      item.quantity,
    ]
  );
}
