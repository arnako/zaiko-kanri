import { getDb } from "@/lib/db";
import type { InventorySummaryRow } from "@/lib/types";
import Link from "next/link";
import { InventoryTable } from "@/components/InventoryTable";

export const dynamic = "force-dynamic";

async function getInventory(): Promise<InventorySummaryRow[]> {
  const db = await getDb();
  const { results } = await db
    .prepare("SELECT * FROM inventory_summary ORDER BY category, name")
    .all<InventorySummaryRow>();
  return results ?? [];
}

const MENU = [
  {
    href: "/transactions/in",
    label: "入庫",
    desc: "仕入れた材料・商品を登録",
    color: "bg-emerald-600 hover:bg-emerald-700",
  },
  {
    href: "/transactions/out",
    label: "出庫",
    desc: "使用・販売した分を登録",
    color: "bg-amber-600 hover:bg-amber-700",
  },
  {
    href: "/inventory",
    label: "在庫一覧",
    desc: "品目ごとの在庫を詳しく見る",
    color: "bg-gray-900 hover:bg-gray-800",
  },
];

export default async function TopPage() {
  const items = await getInventory();
  const alerts = items.filter((i) => i.qty_total <= i.alert_threshold);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {MENU.map((m) => (
          <Link
            key={m.href}
            href={m.href}
            className={`${m.color} text-white rounded-xl p-6 flex flex-col gap-1 transition-colors`}
          >
            <span className="text-2xl font-bold">【{m.label}】</span>
            <span className="text-sm opacity-90">{m.desc}</span>
          </Link>
        ))}
      </div>

      {alerts.length > 0 && (
        <div className="text-sm text-red-600 font-medium">
          ⚠ 在庫僅少の品目が{alerts.length}件あります
        </div>
      )}

      <div>
        <h1 className="text-lg font-bold mb-2">現在の在庫一覧</h1>
        <InventoryTable items={items} />
      </div>
    </div>
  );
}
