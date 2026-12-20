"use client";

import { useEffect, useState } from "react";
import type { StaffMember } from "@/lib/types";

// ログイン機能は実装しない。担当者は「誰が入出庫したか」を記録するための簡易マスタ。
export default function StaffPage() {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  async function load() {
    const res = (await fetch("/api/staff").then((r) => r.json())) as {
      staff: StaffMember[];
    };
    setStaff(res.staff ?? []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await fetch("/api/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      setName("");
      await load();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(s: StaffMember) {
    if (!window.confirm(`「${s.name}」を削除します。よろしいですか？`)) {
      return;
    }
    setDeletingId(s.id);
    setMessage(null);
    try {
      const res = await fetch(`/api/staff/${s.id}`, { method: "DELETE" });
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
      <h1 className="text-xl font-bold text-ink">担当者</h1>
      <p className="text-sm text-muted">
        ログイン機能はありません。入出庫記録の際に「誰が対応したか」を選べるようにするための一覧です。
      </p>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          required
          placeholder="担当者名"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="border border-border rounded px-2 py-1.5 text-sm bg-surface text-ink"
        />
        <button
          type="submit"
          disabled={submitting}
          className="bg-accent hover:bg-accent-strong text-ink px-4 py-1.5 rounded-md text-sm disabled:opacity-50 shadow-soft"
        >
          追加する
        </button>
        {message && (
          <span className="text-sm text-muted self-center">{message}</span>
        )}
      </form>

      <ul className="bg-surface border border-border rounded-lg divide-y divide-border shadow-soft">
        {staff.map((s) => (
          <li
            key={s.id}
            className="px-4 py-2 text-sm text-ink flex items-center justify-between"
          >
            <span>{s.name}</span>
            <button
              onClick={() => handleDelete(s)}
              disabled={deletingId === s.id}
              className="text-xs text-warn hover:underline disabled:opacity-50"
            >
              {deletingId === s.id ? "削除中…" : "削除"}
            </button>
          </li>
        ))}
        {staff.length === 0 && (
          <li className="px-4 py-6 text-center text-muted text-sm">
            担当者が登録されていません
          </li>
        )}
      </ul>
    </div>
  );
}
