// 見た目の部品（ボタン・枠・入力欄の色と形）をここにまとめる
// カラフルで子どもらしい見た目：丸い角・下に影のある「ぷっくり」したボタン・やわらかい色

/** いちばん大事なボタン（保存する・登録する・記録をつける） */
export const BTN_PRIMARY =
  "h-12 w-full rounded-2xl border-b-4 border-pink-700 bg-pink-500 text-base font-bold text-white transition active:translate-y-0.5 active:border-b-2 disabled:border-slate-400 disabled:bg-slate-300 disabled:active:translate-y-0";

/** 2番目のボタン（直す・読み込む など） */
export const BTN_SECONDARY =
  "h-12 w-full rounded-2xl border-2 border-b-4 border-slate-300 bg-white text-base font-bold text-slate-700 transition active:translate-y-0.5 active:border-b-2";

/** 入れる項目をまとめる枠 */
export const CARD = "rounded-3xl border-2 border-white bg-white/95 p-4 shadow-[0_4px_0_rgba(251,191,36,0.35)]";

/** 入力欄 */
export const INPUT = "block h-12 w-full rounded-2xl border-2 border-amber-200 bg-amber-50/40 px-3 text-base focus:border-pink-400 focus:outline-none";

/** 欄の見出し */
export const LABEL = "mb-1 block text-sm font-bold text-amber-900";
