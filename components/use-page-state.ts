"use client";

// 画面の移動と日付に関わる部品
//
// Next.js の cacheComponents では、別の画面に移っても前の画面の入力がそのまま残る。
// 残った身長・体重を別の子の記録として保存したり、登録ずみの内容をもう一度登録したりしないよう、
// 入れる画面では「離れたら空にする」と決める（node_modules/next/dist/docs の preserving-ui-state）。

import { useLayoutEffect, useState, useSyncExternalStore } from "react";
import { todayYmd } from "@/lib/age";

/** 画面を離れるたびに変わる番号。入力欄の key に使うと、戻ったとき最初の状態になる */
export function useLeaveCount(): number {
  const [count, setCount] = useState(0);
  useLayoutEffect(() => () => setCount((n) => n + 1), []);
  return count;
}

function onReturn(listener: () => void): () => void {
  document.addEventListener("visibilitychange", listener);
  window.addEventListener("focus", listener);
  return () => {
    document.removeEventListener("visibilitychange", listener);
    window.removeEventListener("focus", listener);
  };
}

const getToday = () => todayYmd();

/** 今日の "YYYY-MM-DD"。アプリを開いたまま日や年をまたいでも、戻ってきたときに新しくなる */
export function useToday(): string {
  return useSyncExternalStore(onReturn, getToday, getToday);
}
