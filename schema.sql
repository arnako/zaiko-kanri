-- 在庫管理システム D1スキーマ
-- 既存のGoogleスプレッドシート「アプリ定義_在庫一覧」の構成を踏襲しつつ、
-- 入出庫記録から在庫数量・在庫金額を自動集計できる形に正規化している。

PRAGMA foreign_keys = ON;

-- 仕入先マスタ（元シート: 初回★仕入先登録）
CREATE TABLE IF NOT EXISTS suppliers (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,              -- 仕入先名
  kana          TEXT,                       -- フリガナ
  handles_material INTEGER NOT NULL DEFAULT 0, -- 材料を扱うか (0/1)
  handles_product   INTEGER NOT NULL DEFAULT 0, -- 商品を扱うか (0/1)
  memo          TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 担当者マスタ（ログインは行わず、入出庫記録時に選択するだけの簡易マスタ）
CREATE TABLE IF NOT EXISTS staff_members (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT NOT NULL,
  is_active  INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 品目マスタ（元シート: 在庫【材料】在庫【商品】の品名行に相当）
-- category: 'material' | 'product'
CREATE TABLE IF NOT EXISTS items (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  category        TEXT NOT NULL CHECK (category IN ('material', 'product')),
  name            TEXT NOT NULL,
  unit            TEXT NOT NULL,             -- 個・袋・箱・本 など
  default_supplier_id INTEGER REFERENCES suppliers(id),
  last_unit_price INTEGER NOT NULL DEFAULT 0, -- 直近仕入単価（税込・円）
  alert_threshold INTEGER NOT NULL DEFAULT 0, -- この数量以下でアラート対象（未開封+使用中の合計数）
  is_active       INTEGER NOT NULL DEFAULT 1,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (category, name)
);

-- 入出庫記録（元シート: 入出庫記録）
-- direction: 'in'(入庫) | 'out'(出庫)
-- status: 未開封(sealed) / 使用中(open) の数量区分。出庫は基本 sealed から減算し、
--         「開封（sealed→openへの振替）」は quantity_sealed_delta / quantity_open_delta の両方を使う特殊行として扱う。
CREATE TABLE IF NOT EXISTS stock_transactions (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  occurred_on   TEXT NOT NULL,              -- 日付 (YYYY-MM-DD)
  direction     TEXT NOT NULL CHECK (direction IN ('in', 'out', 'adjust')),
  item_id       INTEGER NOT NULL REFERENCES items(id),
  supplier_id   INTEGER REFERENCES suppliers(id),
  unit_price    INTEGER NOT NULL DEFAULT 0, -- 入庫単価(税込)。出庫行では0でも可
  qty_sealed_delta INTEGER NOT NULL DEFAULT 0, -- 未開封数量の増減（出庫はマイナス）
  qty_open_delta   INTEGER NOT NULL DEFAULT 0, -- 使用中数量の増減
  staff_id      INTEGER REFERENCES staff_members(id), -- 担当者
  note          TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_stock_tx_item ON stock_transactions(item_id);
CREATE INDEX IF NOT EXISTS idx_stock_tx_date ON stock_transactions(occurred_on);

-- 在庫サマリ（在庫【材料】【商品】の自動集計ビュー）
-- 合計金額は元シートと同じロジック: 単価 × (未開封数量 + 使用中数量) の切り捨て
CREATE VIEW IF NOT EXISTS inventory_summary AS
SELECT
  i.id              AS item_id,
  i.category,
  i.name,
  i.unit,
  i.last_unit_price,
  i.alert_threshold,
  s.name            AS supplier_name,
  COALESCE(SUM(t.qty_sealed_delta), 0) AS qty_sealed,
  COALESCE(SUM(t.qty_open_delta), 0)   AS qty_open,
  COALESCE(SUM(t.qty_sealed_delta), 0) + COALESCE(SUM(t.qty_open_delta), 0) AS qty_total,
  CAST(i.last_unit_price *
    (COALESCE(SUM(t.qty_sealed_delta), 0) + COALESCE(SUM(t.qty_open_delta), 0))
    AS INTEGER) AS total_value
FROM items i
LEFT JOIN stock_transactions t ON t.item_id = i.id
LEFT JOIN suppliers s ON s.id = i.default_supplier_id
WHERE i.is_active = 1
GROUP BY i.id;

-- 初期データ例（仕入先）
INSERT INTO suppliers (name, kana, handles_material, handles_product) VALUES
  ('RITA', 'リタ', 1, 1),
  ('Foula store', 'フーラストア', 1, 1),
  ('ASLY', 'アズリー', 1, 0),
  ('はまざき', 'ハマザキ', 1, 1),
  ('マリーラッシュ', 'マリーラッシュ', 0, 1),
  ('HANAMORI', 'ハナモリ', 0, 1)
ON CONFLICT DO NOTHING;
