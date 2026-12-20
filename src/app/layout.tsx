import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { ThemeToggle } from "@/components/ThemeToggle";

export const metadata: Metadata = {
  title: "在庫管理",
  description: "サロン向け在庫管理システム",
};

const NAV_ITEMS = [
  { href: "/", label: "トップ" },
  { href: "/transactions/in", label: "入庫" },
  { href: "/transactions/out", label: "出庫" },
  { href: "/inventory", label: "在庫一覧" },
  { href: "/items", label: "品目マスタ" },
  { href: "/suppliers", label: "仕入先マスタ" },
  { href: "/staff", label: "担当者" },
];

// localStorageに保存した配色設定を、画面描画前に<html>へ反映してちらつきを防ぐ
const THEME_INIT_SCRIPT = `
(function () {
  try {
    var theme = window.localStorage.getItem('theme');
    if (theme === 'light' || theme === 'warm') {
      document.documentElement.setAttribute('data-theme', theme);
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ja"
      data-theme="warm"
      className="h-full antialiased"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col bg-base text-ink font-sans">
        <header className="bg-surface border-b border-border sticky top-0 z-10">
          <div className="mx-auto max-w-6xl px-4 py-3 flex items-center gap-6">
            <span className="font-bold text-lg text-ink">在庫管理</span>
            <nav className="flex gap-4 text-sm flex-1">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="text-muted hover:text-accent-strong hover:underline"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <ThemeToggle />
          </div>
        </header>
        <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-6">
          {children}
        </main>
      </body>
    </html>
  );
}
