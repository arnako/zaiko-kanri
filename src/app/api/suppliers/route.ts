import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { Supplier } from "@/lib/types";


export async function GET() {
  const db = await getDb();
  const { results } = await db
    .prepare("SELECT * FROM suppliers ORDER BY name")
    .all<Supplier>();
  return NextResponse.json({ suppliers: results });
}

export async function POST(req: Request) {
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

  const result = await db
    .prepare(
      `INSERT INTO suppliers (name, kana, handles_material, handles_product, memo)
       VALUES (?, ?, ?, ?, ?)`
    )
    .bind(
      body.name,
      body.kana ?? null,
      body.handles_material ? 1 : 0,
      body.handles_product ? 1 : 0,
      body.memo ?? null
    )
    .run();

  return NextResponse.json({ id: result.meta.last_row_id }, { status: 201 });
}
