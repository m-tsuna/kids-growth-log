// 成長曲線の数値を使う計算

import { GROWTH_DATA, PERCENTILES, type GrowthRow, type Measure } from "./growth-data.ts";
import type { Sex } from "./types.ts";

/** その月齢のパーセンタイル値（表の点の間は直線でつなぐ）。表の範囲の外なら null */
export function percentilesAt(measure: Measure, sex: Sex, months: number): number[] | null {
  const rows = GROWTH_DATA[measure][sex];
  if (months < rows[0][0] || months > rows[rows.length - 1][0]) return null;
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
export function bandPosition(measure: Measure, sex: Sex, months: number, value: number): "below" | "inside" | "above" | null {
  const p = percentilesAt(measure, sex, months);
  if (!p) return null;
  if (value < p[0]) return "below";
  if (value > p[p.length - 1]) return "above";
  return "inside";
}

/** グラフに描く帯の点（表の行のうち、月齢 0〜maxMonths の分） */
export function bandRows(measure: Measure, sex: Sex, maxMonths: number): readonly GrowthRow[] {
  const rows = GROWTH_DATA[measure][sex];
  const inside = rows.filter((r) => r[0] <= maxMonths);
  // 範囲の端がちょうど表の点でなければ、次の点まで含めて帯を最後まで描く
  const next = rows.find((r) => r[0] > maxMonths);
  return next ? [...inside, next] : inside;
}

/** 表の一番大きい月齢 */
export function maxTableMonths(measure: Measure, sex: Sex): number {
  const rows = GROWTH_DATA[measure][sex];
  return rows[rows.length - 1][0];
}
