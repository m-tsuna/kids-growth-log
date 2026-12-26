// 子どもの顔のマークの種類（登録の画面で選ぶ）。絵そのものは components/child-face.tsx に描く。
// 年齢（乳児・幼児・児童）ごとに、男の子3つ・女の子3つの髪型がある。

import { ageParts } from "./age.ts";
import type { Child, Sex } from "./types.ts";

export const FACE_GROUPS = [
  {
    label: "乳児（0歳）",
    faces: { babyCurl: "くるん", babySoft: "ほわほわ", babySpike: "つんつん", babyFountain: "ちょんまげ", babyRibbon: "リボン", babyWavy: "くせ毛" },
  },
  {
    label: "幼児（1歳〜）",
    faces: { kidShort: "みじかい", kidMash: "マッシュ", kidCap: "ぼうし", kidBob: "おかっぱ", kidTwin: "ふたつむすび", kidBun: "おだんご" },
  },
  {
    label: "児童（小学生）",
    faces: { schoolPart: "ショート", schoolSpike: "つんつん", schoolGlasses: "めがね", schoolLong: "ロング", schoolPony: "ポニーテール", schoolBraid: "みつあみ" },
  },
] as const;

type KeysOf<T> = T extends unknown ? keyof T : never;
export type FaceKey = KeysOf<(typeof FACE_GROUPS)[number]["faces"]>;

const LABELS = Object.assign({}, ...FACE_GROUPS.map((g) => g.faces)) as Record<FaceKey, string>;
export const FACE_KEYS = Object.keys(LABELS) as FaceKey[];

export function faceLabel(key: FaceKey): string {
  return LABELS[key];
}

export function isFaceKey(v: unknown): v is FaceKey {
  return typeof v === "string" && Object.hasOwn(LABELS, v);
}

/** 児童の顔にする年齢 */
const SCHOOL_AGE = 6;

/** 顔を選んでいないときの顔：性別と今の年齢に合わせる（大きくなると自動で変わる） */
export function defaultFace(sex: Sex | null, birth: string, today: string): FaceKey {
  const years = ageParts(birth, today)?.years ?? 1;
  const girl = sex === "female";
  if (years < 1) return girl ? "babyFountain" : "babyCurl";
  if (years < SCHOOL_AGE) return girl ? "kidBob" : "kidShort";
  return girl ? "schoolLong" : "schoolPart";
}

/** その子の顔（選んだ顔。選んでいなければ年齢に合わせた顔） */
export function faceOf(child: Child, today: string): FaceKey {
  return child.face ?? defaultFace(child.sex, child.birth, today);
}
