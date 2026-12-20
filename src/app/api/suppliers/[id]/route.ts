import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

// 仕入先の更新
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = await getDb();
  const body = await req.json<{
    name: string;
    kana?: string;
    handles_material?: boolean;
    handles_product?: boolean;
    memo?: string;
  }>();

  if (!body.name) {
    return NextResponse.json({ error: "仕入先名は必須です" }, { status: 400 });
  }

  await db
    .prepare(
      `UPDATE suppliers
       SET name = ?, kana = ?, handles_material = ?, handles_product = ?, memo = ?
       WHERE id = ?`
    )
    .bind(
      body.name,
      body.kana ?? null,
      body.handles_material ? 1 : 0,
      body.handles_product ? 1 : 0,
      body.memo ?? null,
      id
    )
    .run();

  return NextResponse.json({ ok: true });
}

// 仕入先の削除（品目や取引から参照されている場合は削除せずエラーを返す）
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = await getDb();

  const [{ results: itemRows }, { results: txRows }] = await Promise.all([
    db
      .prepare("SELECT COUNT(*) as cnt FROM items WHERE default_supplier_id = ?")
      .bind(id)
      .all<{ cnt: number }>(),
    db
      .prepare("SELECT COUNT(*) as cnt FROM stock_transactions WHERE supplier_id = ?")
      .bind(id)
      .all<{ cnt: number }>(),
  ]);

  const itemCount = itemRows?.[0]?.cnt ?? 0;
  const txCount = txRows?.[0]?.cnt ?? 0;

  if (itemCount > 0 || txCount > 0) {
    return NextResponse.json(
      {
        error:
          "この仕入先は品目または入出庫記録から参照されているため削除できません。先に品目側の仕入先を変更してください。",
      },
      { status: 409 }
    );
  }

  await db.prepare("DELETE FROM suppliers WHERE id = ?").bind(id).run();
  return NextResponse.json({ ok: true });
}
