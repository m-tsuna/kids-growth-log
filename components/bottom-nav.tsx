"use client";

// 画面の下に、いつも同じ並びで出すメニュー（ホーム・記録する・バックアップ）

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BoxIcon, HomeIcon, PencilIcon } from "@/components/nav-icons";

const ITEMS = [
  { href: "/", label: "ホーム", Icon: HomeIcon },
  { href: "/record", label: "記録する", Icon: PencilIcon },
  { href: "/backup", label: "バックアップ", Icon: BoxIcon },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="メニュー"
      className="fixed inset-x-0 bottom-0 z-10 rounded-t-[28px] border-t-2 border-line bg-card/95 backdrop-blur"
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
                  active ? "bg-teal font-bold text-white" : "text-sub"
                }`}
              >
                <item.Icon />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
