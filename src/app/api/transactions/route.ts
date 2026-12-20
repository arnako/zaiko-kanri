import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

// GET /api/transactions?item_id=1&limit=50  最新の入出庫記録一覧
export async function GET(req: Request) {
  const db = await getDb();
  const { searchParams } = new URL(req.url);
  const itemId = searchParams.get("item_id");
  const limit = Number(searchParams.get("limit") ?? 50);

  let query = `
    SELECT t.*, i.name AS item_name, i.category, i.unit, s.name AS supplier_name, st.name AS staff_name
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
// 在庫評価は最終仕入原価法: 入庫のたびにitems.last_unit_priceを更新し、
// 在庫金額は常に「直近仕入単価 × 現在庫数量」で計算する（inventory_summaryビュー）。
export async function POST(req: Request) {
  const db = await getDb();
  const body = await req.json<{
    occurred_on: string;
    direction: "in" | "out";
    item_id: number;
    supplier_id?: number;
    unit_price?: number;
    quantity: number;
    staff_id?: number;
    note?: string;
  }>();

  const { occurred_on, direction, item_id, quantity } = body;
  if (!occurred_on || !direction || !item_id || !quantity || quantity <= 0) {
    return NextResponse.json(
      { error: "occurred_on, direction, item_id, quantity(正の数) は必須です" },
      { status: 400 }
    );
  }
  if (direction === "in" && !body.unit_price) {
    return NextResponse.json(
      { error: "入庫の場合は金額（単価）が必須です" },
      { status: 400 }
    );
  }

  const qtyDelta = direction === "in" ? quantity : -quantity;

  const result = await db
    .prepare(
      `INSERT INTO stock_transactions
        (occurred_on, direction, item_id, supplier_id, unit_price, quantity, qty_delta, staff_id, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      occurred_on,
      direction,
      item_id,
      body.supplier_id ?? null,
      direction === "in" ? body.unit_price ?? null : null,
      quantity,
      qtyDelta,
      body.staff_id ?? null,
      body.note ?? null
    )
    .run();

  // 最終仕入原価法: 入庫時は直近仕入単価を品目マスタに反映し、以後の在庫評価に使う
  if (direction === "in" && body.unit_price) {
    await db
      .prepare(
        "UPDATE items SET last_unit_price = ?, updated_at = datetime('now') WHERE id = ?"
      )
      .bind(body.unit_price, item_id)
      .run();
  }

  return NextResponse.json({ id: result.meta.last_row_id }, { status: 201 });
}
