import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

// 担当者の削除（入出庫記録から参照されている場合は削除せずエラーを返す）
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = await getDb();

  const { results } = await db
    .prepare("SELECT COUNT(*) as cnt FROM stock_transactions WHERE staff_id = ?")
    .bind(id)
    .all<{ cnt: number }>();
  const txCount = results?.[0]?.cnt ?? 0;

  if (txCount > 0) {
    return NextResponse.json(
      {
        error:
          "この担当者は入出庫記録から参照されているため削除できません。",
      },
      { status: 409 }
    );
  }

  await db.prepare("DELETE FROM staff_members WHERE id = ?").bind(id).run();
  return NextResponse.json({ ok: true });
}
