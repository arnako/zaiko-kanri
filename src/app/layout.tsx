import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "在庫管理",
  description: "サロン向け在庫管理システム",
};

const NAV_ITEMS = [
  { href: "/", label: "トップ" },
  { href: "/transactions/in", label: "入庫" },
  { href: "/transactions/out", label: "出庫" },
  { href: "/inventory", label: "在庫一覧" },
  { href: "/suppliers", label: "仕入先マスタ" },
  { href: "/staff", label: "担当者" },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-base text-ink font-sans">
        <header className="bg-surface border-b border-border sticky top-0 z-10">
          <div className="mx-auto max-w-6xl px-4 py-3 flex items-center gap-6">
            <span className="font-bold text-lg text-ink">在庫管理</span>
            <nav className="flex gap-4 text-sm">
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
          </div>
        </header>
        <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-6">
          {children}
        </main>
      </body>
    </html>
  );
}
