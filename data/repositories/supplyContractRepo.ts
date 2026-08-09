import type { SqlDatabase } from '../sqlite/types';
import type { SupplyContract } from '../../types';

interface SupplyContractRow {
  id: string;
  source: string;
  good_type: string;
  quality: number;
  price_modifier: number;
  defect_risk: number | null;
}

function fromRow(row: SupplyContractRow): SupplyContract {
  return {
    id: row.id,
    source: row.source as SupplyContract['source'],
    goodType: row.good_type,
    quality: row.quality,
    priceModifier: row.price_modifier,
    defectRisk: row.defect_risk,
  };
}

export async function getAllSupplyContracts(db: SqlDatabase): Promise<SupplyContract[]> {
  const rows = await db.getAllAsync<SupplyContractRow>('SELECT * FROM supply_contracts');
  return rows.map(fromRow);
}

export async function saveSupplyContract(db: SqlDatabase, contract: SupplyContract): Promise<void> {
  await db.runAsync(
    `INSERT INTO supply_contracts (id, source, good_type, quality, price_modifier, defect_risk)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       source = excluded.source,
       good_type = excluded.good_type,
       quality = excluded.quality,
       price_modifier = excluded.price_modifier,
       defect_risk = excluded.defect_risk`,
    [contract.id, contract.source, contract.goodType, contract.quality, contract.priceModifier, contract.defectRisk]
  );
}
