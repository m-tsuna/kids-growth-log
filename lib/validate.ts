// 入力の確かめ（requirements.md 11章）
//
// - 「エラー」：保存できない（数字でない・日付が正しくない・何も入っていない）。保存ボタンを押せなくする
// - 「確認」：ありえなさそうな値。一言聞くが、「このまま保存」で保存できる

import { daysBetween, isValidYmd } from "./age.ts";
import { MEASURES, MEASURE_LABEL, OPTIONAL_MEASURES, type GrowthRecord, type MeasureKey } from "./types.ts";

// ===== 範囲（ここを変えれば確かめの基準が変わる） =====
export const LIMITS = {
  height: { min: 30, max: 130, dropWarn: 3 }, // cm。前回より dropWarn cm 以上低ければ確認
  weight: { min: 1, max: 40 }, // kg
  head: { min: 25, max: 60 }, // cm
  chest: { min: 22, max: 80 }, // cm
  foot: { min: 5, max: 25 }, // cm
};

/** 欄に薄く出す例 */
export const EXAMPLE: Record<MeasureKey, string> = { height: "85.3", weight: "12.5", head: "47.5", chest: "49.0", foot: "13.5" };

/** 何も入っていないとき（入れ始める前は画面に出さない） */
export const NOTHING_ENTERED = "身長・体重などを、どれか1つ入れてください";

/** これ以上は打ち間違いとして保存しない（体重を g で入れた 12500 などは、候補を出して聞くので止めない） */
const TOO_LARGE = 100000;

export type RecordInput = {
  date: string;
  /** 欄に入っている文字（空・無しなら測っていない） */
} & Partial<Record<MeasureKey, string>>;

export type CheckResult = {
  errors: string[];
  warnings: string[];
  /** 保存するときの数値（エラーが無いときだけ使う） */
  values: Partial<Record<MeasureKey, number>>;
};

/** 欄の文字を数にする。空なら undefined、数でなければ NaN */
export function toNumber(text: string): number | undefined {
  // 全角の数字・小数点も受け付ける（iPhone の日本語入力のまま打っても困らないように）
  const s = text.normalize("NFKC").trim();
  if (s === "") return undefined;
  if (!/^\d+(\.\d+)?$/.test(s)) return NaN;
  return Number(s);
}

/** 小数点の打ち忘れ（850 → 85.0）などで、範囲に入る候補を探す */
function guess(value: number, min: number, max: number, divisors: number[]): number | null {
  for (const d of divisors) {
    const v = value / d;
    if (v >= min && v <= max) return v;
  }
  return null;
}

function fmt(n: number): string {
  return n.toFixed(1);
}

/**
 * 1回の記録を確かめる
 * @param others その子のほかの記録（前回の値と比べるため）
 * @param today 今日の "YYYY-MM-DD"
 */
export function checkRecord(
  input: RecordInput,
  birth: string,
  others: GrowthRecord[],
  today: string,
): CheckResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // 日付
  if (!isValidYmd(input.date)) {
    errors.push("測った日を入れてください（年は4けた）");
  } else {
    if (daysBetween(birth, input.date) < 0) warnings.push("生まれる前の日付です。日付を確かめてください");
    if (daysBetween(today, input.date) > 0) warnings.push("明日以降の日付です。日付を確かめてください");
  }

  const numbers = Object.fromEntries(MEASURES.map((k) => [k, toNumber(input[k] ?? "")])) as Record<MeasureKey, number | undefined>;
  const { height, weight } = numbers;
  if (Number.isNaN(height)) errors.push("身長は数字で入れてください（例 85.3）");
  if (Number.isNaN(weight)) errors.push("体重は数字で入れてください（例 12.5）");
  for (const k of OPTIONAL_MEASURES) {
    if (Number.isNaN(numbers[k])) errors.push(`${MEASURE_LABEL[k].name}は数字で入れてください（例 ${EXAMPLE[k]}）`);
  }
  // 0 は CSV の読み込みで断られ、ファイル全体が戻せなくなるので、保存させない
  for (const k of MEASURES) {
    const v = numbers[k];
    if (v === 0) errors.push(`${MEASURE_LABEL[k].name}が 0 になっています → 測っていないときは空のままにしてください`);
    if (v !== undefined && v >= TOO_LARGE) errors.push(`${MEASURE_LABEL[k].name}のけたが多すぎます → 数字を確かめてください`);
  }
  if (MEASURES.every((k) => numbers[k] === undefined)) errors.push(NOTHING_ENTERED);

  // 身長の範囲
  if (height !== undefined && !Number.isNaN(height)) {
    const { min, max, dropWarn } = LIMITS.height;
    if (height < min || height > max) {
      const g = guess(height, min, max, [10, 100]);
      warnings.push(g !== null ? `身長は ${fmt(g)}cm ではありませんか？` : `身長 ${height}cm は、ふつうの範囲（${min}〜${max}cm）の外です`);
    } else if (isValidYmd(input.date)) {
      // 前回（この日より前で一番新しい身長）より大きく低くないか
      const prev = others
        .filter((r) => r.height !== undefined && daysBetween(r.date, input.date) > 0)
        .sort((a, b) => daysBetween(b.date, a.date))
        .at(-1);
      if (prev && prev.height! - height >= dropWarn) {
        warnings.push(`前回（${prev.date}）の ${fmt(prev.height!)}cm より ${fmt(prev.height! - height)}cm 低くなっています。打ち間違いではありませんか？`);
      }
    }
  }

  // 体重の範囲（9500 のように g で打った場合も候補に出す）
  if (weight !== undefined && !Number.isNaN(weight)) {
    const { min, max } = LIMITS.weight;
    if (weight < min || weight > max) {
      const g = guess(weight, min, max, [10, 100, 1000]);
      warnings.push(g !== null ? `体重は ${fmt(g)}kg ではありませんか？` : `体重 ${weight}kg は、ふつうの範囲（${min}〜${max}kg）の外です`);
    }
  }

  // 頭囲・胸囲・足の範囲
  for (const k of OPTIONAL_MEASURES) {
    const v = numbers[k];
    if (v === undefined || Number.isNaN(v)) continue;
    const { min, max } = LIMITS[k];
    if (v >= min && v <= max) continue;
    const g = guess(v, min, max, [10, 100]);
    const name = MEASURE_LABEL[k].name;
    warnings.push(g !== null ? `${name}は ${fmt(g)}cm ではありませんか？` : `${name} ${v}cm は、ふつうの範囲（${min}〜${max}cm）の外です`);
  }

  const values: CheckResult["values"] = {};
  for (const k of MEASURES) {
    const v = numbers[k];
    if (v !== undefined && !Number.isNaN(v)) values[k] = v;
  }
  return { errors, warnings, values };
}
