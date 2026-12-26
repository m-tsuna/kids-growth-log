// 子どもの顔のマークの種類（登録の画面で選ぶ）。絵そのものは components/child-face.tsx に描く。
// 髪の毛・耳などには、子どもの色（lib/colors.ts）が付く。

export const FACES = {
  nikkori: "にっこり",
  warau: "わらう",
  wink: "ウインク",
  pero: "ぺろっ",
  nemui: "すやすや",
  bikkuri: "びっくり",
  baby: "あかちゃん",
  kuri: "くりくり",
  okappa: "おかっぱ",
  futatsu: "ふたつむすび",
  odango: "おだんご",
  boushi: "ぼうし",
  kuma: "くま",
  usagi: "うさぎ",
  neko: "ねこ",
  inu: "いぬ",
  panda: "ぱんだ",
  hiyoko: "ひよこ",
} as const;

export type FaceKey = keyof typeof FACES;
export const FACE_KEYS = Object.keys(FACES) as FaceKey[];
/** 選んでいない子の顔（前の版と同じ顔） */
export const DEFAULT_FACE: FaceKey = "nikkori";

export function isFaceKey(v: unknown): v is FaceKey {
  return typeof v === "string" && Object.hasOwn(FACES, v);
}
