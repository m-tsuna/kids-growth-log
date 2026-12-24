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

/** 子どもごとの色と動物の印（取り違えないよう、上の子・下の子で色と印を分ける）
 *  成長曲線の帯がみどりなので、記録の線にみどり系の色は使わない（帯と重なって見えにくいため） */
export const CHILD_COLORS = [
  { animal: "🐻", tab: "bg-sky-400 text-white border-b-4 border-sky-600", soft: "bg-sky-50 text-sky-900 border-sky-200", line: "#0ea5e9" },
  { animal: "🐰", tab: "bg-orange-400 text-white border-b-4 border-orange-600", soft: "bg-orange-50 text-orange-900 border-orange-200", line: "#f97316" },
  { animal: "🐷", tab: "bg-rose-400 text-white border-b-4 border-rose-600", soft: "bg-rose-50 text-rose-900 border-rose-200", line: "#e11d48" },
  { animal: "🐼", tab: "bg-violet-400 text-white border-b-4 border-violet-600", soft: "bg-violet-50 text-violet-900 border-violet-200", line: "#8b5cf6" },
] as const;

export function childColor(index: number) {
  return CHILD_COLORS[index % CHILD_COLORS.length];
}
