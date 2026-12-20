import { getDb } from "@/lib/db";
import type { InventorySummaryRow } from "@/lib/types";
import Link from "next/link";

export const dynamic = "force-dynamic";


async function getAlerts(): Promise<InventorySummaryRow[]> {
  const db = await getDb();
  const { results } = await db
    .prepare(
      "SELECT * FROM inventory_summary WHERE qty_total <= alert_threshold ORDER BY category, name"
    )
    .all<InventorySummaryRow>();
  return results ?? [];
}

async function getTotals() {
  const db = await getDb();
  const { results } = await db
    .prepare(
      "SELECT category, COUNT(*) AS item_count, SUM(total_value) AS total_value FROM inventory_summary GROUP BY category"
    )
    .all<{ category: string; item_count: number; total_value: number }>();
  return results ?? [];
}

export default async function DashboardPage() {
  const [alerts, totals] = await Promise.all([getAlerts(), getTotals()]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-bold mb-1">ダッシュボード</h1>
        <p className="text-sm text-gray-500">
          入出庫記録から在庫数・在庫金額を自動集計して表示します。
        </p>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {totals.map((t) => (
          <div key={t.category} className="bg-white border rounded-lg p-4">
            <div className="text-sm text-gray-500">
              {t.category === "material" ? "材料" : "商品"} 在庫金額
            </div>
            <div className="text-2xl font-bold">
              ¥{(t.total_value ?? 0).toLocaleString()}
            </div>
            <div className="text-xs text-gray-400">
              品目数: {t.item_count}
            </div>
          </div>
        ))}
      </section>

      <section>
        <h2 className="font-semibold mb-2 flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-red-500" />
          在庫僅少アラート（{alerts.length}件）
        </h2>
        {alerts.length === 0 ? (
          <p className="text-sm text-gray-500">
            現在、閾値を下回っている品目はありません。
          </p>
        ) : (
          <div className="bg-white border rounded-lg divide-y">
            {alerts.map((a) => (
              <div
                key={a.item_id}
                className="px-4 py-3 flex items-center justify-between text-sm"
              >
                <div>
                  <span className="inline-block text-xs px-1.5 py-0.5 rounded bg-gray-100 mr-2">
                    {a.category === "material" ? "材料" : "商品"}
                  </span>
                  <span className="font-medium">{a.name}</span>
                  {a.supplier_name && (
                    <span className="text-gray-400 ml-2">
                      ({a.supplier_name})
                    </span>
                  )}
                </div>
                <div className="text-right">
                  <span className="text-red-600 font-semibold">
                    残り{a.qty_total}
                    {a.unit}
                  </span>
                  <span className="text-gray-400 ml-2">
                    （閾値 {a.alert_threshold}
                    {a.unit}）
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="flex gap-3">
        <Link
          href="/transactions"
          className="text-sm bg-gray-900 text-white px-4 py-2 rounded-md"
        >
          入出庫を記録する
        </Link>
        <Link
          href="/inventory"
          className="text-sm border px-4 py-2 rounded-md"
        >
          在庫一覧を見る
        </Link>
      </div>
    </div>
  );
}
