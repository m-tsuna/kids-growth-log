// 成長曲線の数値を使う計算

import { GROWTH_DATA, PERCENTILES, type GrowthRow, type Measure } from "./growth-data.ts";
import type { MeasureKey, Sex } from "./types.ts";

/** 成長曲線の表がある項目か（足のサイズには無い） */
function tableOf(measure: MeasureKey, sex: Sex): readonly GrowthRow[] | null {
  return measure === "foot" ? null : GROWTH_DATA[measure as Measure][sex];
}

/** その月齢のパーセンタイル値（表の点の間は直線でつなぐ）。表の範囲の外なら null */
export function percentilesAt(measure: MeasureKey, sex: Sex, months: number): number[] | null {
  const rows = tableOf(measure, sex);
  if (!rows || months < rows[0][0] || months > rows[rows.length - 1][0]) return null;
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1];
    const b = rows[i];
    if (months <= b[0]) {
      const t = (months - a[0]) / (b[0] - a[0]);
      return PERCENTILES.map((_, j) => a[j + 1] + (b[j + 1] - a[j + 1]) * t);
    }
  }
  return null;
}

/** 値が帯（3〜97パーセンタイル）のどこにあるか */
export function bandPosition(measure: MeasureKey, sex: Sex, months: number, value: number): "below" | "inside" | "above" | null {
  const p = percentilesAt(measure, sex, months);
  if (!p) return null;
  if (value < p[0]) return "below";
  if (value > p[p.length - 1]) return "above";
  return "inside";
}

/** グラフに描く帯の点（表の行のうち、月齢 0〜maxMonths の分） */
export function bandRows(measure: MeasureKey, sex: Sex, maxMonths: number): readonly GrowthRow[] {
  const rows = tableOf(measure, sex) ?? [];
  const inside = rows.filter((r) => r[0] <= maxMonths);
  // 範囲の端がちょうど表の点でなければ、次の点まで含めて帯を最後まで描く
  const next = rows.find((r) => r[0] > maxMonths);
  return next ? [...inside, next] : inside;
}

/** グラフの期間の選択肢（右端の月齢）。これより長い間の記録がある子にだけ出す */
const RANGES = [12, 36] as const;

/** 全部を見せるときの右端：1歳まで・2歳まで・それより先は1歳ごと。帯は表の終わり（6歳すぎ）で切れるが、記録の点はその先も描く */
export function fullRange(nowMonths: number): number {
  return nowMonths <= 12 ? 12 : nowMonths <= 24 ? 24 : Math.ceil((nowMonths + 1) / 12) * 12;
}

/** 全部より短い期間だけを選択肢にする（1歳までの子は、切り替えても変わらないので空） */
export function rangeOptions(full: number): number[] {
  return RANGES.filter((r) => r < full);
}
