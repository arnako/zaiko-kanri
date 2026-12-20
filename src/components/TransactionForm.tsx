"use client";

import { useEffect, useState } from "react";
import type { Item, Supplier, StaffMember, TxDirection } from "@/lib/types";

type TxRow = {
  id: number;
  occurred_on: string;
  direction: TxDirection;
  item_name: string;
  category: string;
  unit: string;
  supplier_name: string | null;
  staff_name: string | null;
  unit_price: number | null;
  quantity: number;
  note: string | null;
};

const todayStr = () => new Date().toISOString().slice(0, 10);

export function TransactionForm({ direction }: { direction: TxDirection }) {
  const [items, setItems] = useState<Item[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [recent, setRecent] = useState<TxRow[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const [form, setForm] = useState({
    occurred_on: todayStr(),
    item_id: "",
    supplier_id: "",
    unit_price: "",
    quantity: "",
    staff_id: "",
    note: "",
  });

  async function loadAll() {
    const [itemsRes, suppliersRes, staffRes, txRes] = await Promise.all([
      fetch("/api/items").then((r) => r.json() as Promise<{ items: Item[] }>),
      fetch("/api/suppliers").then(
        (r) => r.json() as Promise<{ suppliers: Supplier[] }>
      ),
      fetch("/api/staff").then(
        (r) => r.json() as Promise<{ staff: StaffMember[] }>
      ),
      fetch("/api/transactions?limit=50").then(
        (r) => r.json() as Promise<{ transactions: TxRow[] }>
      ),
    ]);
    setItems(itemsRes.items ?? []);
    setSuppliers(suppliersRes.suppliers ?? []);
    setStaff(staffRes.staff ?? []);
    setRecent((txRes.transactions ?? []).filter((t) => t.direction === direction));
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);
    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          occurred_on: form.occurred_on,
          direction,
          item_id: Number(form.item_id),
          supplier_id: form.supplier_id ? Number(form.supplier_id) : undefined,
          unit_price:
            direction === "in" && form.unit_price
              ? Number(form.unit_price)
              : undefined,
          quantity: Number(form.quantity),
          staff_id: form.staff_id ? Number(form.staff_id) : undefined,
          note: form.note || undefined,
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err.error ?? "登録に失敗しました");
      }
      setMessage("登録しました");
      setForm((f) => ({ ...f, quantity: "", note: "", unit_price: "" }));
      await loadAll();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "エラーが発生しました");
    } finally {
      setSubmitting(false);
    }
  }

  const title = direction === "in" ? "入庫" : "出庫";

  return (
    <div className="space-y-8">
      <h1 className="text-xl font-bold text-ink">【{title}】記録</h1>

      <form
        onSubmit={handleSubmit}
        className="bg-surface border border-border rounded-lg p-4 grid grid-cols-2 sm:grid-cols-3 gap-4 shadow-soft"
      >
        <label className="text-sm flex flex-col gap-1 text-ink">
          日付
          <input
            type="date"
            required
            value={form.occurred_on}
            onChange={(e) => setForm({ ...form, occurred_on: e.target.value })}
            className="border border-border rounded px-2 py-1.5 bg-base text-ink"
          />
        </label>

        <label className="text-sm flex flex-col gap-1 text-ink">
          {title}
          <input
            disabled
            value={title}
            className="border border-border rounded px-2 py-1.5 bg-border/40 text-muted"
          />
        </label>

        <label className="text-sm flex flex-col gap-1 text-ink">
          品名
          <select
            required
            value={form.item_id}
            onChange={(e) => setForm({ ...form, item_id: e.target.value })}
            className="border border-border rounded px-2 py-1.5 bg-base text-ink"
          >
            <option value="">選択してください</option>
            {items.map((item) => (
              <option key={item.id} value={item.id}>
                [{item.category === "material" ? "材料" : "商品"}] {item.name}
              </option>
            ))}
          </select>
        </label>

        <label className="text-sm flex flex-col gap-1 text-ink">
          仕入先
          <select
            value={form.supplier_id}
            onChange={(e) => setForm({ ...form, supplier_id: e.target.value })}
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

        {direction === "in" && (
          <label className="text-sm flex flex-col gap-1 text-ink">
            金額（税込単価）
            <input
              type="number"
              required
              value={form.unit_price}
              onChange={(e) => setForm({ ...form, unit_price: e.target.value })}
              className="border border-border rounded px-2 py-1.5 bg-base text-ink"
            />
          </label>
        )}

        <label className="text-sm flex flex-col gap-1 text-ink">
          数量
          <input
            type="number"
            min={1}
            required
            value={form.quantity}
            onChange={(e) => setForm({ ...form, quantity: e.target.value })}
            className="border border-border rounded px-2 py-1.5 bg-base text-ink"
          />
        </label>

        <label className="text-sm flex flex-col gap-1 text-ink">
          更新者
          <select
            value={form.staff_id}
            onChange={(e) => setForm({ ...form, staff_id: e.target.value })}
            className="border border-border rounded px-2 py-1.5 bg-base text-ink"
          >
            <option value="">選択してください</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>

        <label className="text-sm flex flex-col gap-1 col-span-2 sm:col-span-3 text-ink">
          メモ
          <input
            type="text"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            className="border border-border rounded px-2 py-1.5 bg-base text-ink"
          />
        </label>

        <div className="col-span-2 sm:col-span-3 flex items-center gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="bg-accent hover:bg-accent-strong text-white px-4 py-2 rounded-md text-sm disabled:opacity-50 shadow-soft"
          >
            {submitting ? "登録中…" : "記録する"}
          </button>
          {message && <span className="text-sm text-muted">{message}</span>}
        </div>
      </form>

      <section>
        <h2 className="font-semibold mb-2 text-ink">直近の{title}記録</h2>
        <div className="bg-surface border border-border rounded-lg overflow-hidden shadow-soft">
          <table className="w-full text-sm">
            <thead className="bg-border/40 text-muted text-xs">
              <tr>
                <th className="text-left px-3 py-2">日付</th>
                <th className="text-left px-3 py-2">品名</th>
                <th className="text-left px-3 py-2">仕入先</th>
                {direction === "in" && (
                  <th className="text-right px-3 py-2">金額</th>
                )}
                <th className="text-right px-3 py-2">数量</th>
                <th className="text-left px-3 py-2">更新者</th>
                <th className="text-left px-3 py-2">メモ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {recent.map((tx) => (
                <tr key={tx.id}>
                  <td className="px-3 py-2 text-ink">{tx.occurred_on}</td>
                  <td className="px-3 py-2 text-ink">{tx.item_name}</td>
                  <td className="px-3 py-2 text-muted">
                    {tx.supplier_name ?? "-"}
                  </td>
                  {direction === "in" && (
                    <td className="px-3 py-2 text-right text-ink">
                      {tx.unit_price != null
                        ? `¥${tx.unit_price.toLocaleString()}`
                        : "-"}
                    </td>
                  )}
                  <td className="px-3 py-2 text-right text-ink">
                    {tx.quantity}
                    {tx.unit}
                  </td>
                  <td className="px-3 py-2 text-muted">
                    {tx.staff_name ?? "-"}
                  </td>
                  <td className="px-3 py-2 text-muted">{tx.note ?? ""}</td>
                </tr>
              ))}
              {recent.length === 0 && (
                <tr>
                  <td
                    colSpan={direction === "in" ? 7 : 6}
                    className="px-3 py-6 text-center text-muted"
                  >
                    記録がありません
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
