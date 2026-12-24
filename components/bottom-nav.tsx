"use client";

// 画面の下に、いつも同じ並びで出すメニュー（ホーム・記録する・バックアップ）

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/", label: "ホーム", icon: "🏠" },
  { href: "/record", label: "記録する", icon: "✏️" },
  { href: "/backup", label: "バックアップ", icon: "💾" },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="メニュー"
      className="fixed inset-x-0 bottom-0 z-10 rounded-t-3xl border-t-2 border-amber-200 bg-white/95 shadow-[0_-4px_12px_rgba(251,191,36,0.2)] backdrop-blur"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto flex max-w-md gap-1 px-2 py-1">
        {ITEMS.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-xs ${
                  active ? "bg-yellow-200 font-bold text-amber-900" : "text-slate-500"
                }`}
              >
                <span aria-hidden className="text-xl leading-none">
                  {item.icon}
                </span>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
