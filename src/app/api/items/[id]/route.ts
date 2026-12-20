import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

// 品目の更新（品目マスタの編集）
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = await getDb();
  const body = await req.json<{
    category: "material" | "product";
    name: string;
    unit: string;
    default_supplier_id?: number | null;
    alert_threshold?: number;
  }>();

  if (!body.category || !body.name || !body.unit) {
    return NextResponse.json(
      { error: "category, name, unit は必須です" },
      { status: 400 }
    );
  }

  await db
    .prepare(
      `UPDATE items
       SET category = ?, name = ?, unit = ?, default_supplier_id = ?, alert_threshold = ?
       WHERE id = ?`
    )
    .bind(
      body.category,
      body.name,
      body.unit,
      body.default_supplier_id ?? null,
      body.alert_threshold ?? 0,
      id
    )
    .run();

  return NextResponse.json({ ok: true });
}

// 品目の削除（取引履歴がある場合は非表示化のみ行う＝論理削除）
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = await getDb();

  const { results } = await db
    .prepare("SELECT COUNT(*) as cnt FROM stock_transactions WHERE item_id = ?")
    .bind(id)
    .all<{ cnt: number }>();
  const hasTransactions = (results?.[0]?.cnt ?? 0) > 0;

  if (hasTransactions) {
    // 入出庫記録が存在する場合は物理削除せず無効化する（一覧・選択肢から非表示）
    await db
      .prepare("UPDATE items SET is_active = 0 WHERE id = ?")
      .bind(id)
      .run();
    return NextResponse.json({ ok: true, deactivated: true });
  }

  await db.prepare("DELETE FROM items WHERE id = ?").bind(id).run();
  return NextResponse.json({ ok: true, deactivated: false });
}
