"use client";

// 保存した記録を画面で使うための部品
// localStorage はブラウザにしか無いので、この部品を使う画面はサーバーでは描かない（use(browser())）。
// 呼ぶ画面は <Suspense> で包むこと。

import { use, useSyncExternalStore } from "react";
import { browser } from "react-dom";
import { getData, getLastChildId, getSaveError, subscribe } from "@/lib/storage";
import { CHILD_PALETTE, colorKeyOf } from "@/lib/colors";
import type { AppData, Child } from "@/lib/types";

export function useAppData(): { data: AppData; saveError: string | null } {
  use(browser("記録は端末の localStorage にだけ保存しているため"));
  const data = useSyncExternalStore(subscribe, getData, getData);
  const saveError = useSyncExternalStore(subscribe, getSaveError, getSaveError);
  return { data, saveError };
}

/** URL で子を選んでいないときに見せる子の ID（最後に見ていた子） */
export function useLastChildId(): string | null {
  return useSyncExternalStore(subscribe, getLastChildId, getLastChildId);
}

/** その子の色（登録の画面で選んだ色。選んでいなければ並び順の色） */
export function childColor(children: Child[], index: number) {
  return CHILD_PALETTE[colorKeyOf(children, index)];
}
