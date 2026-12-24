// 子どもの色（登録の画面で選ぶ）。水彩の絵の具のような、少しくすんだ色にする。
// 成長曲線の帯は砂色なので、黄色・茶色など砂色に近い色は入れない（線が帯と見分けにくくなる）。

export const CHILD_COLOR_KEYS = ["sora", "sango", "kusa", "umi", "momo", "fuji"] as const;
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
  umi: { name: "うみ", main: "#5fb0ad", deep: "#2b7471", soft: "#e4f3f2" },
  momo: { name: "もも", main: "#e28fae", deep: "#a9506f", soft: "#f9e8ef" },
  fuji: { name: "ふじ", main: "#a08cc8", deep: "#665395", soft: "#efebf6" },
};

export function isChildColorKey(v: unknown): v is ChildColorKey {
  return typeof v === "string" && (CHILD_COLOR_KEYS as readonly string[]).includes(v);
}

/**
 * 全員の色を決める。選んだ色はそのまま使い、選んでいない子（前の版で登録した子・CSV から読み込んだ子）には、
 * ほかの子がまだ使っていない色を上から順に当てる（きょうだいが同じ色にならないように）
 */
export function resolveColorKeys(children: { color?: ChildColorKey }[]): ChildColorKey[] {
  const used = new Set(children.flatMap((c) => (c.color ? [c.color] : [])));
  return children.map((c) => {
    if (c.color) return c.color;
    const k = CHILD_COLOR_KEYS.find((x) => !used.has(x)) ?? CHILD_COLOR_KEYS[0];
    used.add(k);
    return k;
  });
}

/** 並び順 index の子の色 */
export function colorKeyOf(children: { color?: ChildColorKey }[], index: number): ChildColorKey {
  return resolveColorKeys(children)[index];
}

/** 色を全員分書き込んだ子どもの一覧（保存するときに使い、あとで色がずれないようにする） */
export function withResolvedColors<T extends { color?: ChildColorKey }>(children: T[]): T[] {
  const keys = resolveColorKeys(children);
  return children.map((c, i) => ({ ...c, color: keys[i] }));
}

/** 新しく登録する子の最初の色：ほかの子がまだ使っていない色 */
export function firstUnusedColor(children: { color?: ChildColorKey }[]): ChildColorKey {
  const used = new Set(resolveColorKeys(children));
  return CHILD_COLOR_KEYS.find((k) => !used.has(k)) ?? CHILD_COLOR_KEYS[children.length % CHILD_COLOR_KEYS.length];
}
