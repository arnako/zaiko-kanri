"use client";

import { useEffect, useState } from "react";
import type { Supplier } from "@/lib/types";

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [form, setForm] = useState({
    name: "",
    kana: "",
    handles_material: false,
    handles_product: false,
    memo: "",
  });
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    const res = (await fetch("/api/suppliers").then((r) => r.json())) as {
      suppliers: Supplier[];
    };
    setSuppliers(res.suppliers ?? []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await fetch("/api/suppliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      setForm({
        name: "",
        kana: "",
        handles_material: false,
        handles_product: false,
        memo: "",
      });
      await load();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      <h1 className="text-xl font-bold text-ink">仕入先マスタ</h1>

      <form
        onSubmit={handleSubmit}
        className="bg-surface border border-border rounded-lg p-4 grid grid-cols-2 sm:grid-cols-4 gap-4 shadow-soft"
      >
        <label className="text-sm flex flex-col gap-1 text-ink">
          仕入先名
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="border border-border rounded px-2 py-1.5 bg-base text-ink"
          />
        </label>
        <label className="text-sm flex flex-col gap-1 text-ink">
          フリガナ
          <input
            value={form.kana}
            onChange={(e) => setForm({ ...form, kana: e.target.value })}
            className="border border-border rounded px-2 py-1.5 bg-base text-ink"
          />
        </label>
        <label className="text-sm flex items-center gap-2 mt-5 text-ink">
          <input
            type="checkbox"
            checked={form.handles_material}
            onChange={(e) =>
              setForm({ ...form, handles_material: e.target.checked })
            }
          />
          材料を扱う
        </label>
        <label className="text-sm flex items-center gap-2 mt-5 text-ink">
          <input
            type="checkbox"
            checked={form.handles_product}
            onChange={(e) =>
              setForm({ ...form, handles_product: e.target.checked })
            }
          />
          商品を扱う
        </label>
        <label className="text-sm flex flex-col gap-1 col-span-2 sm:col-span-4 text-ink">
          メモ
          <input
            value={form.memo}
            onChange={(e) => setForm({ ...form, memo: e.target.value })}
            className="border border-border rounded px-2 py-1.5 bg-base text-ink"
          />
        </label>
        <div className="col-span-2 sm:col-span-4">
          <button
            type="submit"
            disabled={submitting}
            className="bg-accent hover:bg-accent-strong text-white px-4 py-2 rounded-md text-sm disabled:opacity-50 shadow-soft"
          >
            追加する
          </button>
        </div>
      </form>

      <div className="bg-surface border border-border rounded-lg overflow-hidden shadow-soft">
        <table className="w-full text-sm">
          <thead className="bg-border/40 text-muted text-xs">
            <tr>
              <th className="text-left px-3 py-2">仕入先名</th>
              <th className="text-left px-3 py-2">フリガナ</th>
              <th className="text-left px-3 py-2">材料</th>
              <th className="text-left px-3 py-2">商品</th>
              <th className="text-left px-3 py-2">メモ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {suppliers.map((s) => (
              <tr key={s.id}>
                <td className="px-3 py-2 font-medium text-ink">{s.name}</td>
                <td className="px-3 py-2 text-muted">{s.kana}</td>
                <td className="px-3 py-2 text-ink">{s.handles_material ? "○" : ""}</td>
                <td className="px-3 py-2 text-ink">{s.handles_product ? "○" : ""}</td>
                <td className="px-3 py-2 text-muted">{s.memo}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
