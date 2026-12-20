"use client";

import { useEffect, useState } from "react";
import type { Item, ItemCategory, Supplier } from "@/lib/types";

export default function ItemsPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const [form, setForm] = useState({
    category: "material" as ItemCategory,
    name: "",
    unit: "",
    default_supplier_id: "",
    alert_threshold: "",
  });

  async function load() {
    const [itemsRes, suppliersRes] = await Promise.all([
      fetch("/api/items").then((r) => r.json() as Promise<{ items: Item[] }>),
      fetch("/api/suppliers").then(
        (r) => r.json() as Promise<{ suppliers: Supplier[] }>
      ),
    ]);
    setItems(itemsRes.items ?? []);
    setSuppliers(suppliersRes.suppliers ?? []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);
    try {
      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: form.category,
          name: form.name,
          unit: form.unit,
          default_supplier_id: form.default_supplier_id
            ? Number(form.default_supplier_id)
            : undefined,
          alert_threshold: form.alert_threshold
            ? Number(form.alert_threshold)
            : 0,
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err.error ?? "登録に失敗しました");
      }
      setMessage("登録しました");
      setForm({
        category: form.category,
        name: "",
        unit: "",
        default_supplier_id: "",
        alert_threshold: "",
      });
      await load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "エラーが発生しました");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      <h1 className="text-xl font-bold text-ink">品目マスタ</h1>
      <p className="text-sm text-muted">
        入出庫記録や在庫一覧で使う「材料・商品」の品目を登録します。アラートのしきい値（この数量以下で在庫僅少として表示）も設定できます。
      </p>

      <form
        onSubmit={handleSubmit}
        className="bg-surface border border-border rounded-lg p-4 grid grid-cols-2 sm:grid-cols-5 gap-4 shadow-soft"
      >
        <label className="text-sm flex flex-col gap-1 text-ink">
          分類
          <select
            value={form.category}
            onChange={(e) =>
              setForm({ ...form, category: e.target.value as ItemCategory })
            }
            className="border border-border rounded px-2 py-1.5 bg-base text-ink"
          >
            <option value="material">材料</option>
            <option value="product">商品</option>
          </select>
        </label>

        <label className="text-sm flex flex-col gap-1 text-ink">
          品名
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="border border-border rounded px-2 py-1.5 bg-base text-ink"
          />
        </label>

        <label className="text-sm flex flex-col gap-1 text-ink">
          単位
          <input
            required
            placeholder="個・袋・箱・本 など"
            value={form.unit}
            onChange={(e) => setForm({ ...form, unit: e.target.value })}
            className="border border-border rounded px-2 py-1.5 bg-base text-ink"
          />
        </label>

        <label className="text-sm flex flex-col gap-1 text-ink">
          主な仕入先
          <select
            value={form.default_supplier_id}
            onChange={(e) =>
              setForm({ ...form, default_supplier_id: e.target.value })
            }
            className="border border-border rounded px-2 py-1.5 bg-base text-ink"
          >
            <option value="">選択してください</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>

        <label className="text-sm flex flex-col gap-1 text-ink">
          アラート閾値
          <input
            type="number"
            min={0}
            placeholder="0"
            value={form.alert_threshold}
            onChange={(e) =>
              setForm({ ...form, alert_threshold: e.target.value })
            }
            className="border border-border rounded px-2 py-1.5 bg-base text-ink"
          />
        </label>

        <div className="col-span-2 sm:col-span-5 flex items-center gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="bg-accent hover:bg-accent-strong text-white px-4 py-2 rounded-md text-sm disabled:opacity-50 shadow-soft"
          >
            {submitting ? "登録中…" : "品目を追加する"}
          </button>
          {message && <span className="text-sm text-muted">{message}</span>}
        </div>
      </form>

      <div className="bg-surface border border-border rounded-lg overflow-hidden shadow-soft">
        <table className="w-full text-sm">
          <thead className="bg-border/40 text-muted text-xs">
            <tr>
              <th className="text-left px-3 py-2">分類</th>
              <th className="text-left px-3 py-2">品名</th>
              <th className="text-left px-3 py-2">単位</th>
              <th className="text-left px-3 py-2">主な仕入先</th>
              <th className="text-right px-3 py-2">直近仕入単価</th>
              <th className="text-right px-3 py-2">アラート閾値</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.map((item) => (
              <tr key={item.id}>
                <td className="px-3 py-2 text-xs text-muted">
                  {item.category === "material" ? "材料" : "商品"}
                </td>
                <td className="px-3 py-2 font-medium text-ink">{item.name}</td>
                <td className="px-3 py-2 text-ink">{item.unit}</td>
                <td className="px-3 py-2 text-muted">
                  {suppliers.find((s) => s.id === item.default_supplier_id)
                    ?.name ?? "-"}
                </td>
                <td className="px-3 py-2 text-right text-ink">
                  ¥{item.last_unit_price.toLocaleString()}
                </td>
                <td className="px-3 py-2 text-right text-ink">
                  {item.alert_threshold}
                  {item.unit}
                </td>
              </tr>
            ))}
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
    </div>
  );
}
