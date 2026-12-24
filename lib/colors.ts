// 子どもの色（登録の画面で選ぶ）。水彩の絵の具のような、少しくすんだ色にする。
// 成長曲線の帯は砂色なので、どの色の線も帯と見分けられる。

export const CHILD_COLOR_KEYS = ["sora", "sango", "kusa", "karashi", "momo", "fuji"] as const;
export type ChildColorKey = (typeof CHILD_COLOR_KEYS)[number];

export type ChildPalette = {
  /** 色の名前（画面に出す） */
  name: string;
  /** タブ・髪の毛・線の色 */
  main: string;
  /** 文字や縁に使う濃い色 */
  deep: string;
  /** 背景に使う薄い色 */
  soft: string;
};

export const CHILD_PALETTE: Record<ChildColorKey, ChildPalette> = {
  sora: { name: "そら", main: "#6f9fd1", deep: "#3f6f9f", soft: "#e8f0f8" },
  sango: { name: "さんご", main: "#e8876b", deep: "#b4563d", soft: "#fbebe5" },
  kusa: { name: "くさ", main: "#7fb07c", deep: "#4c7d4e", soft: "#e9f2e6" },
  karashi: { name: "からし", main: "#e0b443", deep: "#96701a", soft: "#f8f0da" },
  momo: { name: "もも", main: "#e28fae", deep: "#a9506f", soft: "#f9e8ef" },
  fuji: { name: "ふじ", main: "#a08cc8", deep: "#665395", soft: "#efebf6" },
};

export function isChildColorKey(v: unknown): v is ChildColorKey {
  return typeof v === "string" && (CHILD_COLOR_KEYS as readonly string[]).includes(v);
}

/** 色を選んでいない子（前の版で登録した子・CSV から読み込んだ子）は、並び順で決める */
export function colorKeyOf(child: { color?: ChildColorKey }, index: number): ChildColorKey {
  return child.color ?? CHILD_COLOR_KEYS[index % CHILD_COLOR_KEYS.length];
}

/** 新しく登録する子の最初の色：ほかの子がまだ使っていない色 */
export function firstUnusedColor(children: { color?: ChildColorKey }[]): ChildColorKey {
  const used = new Set(children.map((c, i) => colorKeyOf(c, i)));
  return CHILD_COLOR_KEYS.find((k) => !used.has(k)) ?? CHILD_COLOR_KEYS[children.length % CHILD_COLOR_KEYS.length];
}
