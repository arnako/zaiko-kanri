import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { Item } from "@/lib/types";


// GET /api/items?category=material|product  品目マスタ一覧
export async function GET(req: Request) {
  const db = await getDb();
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");

  let query = "SELECT * FROM items WHERE is_active = 1";
  const binds: unknown[] = [];
  if (category === "material" || category === "product") {
    query += " AND category = ?";
    binds.push(category);
  }
  query += " ORDER BY name";

  const { results } = await db
    .prepare(query)
    .bind(...binds)
    .all<Item>();
  return NextResponse.json({ items: results });
}

// 新規品目の登録（例: 新しい材料・商品をマスタに追加）
export async function POST(req: Request) {
  const db = await getDb();
  const body = await req.json<{
    category: "material" | "product";
    name: string;
    unit: string;
    default_supplier_id?: number;
    last_unit_price?: number;
    alert_threshold?: number;
  }>();

  if (!body.category || !body.name || !body.unit) {
    return NextResponse.json(
      { error: "category, name, unit は必須です" },
      { status: 400 }
    );
  }

  const result = await db
    .prepare(
      `INSERT INTO items (category, name, unit, default_supplier_id, last_unit_price, alert_threshold)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .bind(
      body.category,
      body.name,
      body.unit,
      body.default_supplier_id ?? null,
      body.last_unit_price ?? 0,
      body.alert_threshold ?? 0
    )
    .run();

  return NextResponse.json({ id: result.meta.last_row_id }, { status: 201 });
}
