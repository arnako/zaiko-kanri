import type { InventorySummaryRow } from "@/lib/types";

export function InventoryTable({ items }: { items: InventorySummaryRow[] }) {
  return (
    <div className="bg-white border rounded-lg overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-100 text-gray-500 text-xs">
          <tr>
            <th className="text-left px-3 py-2">分類</th>
            <th className="text-left px-3 py-2">品名</th>
            <th className="text-left px-3 py-2">仕入先</th>
            <th className="text-right px-3 py-2">在庫数量</th>
            <th className="text-right px-3 py-2">直近仕入単価</th>
            <th className="text-right px-3 py-2">在庫金額</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {items.map((item) => {
            const isAlert = item.qty_total <= item.alert_threshold;
            return (
              <tr key={item.item_id} className={isAlert ? "bg-red-50" : undefined}>
                <td className="px-3 py-2 text-xs text-gray-500">
                  {item.category === "material" ? "材料" : "商品"}
                </td>
                <td className="px-3 py-2 font-medium">{item.name}</td>
                <td className="px-3 py-2 text-gray-500">
                  {item.supplier_name ?? "-"}
                </td>
                <td className="px-3 py-2 text-right font-semibold">
                  {item.qty_total}
                  {item.unit}
                  {isAlert && <span className="ml-1 text-red-600 text-xs">⚠</span>}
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
              <td colSpan={6} className="px-3 py-6 text-center text-gray-400">
                品目が登録されていません
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
