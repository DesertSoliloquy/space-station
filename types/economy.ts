import type { Currency, GameDate } from './common';

export type BudgetDirection = 'income' | 'expense';

export interface BudgetLedgerEntry {
  id: string;
  date: GameDate;
  category: string;
  amount: Currency;
  direction: BudgetDirection;
  ringId: string | null;
}

export type MineralType =
  | 'gold'
  | 'silver'
  | 'copper'
  | 'nickel'
  | 'zinc'
  | 'aluminum'
  | 'iron'
  | 'rare-earths';

export interface MineralPricePoint {
  date: GameDate;
  price: Currency;
}

export interface MineralMarket {
  mineralType: MineralType;
  currentPrice: Currency;
  priceHistory: MineralPricePoint[];
}

export type SupplySource = 'legitimate' | 'black-market';

export interface SupplyContract {
  id: string;
  source: SupplySource;
  goodType: string;
  quality: number;
  priceModifier: number;
  defectRisk: number | null; // only meaningful for black-market entries
}

export interface MiningIncident {
  id: string;
  triggerDate: GameDate;
  sourceFactionId: string; // ref -> Faction (Martian Colonial Authority)
  craftLost: number;
  craftValueLost: Currency;
  cautionPeriodWeeks: number;
  yieldReductionPercent: number;
  resolvedDate: GameDate | null;
}

export type InventoryItemCategory = 'ship' | 'ring-module' | 'equipment' | 'consumable-durable';

export interface StationInventoryItem {
  id: string;
  category: InventoryItemCategory;
  itemType: string; // matches an equipment slug from the asset manifest
  acquiredDate: GameDate;
  condition: number; // 0.0-1.0
  purchaseCost: Currency; // for the whole row, i.e. unit cost x quantity
  currentSellValue: Currency; // for the whole row, computed each tick
  isListed: boolean;
  notes: string;
  /** How many units this row represents (Phase 6b — stackable consumables
   * like propellant tanks need a real count to draw down, not just
   * presence/absence of a row). Always 1 for one-off durable assets. */
  quantity: number;
}
