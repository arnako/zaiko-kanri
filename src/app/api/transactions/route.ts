import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { StockTransaction } from "@/lib/types";


// GET /api/transactions?item_id=1&limit=50  最新の入出庫記録一覧
export async function GET(req: Request) {
  const db = await getDb();
  const { searchParams } = new URL(req.url);
  const itemId = searchParams.get("item_id");
  const limit = Number(searchParams.get("limit") ?? 50);

  let query = `
    SELECT t.*, i.name AS item_name, i.category, s.name AS supplier_name, st.name AS staff_name
    FROM stock_transactions t
    JOIN items i ON i.id = t.item_id
    LEFT JOIN suppliers s ON s.id = t.supplier_id
    LEFT JOIN staff_members st ON st.id = t.staff_id
    WHERE 1=1
  `;
  const binds: unknown[] = [];
  if (itemId) {
    query += " AND t.item_id = ?";
    binds.push(Number(itemId));
  }
  query += " ORDER BY t.occurred_on DESC, t.id DESC LIMIT ?";
  binds.push(limit);

  const { results } = await db.prepare(query).bind(...binds).all();
  return NextResponse.json({ transactions: results });
}

// POST /api/transactions  入庫・出庫を1件記録する。
// 入庫(direction="in")の場合、未開封数量を増やし、品目マスタの直近仕入単価も更新する。
// 出庫(direction="out")の場合、未開封→使用中への「開封」またはそのまま消費として扱う。
//   - mode="consume_open": 使用中を減らす（使い切り）
//   - mode="open_seal"   : 未開封を減らし使用中を増やす（開封処理）
//   省略時は未開封を直接減らす（単純出庫）。
export async function POST(req: Request) {
  const db = await getDb();
  const body = await req.json<{
    occurred_on: string;
    direction: "in" | "out" | "adjust";
    item_id: number;
    supplier_id?: number;
    unit_price?: number;
    quantity: number;
    mode?: "consume_open" | "open_seal";
    staff_id?: number;
    note?: string;
  }>();

  const { occurred_on, direction, item_id, quantity } = body;
  if (!occurred_on || !direction || !item_id || !quantity) {
    return NextResponse.json(
      { error: "occurred_on, direction, item_id, quantity は必須です" },
      { status: 400 }
    );
  }

  let qtySealedDelta = 0;
  let qtyOpenDelta = 0;

  if (direction === "in") {
    qtySealedDelta = quantity;
  } else if (direction === "out") {
    if (body.mode === "consume_open") {
      qtyOpenDelta = -quantity;
    } else if (body.mode === "open_seal") {
      qtySealedDelta = -quantity;
      qtyOpenDelta = quantity;
    } else {
      qtySealedDelta = -quantity;
    }
  } else {
    // adjust: 棚卸しなどによる手動補正。quantityはプラスマイナスどちらも可。
    qtySealedDelta = quantity;
  }

  const result = await db
    .prepare(
      `INSERT INTO stock_transactions
        (occurred_on, direction, item_id, supplier_id, unit_price, qty_sealed_delta, qty_open_delta, staff_id, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      occurred_on,
      direction,
      item_id,
      body.supplier_id ?? null,
      body.unit_price ?? 0,
      qtySealedDelta,
      qtyOpenDelta,
      body.staff_id ?? null,
      body.note ?? null
    )
    .run();

  // 入庫時は直近仕入単価を品目マスタに反映する
  if (direction === "in" && body.unit_price) {
    await db
      .prepare("UPDATE items SET last_unit_price = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(body.unit_price, item_id)
      .run();
  }

  return NextResponse.json(
    { id: result.meta.last_row_id } satisfies Partial<StockTransaction>,
    { status: 201 }
  );
}
