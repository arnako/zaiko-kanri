export type ItemCategory = "material" | "product";
export type TxDirection = "in" | "out" | "adjust";

export interface Supplier {
  id: number;
  name: string;
  kana: string | null;
  handles_material: number;
  handles_product: number;
  memo: string | null;
}

export interface StaffMember {
  id: number;
  name: string;
  is_active: number;
}

export interface Item {
  id: number;
  category: ItemCategory;
  name: string;
  unit: string;
  default_supplier_id: number | null;
  last_unit_price: number;
  alert_threshold: number;
  is_active: number;
}

export interface InventorySummaryRow {
  item_id: number;
  category: ItemCategory;
  name: string;
  unit: string;
  last_unit_price: number;
  alert_threshold: number;
  supplier_name: string | null;
  qty_sealed: number;
  qty_open: number;
  qty_total: number;
  total_value: number;
}

export interface StockTransaction {
  id: number;
  occurred_on: string;
  direction: TxDirection;
  item_id: number;
  supplier_id: number | null;
  unit_price: number;
  qty_sealed_delta: number;
  qty_open_delta: number;
  staff_id: number | null;
  note: string | null;
}
