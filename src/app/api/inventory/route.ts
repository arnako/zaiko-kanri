import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { InventorySummaryRow } from "@/lib/types";


// GET /api/inventory?category=material|product
// 在庫一覧（自動集計済み）を返す。alert=1 を付けるとアラート対象のみ。
export async function GET(req: Request) {
  const db = await getDb();
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const alertOnly = searchParams.get("alert") === "1";

  let query = "SELECT * FROM inventory_summary WHERE 1=1";
  const binds: unknown[] = [];

  if (category === "material" || category === "product") {
    query += " AND category = ?";
    binds.push(category);
  }
  if (alertOnly) {
    query += " AND qty_total <= alert_threshold";
  }
  query += " ORDER BY category, name";

  const { results } = await db
    .prepare(query)
    .bind(...binds)
    .all<InventorySummaryRow>();

  return NextResponse.json({ items: results });
}
