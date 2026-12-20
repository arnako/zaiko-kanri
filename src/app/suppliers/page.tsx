"use client";

import { useEffect, useState } from "react";
import type { Supplier } from "@/lib/types";

type SupplierFormState = {
  name: string;
  kana: string;
  handles_material: boolean;
  handles_product: boolean;
  memo: string;
};

const EMPTY_FORM: SupplierFormState = {
  name: "",
  kana: "",
  handles_material: false,
  handles_product: false,
  memo: "",
};

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [form, setForm] = useState<SupplierFormState>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<SupplierFormState>(EMPTY_FORM);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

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
    setMessage(null);
    try {
      await fetch("/api/suppliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      setForm(EMPTY_FORM);
      await load();
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(s: Supplier) {
    setMessage(null);
    setEditingId(s.id);
    setEditForm({
      name: s.name,
      kana: s.kana ?? "",
      handles_material: !!s.handles_material,
      handles_product: !!s.handles_product,
      memo: s.memo ?? "",
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setEditForm(EMPTY_FORM);
  }

  async function handleUpdate(id: number) {
    setEditSubmitting(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/suppliers/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err.error ?? "更新に失敗しました");
      }
      setMessage("更新しました");
      cancelEdit();
      await load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "エラーが発生しました");
    } finally {
      setEditSubmitting(false);
    }
  }

  async function handleDelete(s: Supplier) {
    if (!window.confirm(`「${s.name}」を削除します。よろしいですか？`)) {
      return;
    }
    setDeletingId(s.id);
    setMessage(null);
    try {
      const res = await fetch(`/api/suppliers/${s.id}`, { method: "DELETE" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? "削除に失敗しました");
      }
      setMessage("削除しました");
      await load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "エラーが発生しました");
    } finally {
      setDeletingId(null);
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
        <div className="col-span-2 sm:col-span-4 flex items-center gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="bg-accent hover:bg-accent-strong text-white px-4 py-2 rounded-md text-sm disabled:opacity-50 shadow-soft"
          >
            追加する
          </button>
          {message && <span className="text-sm text-muted">{message}</span>}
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
              <th className="text-right px-3 py-2">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {suppliers.map((s) =>
              editingId === s.id ? (
                <tr key={s.id} className="bg-base">
                  <td className="px-3 py-2">
                    <input
                      value={editForm.name}
                      onChange={(e) =>
                        setEditForm({ ...editForm, name: e.target.value })
                      }
                      className="border border-border rounded px-2 py-1 bg-base text-ink w-full"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      value={editForm.kana}
                      onChange={(e) =>
                        setEditForm({ ...editForm, kana: e.target.value })
                      }
                      className="border border-border rounded px-2 py-1 bg-base text-ink w-full"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="checkbox"
                      checked={editForm.handles_material}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          handles_material: e.target.checked,
                        })
                      }
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="checkbox"
                      checked={editForm.handles_product}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          handles_product: e.target.checked,
                        })
                      }
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      value={editForm.memo}
                      onChange={(e) =>
                        setEditForm({ ...editForm, memo: e.target.value })
                      }
                      className="border border-border rounded px-2 py-1 bg-base text-ink w-full"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex justify-end gap-2 text-xs">
                      <button
                        onClick={() => handleUpdate(s.id)}
                        disabled={editSubmitting}
                        className="bg-accent hover:bg-accent-strong text-white px-2 py-1 rounded disabled:opacity-50"
                      >
                        保存
                      </button>
                      <button
                        onClick={cancelEdit}
                        className="border border-border px-2 py-1 rounded text-muted"
                      >
                        取消
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                <tr key={s.id}>
                  <td className="px-3 py-2 font-medium text-ink">{s.name}</td>
                  <td className="px-3 py-2 text-muted">{s.kana}</td>
                  <td className="px-3 py-2 text-ink">
                    {s.handles_material ? "○" : ""}
                  </td>
                  <td className="px-3 py-2 text-ink">
                    {s.handles_product ? "○" : ""}
                  </td>
                  <td className="px-3 py-2 text-muted">{s.memo}</td>
                  <td className="px-3 py-2">
                    <div className="flex justify-end gap-2 text-xs">
                      <button
                        onClick={() => startEdit(s)}
                        className="text-accent-strong hover:underline"
                      >
                        編集
                      </button>
                      <button
                        onClick={() => handleDelete(s)}
                        disabled={deletingId === s.id}
                        className="text-warn hover:underline disabled:opacity-50"
                      >
                        {deletingId === s.id ? "削除中…" : "削除"}
                      </button>
                    </div>
                  </td>
                </tr>
              )
            )}
            {suppliers.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-muted">
                  仕入先が登録されていません
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
