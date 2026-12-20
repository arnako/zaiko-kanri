-- 在庫管理システム D1スキーマ
-- 在庫評価は「最終仕入原価法」（直近の仕入単価で在庫を評価する方法）を採用。
-- 入出庫記録を登録するだけで在庫数・在庫金額（最終仕入原価 × 数量）を自動集計する。

PRAGMA foreign_keys = ON;

DROP VIEW IF EXISTS inventory_summary;
DROP TABLE IF EXISTS stock_transactions;
DROP TABLE IF EXISTS items;
DROP TABLE IF EXISTS staff_members;
DROP TABLE IF EXISTS suppliers;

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

-- 担当者（更新者）マスタ（ログインは行わず、入出庫記録時に選択するだけの簡易マスタ）
CREATE TABLE IF NOT EXISTS staff_members (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT NOT NULL,
  is_active  INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 品目マスタ（元シート: 在庫【材料】在庫【商品】の品名行に相当）
-- category: 'material' | 'product'
-- last_unit_price: 最終仕入原価法で使う「直近の仕入単価」。入庫のたびに更新される。
CREATE TABLE IF NOT EXISTS items (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  category        TEXT NOT NULL CHECK (category IN ('material', 'product')),
  name            TEXT NOT NULL,
  unit            TEXT NOT NULL,             -- 個・袋・箱・本 など
  default_supplier_id INTEGER REFERENCES suppliers(id),
  last_unit_price INTEGER NOT NULL DEFAULT 0, -- 直近仕入単価（税込・円）＝最終仕入原価
  alert_threshold INTEGER NOT NULL DEFAULT 0, -- この数量以下でアラート対象
  is_active       INTEGER NOT NULL DEFAULT 1,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (category, name)
);

-- 入出庫記録（元シート: 入出庫記録）
-- direction: 'in'(入庫) | 'out'(出庫)
-- qty_delta: 入庫は+、出庫は-。在庫数は SUM(qty_delta) で求める。
CREATE TABLE IF NOT EXISTS stock_transactions (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  occurred_on   TEXT NOT NULL,              -- 日付 (YYYY-MM-DD)
  direction     TEXT NOT NULL CHECK (direction IN ('in', 'out')),
  item_id       INTEGER NOT NULL REFERENCES items(id),
  supplier_id   INTEGER REFERENCES suppliers(id),
  unit_price    INTEGER,                    -- 入庫時の金額（税込・単価）。出庫では未使用
  quantity      INTEGER NOT NULL,           -- 入力された数量（正の値）
  qty_delta     INTEGER NOT NULL,           -- 在庫集計用の増減（入庫+ / 出庫-）
  staff_id      INTEGER REFERENCES staff_members(id), -- 更新者
  note          TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_stock_tx_item ON stock_transactions(item_id);
CREATE INDEX IF NOT EXISTS idx_stock_tx_date ON stock_transactions(occurred_on);

-- 在庫サマリ（在庫一覧画面用の自動集計ビュー）
-- 在庫金額 = 直近仕入単価（最終仕入原価）× 現在庫数量 … 最終仕入原価法
CREATE VIEW IF NOT EXISTS inventory_summary AS
SELECT
  i.id              AS item_id,
  i.category,
  i.name,
  i.unit,
  i.last_unit_price,
  i.alert_threshold,
  s.name            AS supplier_name,
  COALESCE(SUM(t.qty_delta), 0) AS qty_total,
  CAST(i.last_unit_price * COALESCE(SUM(t.qty_delta), 0) AS INTEGER) AS total_value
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
