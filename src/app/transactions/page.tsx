"use client";

import { useEffect, useState } from "react";
import type { Item, Supplier, StaffMember } from "@/lib/types";

type TxRow = {
  id: number;
  occurred_on: string;
  direction: "in" | "out" | "adjust";
  item_name: string;
  category: string;
  supplier_name: string | null;
  staff_name: string | null;
  qty_sealed_delta: number;
  qty_open_delta: number;
  unit_price: number;
  note: string | null;
};

const todayStr = () => new Date().toISOString().slice(0, 10);

export default function TransactionsPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [recent, setRecent] = useState<TxRow[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const [form, setForm] = useState({
    occurred_on: todayStr(),
    direction: "in" as "in" | "out",
    item_id: "",
    supplier_id: "",
    unit_price: "",
    quantity: "",
    mode: "simple" as "simple" | "consume_open" | "open_seal",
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
      fetch("/api/transactions?limit=30").then(
        (r) => r.json() as Promise<{ transactions: TxRow[] }>
      ),
    ]);
    setItems(itemsRes.items ?? []);
    setSuppliers(suppliersRes.suppliers ?? []);
    setStaff(staffRes.staff ?? []);
    setRecent(txRes.transactions ?? []);
  }

  useEffect(() => {
    loadAll();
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
          direction: form.direction,
          item_id: Number(form.item_id),
          supplier_id: form.supplier_id ? Number(form.supplier_id) : undefined,
          unit_price: form.unit_price ? Number(form.unit_price) : undefined,
          quantity: Number(form.quantity),
          mode: form.direction === "out" ? form.mode : undefined,
          staff_id: form.staff_id ? Number(form.staff_id) : undefined,
          note: form.note || undefined,
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err.error ?? "登録に失敗しました");
      }
      setMessage("登録しました");
      setForm((f) => ({ ...f, quantity: "", note: "" }));
      await loadAll();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "エラーが発生しました");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      <h1 className="text-xl font-bold">入出庫記録</h1>

      <form
        onSubmit={handleSubmit}
        className="bg-white border rounded-lg p-4 grid grid-cols-2 sm:grid-cols-3 gap-4"
      >
        <label className="text-sm flex flex-col gap-1">
          日付
          <input
            type="date"
            required
            value={form.occurred_on}
            onChange={(e) => setForm({ ...form, occurred_on: e.target.value })}
            className="border rounded px-2 py-1.5"
          />
        </label>

        <label className="text-sm flex flex-col gap-1">
          入庫／出庫
          <select
            value={form.direction}
            onChange={(e) =>
              setForm({ ...form, direction: e.target.value as "in" | "out" })
            }
            className="border rounded px-2 py-1.5"
          >
            <option value="in">入庫</option>
            <option value="out">出庫</option>
          </select>
        </label>

        {form.direction === "out" && (
          <label className="text-sm flex flex-col gap-1">
            出庫区分
            <select
              value={form.mode}
              onChange={(e) =>
                setForm({ ...form, mode: e.target.value as typeof form.mode })
              }
              className="border rounded px-2 py-1.5"
            >
              <option value="simple">未開封を出庫</option>
              <option value="open_seal">未開封→使用中へ開封</option>
              <option value="consume_open">使用中を消費</option>
            </select>
          </label>
        )}

        <label className="text-sm flex flex-col gap-1 col-span-2 sm:col-span-1">
          品名
          <select
            required
            value={form.item_id}
            onChange={(e) => setForm({ ...form, item_id: e.target.value })}
            className="border rounded px-2 py-1.5"
          >
            <option value="">選択してください</option>
            {items.map((item) => (
              <option key={item.id} value={item.id}>
                [{item.category === "material" ? "材料" : "商品"}] {item.name}
              </option>
            ))}
          </select>
        </label>

        {form.direction === "in" && (
          <>
            <label className="text-sm flex flex-col gap-1">
              仕入先
              <select
                value={form.supplier_id}
                onChange={(e) =>
                  setForm({ ...form, supplier_id: e.target.value })
                }
                className="border rounded px-2 py-1.5"
              >
                <option value="">選択してください</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm flex flex-col gap-1">
              入庫単価（税込）
              <input
                type="number"
                value={form.unit_price}
                onChange={(e) =>
                  setForm({ ...form, unit_price: e.target.value })
                }
                className="border rounded px-2 py-1.5"
              />
            </label>
          </>
        )}

        <label className="text-sm flex flex-col gap-1">
          数量
          <input
            type="number"
            step="any"
            required
            value={form.quantity}
            onChange={(e) => setForm({ ...form, quantity: e.target.value })}
            className="border rounded px-2 py-1.5"
          />
        </label>

        <label className="text-sm flex flex-col gap-1">
          担当者
          <select
            value={form.staff_id}
            onChange={(e) => setForm({ ...form, staff_id: e.target.value })}
            className="border rounded px-2 py-1.5"
          >
            <option value="">選択してください</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>

        <label className="text-sm flex flex-col gap-1 col-span-2 sm:col-span-3">
          メモ
          <input
            type="text"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            className="border rounded px-2 py-1.5"
          />
        </label>

        <div className="col-span-2 sm:col-span-3 flex items-center gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="bg-gray-900 text-white px-4 py-2 rounded-md text-sm disabled:opacity-50"
          >
            {submitting ? "登録中…" : "記録する"}
          </button>
          {message && <span className="text-sm text-gray-500">{message}</span>}
        </div>
      </form>

      <section>
        <h2 className="font-semibold mb-2">直近の記録</h2>
        <div className="bg-white border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-100 text-gray-500 text-xs">
              <tr>
                <th className="text-left px-3 py-2">日付</th>
                <th className="text-left px-3 py-2">種別</th>
                <th className="text-left px-3 py-2">品名</th>
                <th className="text-left px-3 py-2">仕入先</th>
                <th className="text-right px-3 py-2">未開封増減</th>
                <th className="text-right px-3 py-2">使用中増減</th>
                <th className="text-left px-3 py-2">担当者</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {recent.map((tx) => (
                <tr key={tx.id}>
                  <td className="px-3 py-2">{tx.occurred_on}</td>
                  <td className="px-3 py-2">
                    {tx.direction === "in" ? "入庫" : tx.direction === "out" ? "出庫" : "調整"}
                  </td>
                  <td className="px-3 py-2">{tx.item_name}</td>
                  <td className="px-3 py-2 text-gray-500">
                    {tx.supplier_name ?? "-"}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {tx.qty_sealed_delta}
                  </td>
                  <td className="px-3 py-2 text-right">{tx.qty_open_delta}</td>
                  <td className="px-3 py-2 text-gray-500">
                    {tx.staff_name ?? "-"}
                  </td>
                </tr>
              ))}
              {recent.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-3 py-6 text-center text-gray-400">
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
