// 見た目の部品（ボタン・枠・入力欄の色と形）をここにまとめる
// 水彩の絵本のような世界観：生成りの紙・くすんだ色・丸い角・少しだけ下に厚みのあるボタン

/** いちばん大事なボタン（保存する・登録する・書き出す） */
export const BTN_PRIMARY =
  "h-12 w-full rounded-full border-b-4 border-coral-deep bg-coral text-base font-bold tracking-wider text-white transition active:translate-y-0.5 active:border-b-2 disabled:border-[#b9b2a6] disabled:bg-[#d6d0c4] disabled:active:translate-y-0";

/** 2番目のボタン（直す・読み込む など） */
export const BTN_SECONDARY =
  "h-12 w-full rounded-full border-2 border-b-4 border-line bg-card text-base font-bold text-ink transition active:translate-y-0.5 active:border-b-2";

/** 入れる項目をまとめる枠 */
export const CARD = "rounded-[28px] border-2 border-line bg-card p-4";

/** 入力欄 */
export const INPUT = "block h-12 w-full rounded-2xl border-2 border-line bg-white px-3 text-base text-ink focus:border-teal focus:outline-none";

/** 欄の見出し */
export const LABEL = "mb-1 block text-sm font-bold text-teal";

/** 気をつけてほしいこと（確かめる・そろそろバックアップ） */
export const NOTE_WARN = "rounded-2xl border-2 border-[#e9d08c] bg-mustard-soft text-mustard-deep";

/** できたこと（保存しました・読み込みました） */
export const NOTE_OK = "rounded-2xl border-2 border-[#c3dbbf] bg-sage-soft text-sage-deep";
