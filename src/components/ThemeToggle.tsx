"use client";

import { useEffect, useState } from "react";

type Theme = "pale" | "light";

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("pale");

  useEffect(() => {
    const current =
      (document.documentElement.getAttribute("data-theme") as Theme | null) ??
      "pale";
    setTheme(current);
  }, []);

  function toggle() {
    const next: Theme = theme === "pale" ? "light" : "pale";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    window.localStorage.setItem("theme", next);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="text-xs border border-border rounded-full px-3 py-1 text-muted hover:text-ink hover:border-accent transition-colors"
      aria-label="配色を切り替え"
    >
      {theme === "pale" ? "🤍 ペール" : "☀️ ライト"}
    </button>
  );
}
