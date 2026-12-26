// アプリ全体で使うデータの形

import type { ChildColorKey } from "./colors.ts";
import type { FaceKey } from "./faces.ts";

export type Sex = "male" | "female";

/** 子ども1人 */
export type Child = {
  id: string;
  /** 呼び名（「上の子」など。本名でなくてよい） */
  name: string;
  sex: Sex;
  /** 生年月日 "YYYY-MM-DD" */
  birth: string;
  /** 画面で使う色（選んでいなければ並び順の色）。CSV には入れない */
  color?: ChildColorKey;
  /** 顔のマーク（選んでいなければ性別と年齢に合わせた顔）。CSV には入れない */
  face?: FaceKey;
};

/** 測った値の項目（この順に画面・CSV に並ぶ） */
export const MEASURES = ["height", "weight", "head", "chest", "foot"] as const;
export type MeasureKey = (typeof MEASURES)[number];

/** 測っていなくてもよい項目（記録の画面で「なくてもよい」の囲みに入れる） */
export const OPTIONAL_MEASURES = ["head", "chest", "foot"] as const satisfies readonly MeasureKey[];

/** 1回の記録。測っていない項目は入れない */
export type GrowthRecord = {
  id: string;
  childId: string;
  /** 測った日 "YYYY-MM-DD" */
  date: string;
} & Partial<Record<MeasureKey, number>>;

/** localStorage に保存する全体 */
export type AppData = {
  children: Child[];
  records: GrowthRecord[];
  /** 最後に書き出した日 "YYYY-MM-DD"。まだなら null */
  lastExportAt: string | null;
};

export const EMPTY_DATA: AppData = { children: [], records: [], lastExportAt: null };

/** 項目ごとの表示名と単位 */
export const MEASURE_LABEL: Record<MeasureKey, { name: string; unit: string }> = {
  height: { name: "身長", unit: "cm" },
  weight: { name: "体重", unit: "kg" },
  head: { name: "頭囲", unit: "cm" },
  chest: { name: "胸囲", unit: "cm" },
  foot: { name: "足のサイズ", unit: "cm" },
};

/** 値の見せ方（身長などは小数1けた、体重は小数2けたまで。76 → 76.0、9.45 → 9.45） */
export function formatValue(key: MeasureKey, n: number): string {
  if (key === "weight") {
    const two = n.toFixed(2);
    return two.endsWith("0") ? n.toFixed(1) : two;
  }
  return n.toFixed(1);
}
