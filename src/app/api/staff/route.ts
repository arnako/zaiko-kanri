import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { StaffMember } from "@/lib/types";


// 担当者マスタ（ログイン機能はなし。入出庫記録時に選択するための簡易リスト）
export async function GET() {
  const db = await getDb();
  const { results } = await db
    .prepare("SELECT * FROM staff_members WHERE is_active = 1 ORDER BY id")
    .all<StaffMember>();
  return NextResponse.json({ staff: results });
}

export async function POST(req: Request) {
  const db = await getDb();
  const body = await req.json<{ name: string }>();
  if (!body.name) {
    return NextResponse.json({ error: "担当者名は必須です" }, { status: 400 });
  }
  const result = await db
    .prepare("INSERT INTO staff_members (name) VALUES (?)")
    .bind(body.name)
    .run();
  return NextResponse.json({ id: result.meta.last_row_id }, { status: 201 });
}
