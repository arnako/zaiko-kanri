import type { InventorySummaryRow } from "@/lib/types";

export function InventoryTable({ items }: { items: InventorySummaryRow[] }) {
  return (
    <div className="bg-surface border border-border rounded-lg overflow-hidden shadow-soft">
      <table className="w-full text-sm">
        <thead className="bg-border/40 text-muted text-xs">
          <tr>
            <th className="text-left px-3 py-2">分類</th>
            <th className="text-left px-3 py-2">品名</th>
            <th className="text-left px-3 py-2">仕入先</th>
            <th className="text-right px-3 py-2">在庫数量</th>
            <th className="text-right px-3 py-2">直近仕入単価</th>
            <th className="text-right px-3 py-2">在庫金額</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {items.map((item) => {
            const isAlert = item.qty_total <= item.alert_threshold;
            return (
              <tr key={item.item_id} className={isAlert ? "bg-warn-surface" : undefined}>
                <td className="px-3 py-2 text-xs text-muted">
                  {item.category === "material" ? "材料" : "商品"}
                </td>
                <td className="px-3 py-2 font-medium text-ink">{item.name}</td>
                <td className="px-3 py-2 text-muted">
                  {item.supplier_name ?? "-"}
                </td>
                <td className="px-3 py-2 text-right font-semibold text-ink">
                  {item.qty_total}
                  {item.unit}
                  {isAlert && <span className="ml-1 text-warn text-xs">⚠</span>}
                </td>
                <td className="px-3 py-2 text-right text-ink">
                  ¥{item.last_unit_price.toLocaleString()}
                </td>
                <td className="px-3 py-2 text-right text-ink">
                  ¥{item.total_value.toLocaleString()}
                </td>
              </tr>
            );
          })}
          {items.length === 0 && (
            <tr>
              <td colSpan={6} className="px-3 py-6 text-center text-muted">
                品目が登録されていません
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
