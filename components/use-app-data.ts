"use client";

// 保存した記録を画面で使うための部品
// localStorage はブラウザにしか無いので、この部品を使う画面はサーバーでは描かない（use(browser())）。
// 呼ぶ画面は <Suspense> で包むこと。

import { use, useSyncExternalStore } from "react";
import { browser } from "react-dom";
import { getData, getSaveError, subscribe } from "@/lib/storage";
import type { AppData } from "@/lib/types";

export function useAppData(): { data: AppData; saveError: string | null } {
  use(browser("記録は端末の localStorage にだけ保存しているため"));
  const data = useSyncExternalStore(subscribe, getData, getData);
  const saveError = useSyncExternalStore(subscribe, getSaveError, getSaveError);
  return { data, saveError };
}

/** 子どもごとの色（取り違えないよう、上の子・下の子で色を分ける） */
export const CHILD_COLORS = [
  { tab: "bg-sky-600 text-white", soft: "bg-sky-50 text-sky-800 border-sky-200", line: "#0284c7" },
  { tab: "bg-orange-500 text-white", soft: "bg-orange-50 text-orange-800 border-orange-200", line: "#ea580c" },
  { tab: "bg-emerald-600 text-white", soft: "bg-emerald-50 text-emerald-800 border-emerald-200", line: "#059669" },
  { tab: "bg-violet-600 text-white", soft: "bg-violet-50 text-violet-800 border-violet-200", line: "#7c3aed" },
] as const;

export function childColor(index: number) {
  return CHILD_COLORS[index % CHILD_COLORS.length];
}
