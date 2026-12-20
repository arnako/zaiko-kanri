import { getDb } from "@/lib/db";
import type { InventorySummaryRow } from "@/lib/types";
import Link from "next/link";
import { InventoryTable } from "@/components/InventoryTable";

export const dynamic = "force-dynamic";

async function getInventory(category?: string) {
  const db = await getDb();
  let query = "SELECT * FROM inventory_summary WHERE 1=1";
  const binds: unknown[] = [];
  if (category === "material" || category === "product") {
    query += " AND category = ?";
    binds.push(category);
  }
  query += " ORDER BY category, name";
  const { results } = await db
    .prepare(query)
    .bind(...binds)
    .all<InventorySummaryRow>();
  return results ?? [];
}

const TABS: { value: string; label: string }[] = [
  { value: "", label: "すべて" },
  { value: "material", label: "材料" },
  { value: "product", label: "商品" },
];

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  const items = await getInventory(category);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-ink">在庫一覧</h1>
        <div className="flex gap-2">
          <Link
            href="/transactions/in"
            className="text-sm bg-accent hover:bg-accent-strong text-white px-4 py-2 rounded-md shadow-soft"
          >
            入庫
          </Link>
          <Link
            href="/transactions/out"
            className="text-sm bg-accent hover:bg-accent-strong text-white px-4 py-2 rounded-md shadow-soft"
          >
            出庫
          </Link>
        </div>
      </div>

      <div className="flex gap-2 text-sm">
        {TABS.map((tab) => (
          <Link
            key={tab.value}
            href={tab.value ? `/inventory?category=${tab.value}` : "/inventory"}
            className={`px-3 py-1.5 rounded-md border border-border ${
              (category ?? "") === tab.value
                ? "bg-accent text-white border-accent"
                : "bg-surface text-muted"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      <InventoryTable items={items} />
    </div>
  );
}
