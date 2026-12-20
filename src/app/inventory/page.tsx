import { getDb } from "@/lib/db";
import type { InventorySummaryRow } from "@/lib/types";
import Link from "next/link";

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
        <h1 className="text-xl font-bold">在庫一覧</h1>
        <Link
          href="/transactions"
          className="text-sm bg-gray-900 text-white px-4 py-2 rounded-md"
        >
          入出庫を記録する
        </Link>
      </div>

      <div className="flex gap-2 text-sm">
        {TABS.map((tab) => (
          <Link
            key={tab.value}
            href={tab.value ? `/inventory?category=${tab.value}` : "/inventory"}
            className={`px-3 py-1.5 rounded-md border ${
              (category ?? "") === tab.value
                ? "bg-gray-900 text-white border-gray-900"
                : "bg-white text-gray-600"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      <div className="bg-white border rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-100 text-gray-500 text-xs">
            <tr>
              <th className="text-left px-3 py-2">分類</th>
              <th className="text-left px-3 py-2">品名</th>
              <th className="text-left px-3 py-2">仕入先</th>
              <th className="text-right px-3 py-2">未開封</th>
              <th className="text-right px-3 py-2">使用中</th>
              <th className="text-right px-3 py-2">合計数量</th>
              <th className="text-right px-3 py-2">直近単価</th>
              <th className="text-right px-3 py-2">在庫金額</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {items.map((item) => {
              const isAlert = item.qty_total <= item.alert_threshold;
              return (
                <tr
                  key={item.item_id}
                  className={isAlert ? "bg-red-50" : undefined}
                >
                  <td className="px-3 py-2 text-xs text-gray-500">
                    {item.category === "material" ? "材料" : "商品"}
                  </td>
                  <td className="px-3 py-2 font-medium">{item.name}</td>
                  <td className="px-3 py-2 text-gray-500">
                    {item.supplier_name ?? "-"}
                  </td>
                  <td className="px-3 py-2 text-right">{item.qty_sealed}</td>
                  <td className="px-3 py-2 text-right">{item.qty_open}</td>
                  <td className="px-3 py-2 text-right font-semibold">
                    {item.qty_total}
                    {item.unit}
                    {isAlert && (
                      <span className="ml-1 text-red-600 text-xs">⚠</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-right">
                    ¥{item.last_unit_price.toLocaleString()}
                  </td>
                  <td className="px-3 py-2 text-right">
                    ¥{item.total_value.toLocaleString()}
                  </td>
                </tr>
              );
            })}
            {items.length === 0 && (
              <tr>
                <td colSpan={8} className="px-3 py-6 text-center text-gray-400">
                  品目が登録されていません
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
