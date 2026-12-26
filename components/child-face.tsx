// 子どものマーク：絵本のような素朴な線画の胸から上の絵。
// 年齢は、頭の形・目の高さ・服で描き分ける（乳児＝大きな頭とスタイ、幼児＝まるい顔と園服、児童＝面長とランドセル）

import type { ReactNode } from "react";
import type { FaceKey } from "@/lib/faces";

const INK = "#3e4645";
const SKIN = "#f9dcc6";
const HAIR = "#7a5c4b";
/** ぼうず・スポーツがりの、うすい髪 */
const HAIR_THIN = "#b3968a";
const PAPER = "#fffaf0";
const CHEEK = "#ee9a8f";
const LINE = { stroke: INK, strokeWidth: 1.5, strokeLinejoin: "round", strokeLinecap: "round" } as const;
const THIN = { fill: "none", stroke: INK, strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** eyes を渡すと、ふつうの点の目の代わりに描く */
type Look = { back?: ReactNode; front: ReactNode; eyes?: ReactNode };

// ----- 乳児：横に広い大きな頭、目と口は低い所、スタイ -----
const baby = (cloth: string, { back, front, eyes }: Look) => (
  <>
    {back}
    <path d="M11 47 Q11 36 24 36 Q37 36 37 47 Z" fill={cloth} {...LINE} />
    <ellipse cx="8.6" cy="26" rx="2.4" ry="3" fill={SKIN} {...LINE} />
    <ellipse cx="39.4" cy="26" rx="2.4" ry="3" fill={SKIN} {...LINE} />
    <path d="M24 8 C34 8 40 15 40 24 C40 33 33 37.5 24 37.5 C15 37.5 8 33 8 24 C8 15 14 8 24 8 Z" fill={SKIN} {...LINE} />
    <path d="M17.5 37 Q24 39 30.5 37 Q31.5 44.5 24 44.5 Q16.5 44.5 17.5 37 Z" fill={PAPER} {...LINE} />
    {front}
    {eyes ?? (
      <>
        <circle cx="17" cy="27" r="1.7" fill={INK} />
        <circle cx="31" cy="27" r="1.7" fill={INK} />
      </>
    )}
    <ellipse cx="13.4" cy="31" rx="2.7" ry="1.8" fill={CHEEK} opacity="0.7" />
    <ellipse cx="34.6" cy="31" rx="2.7" ry="1.8" fill={CHEEK} opacity="0.7" />
    <path d="M22 31 Q24 33 26 31" {...THIN} />
  </>
);

// ----- 幼児：まるい顔、園服（丸いえり） -----
const kid = (cloth: string, { back, front, eyes }: Look) => (
  <>
    {back}
    <path d="M8.5 47 Q9 36 24 35 Q39 36 39.5 47 Z" fill={cloth} {...LINE} />
    <circle cx="10.4" cy="23" r="2.4" fill={SKIN} {...LINE} />
    <circle cx="37.6" cy="23" r="2.4" fill={SKIN} {...LINE} />
    <circle cx="24" cy="21.5" r="13.8" fill={SKIN} {...LINE} />
    <path d="M24 36 Q20 41.5 15.5 38.5 Q16 35.5 18 34 Q21 35.4 24 35.4 Q27 35.4 30 34 Q32 35.5 32.5 38.5 Q28 41.5 24 36 Z" fill={PAPER} {...LINE} />
    <circle cx="24" cy="43.5" r="1" fill={INK} />
    {front}
    {eyes ?? (
      <>
        <circle cx="18.6" cy="23.6" r="1.5" fill={INK} />
        <circle cx="29.4" cy="23.6" r="1.5" fill={INK} />
      </>
    )}
    <ellipse cx="15.2" cy="27.4" rx="2.3" ry="1.5" fill={CHEEK} opacity="0.7" />
    <ellipse cx="32.8" cy="27.4" rx="2.3" ry="1.5" fill={CHEEK} opacity="0.7" />
    <path d="M20.8 27.6 Q24 31.2 27.2 27.6" {...THIN} />
  </>
);

// ----- 児童：面長で目が高め、首と肩、ランドセルの肩ひも -----
const school = (cloth: string, { back, front }: Look, extra?: ReactNode) => (
  <>
    <g transform="translate(0 2)">{back}</g>
    <path d="M5.5 47 Q6 37.5 15 36 L24 34.5 L33 36 Q42 37.5 42.5 47 Z" fill={cloth} {...LINE} />
    <path d="M12 47 V37 L15.6 35.9 V47 Z M36 47 V37 L32.4 35.9 V47 Z" fill="#b5694d" {...LINE} strokeWidth={1.2} />
    <path d="M20.6 30 V36 Q24 39.4 27.4 36 V30 Z" fill={SKIN} {...LINE} />
    <g transform="translate(0 2)">
    <ellipse cx="13.4" cy="20.6" rx="1.9" ry="2.6" fill={SKIN} {...LINE} />
    <ellipse cx="34.6" cy="20.6" rx="1.9" ry="2.6" fill={SKIN} {...LINE} />
    <path d="M24 5.5 C31 5.5 34.6 10.5 34.6 18 C34.8 27.4 30.6 32.6 24 32.6 C17.4 32.6 13.2 27.4 13.4 18 C13.4 10.5 17 5.5 24 5.5 Z" fill={SKIN} {...LINE} />
    {front}
    <ellipse cx="19.4" cy="21" rx="1.5" ry="1.8" fill={INK} />
    <ellipse cx="28.6" cy="21" rx="1.5" ry="1.8" fill={INK} />
    <ellipse cx="17.2" cy="24.4" rx="1.9" ry="1.2" fill={CHEEK} opacity="0.55" />
    <ellipse cx="30.8" cy="24.4" rx="1.9" ry="1.2" fill={CHEEK} opacity="0.55" />
    <path d="M21.2 26.6 Q24 29.4 26.8 26.6" {...THIN} />
    {extra}
    </g>
  </>
);

/** 髪・リボンなどの1つの形 */
const shape = (d: string, fill: string) => <path d={d} fill={fill} {...LINE} />;
/** 色の付いた線（縁取りつき） */
const strand = (d: string, color: string) => (
  <>
    <path d={d} {...THIN} strokeWidth={3.8} />
    <path d={d} {...THIN} stroke={color} strokeWidth={1.8} />
  </>
);

const glasses = (
  <>
    <circle cx="19.2" cy="21" r="3.8" fill="none" stroke={INK} strokeWidth="1.2" />
    <circle cx="28.8" cy="21" r="3.8" fill="none" stroke={INK} strokeWidth="1.2" />
    <path d="M22.9 20.4 Q24 19.6 25.1 20.4" {...THIN} strokeWidth={1.2} />
  </>
);
const happyKidEyes = <path d="M16.4 24.4 Q18.6 21.4 20.8 24.4 M27.2 24.4 Q29.4 21.4 31.6 24.4" {...THIN} />;
const dot = (cx: number, cy: number, r: number, fill: string) => <circle cx={cx} cy={cy} r={r} fill={fill} {...LINE} strokeWidth={1.2} />;

const DRAW: Record<FaceKey, (hair: string, cloth: string) => ReactNode> = {
  babyCurl: (h, c) => baby(c, { front: strand("M24 8.6 C18.5 11 20 17 24 16.6 C27.4 16.2 27 12.2 24 12.8", h) }),
  babySoft: (h, c) => baby(c, { front: shape("M8.6 20.5 C10 11.5 16 7.4 24 7.4 C32 7.4 38 11.5 39.4 20.5 C34 18.6 31 15 24 15 C17 15 14 18.6 8.6 20.5 Z", h) }),
  babySpike: (h, c) => baby(c, { front: shape("M12.4 13.4 Q13.4 9.6 11.6 7.4 Q16 7.4 18 8.6 Q19 5.4 17.8 3.4 Q22 4.4 23.6 7.4 Q25.6 4.6 25.4 2.6 Q29.4 5 29.8 8.4 Q32.6 7 36 7.4 Q34.4 10 35.6 13.4 Q31.6 12.6 29.6 15 Q26.6 13 24 15.4 Q21.4 13 18.4 15 Q16.4 12.6 12.4 13.4 Z", h) }),
  babyFountain: (h, c) =>
    baby(c, {
      back: shape("M24 9 C18 6.5 15.6 3.6 17 1.6 C19.4 1 21.4 2.4 22 3.4 C22.6 1.6 25.4 1.6 26 3.4 C26.6 2.4 28.6 1 31 1.6 C32.4 3.6 30 6.5 24 9 Z", h),
      front: (
        <>
          {shape("M9.4 18 C11.6 11.4 17 7.6 24 7.6 C31 7.6 36.4 11.4 38.6 18 C33 17.6 28 15.4 24 10.6 C20 15.4 15 17.6 9.4 18 Z", h)}
          <ellipse cx="24" cy="8" rx="2.8" ry="1.7" fill={c} {...LINE} strokeWidth={1.2} />
        </>
      ),
    }),
  babyRibbon: (h, c) =>
    baby(c, {
      front: (
        <>
          {shape("M12 13.4 C15 9.4 19 7.6 24 7.6 C29 7.6 33 9.4 36 13.4 Q24 10.8 12 13.4 Z", h)}
          {shape("M9.4 17.6 Q24 12 38.6 17.6 L39.4 20.4 Q24 14.8 8.6 20.4 Z", c)}
          {shape("M31 14.6 L24.8 10 Q23.6 14.4 25.2 18.6 Z M31 14.6 L37 10.6 Q38.6 15 36.6 19 Z", c)}
          <circle cx="31" cy="14.6" r="1.7" fill={PAPER} {...LINE} strokeWidth={1.2} />
        </>
      ),
    }),
  babyWavy: (h, c) =>
    baby(c, {
      back: shape("M9 28 Q4.6 28.4 5.4 24.4 Q2.8 21 6.4 18.4 H41.6 Q45.2 21 42.6 24.4 Q43.4 28.4 39 28 Z", h),
      front: shape("M8.2 21.6 Q5.6 17.4 9.8 15 Q10 9.8 15 9.6 Q18 5.4 22 7.4 Q26 5.4 30 7.6 Q35.4 7.4 36.6 12.6 Q42 15.6 39.8 21.6 Q36.6 21 35 17.8 Q31.6 18.6 29.8 15.4 Q26.6 17.6 24 15 Q21.4 17.6 18.2 15.4 Q16.4 18.6 13 17.8 Q11.4 21 8.2 21.6 Z", h),
    }),

  kidShort: (h, c) => kid(c, { front: shape("M10.2 21.6 C8.6 11 15 5.8 24 5.8 C33 5.8 39.4 11 37.8 21.6 Q35.4 19.6 34.6 16.4 Q31 17.6 28.6 15.6 Q25.6 17.8 22.4 15.4 Q19.4 18 16 15.8 Q13.4 17 13 19.4 Q11.8 20.6 10.2 21.6 Z", h) }),
  kidMash: (h, c) => kid(c, { front: shape("M9 24.4 C6.6 11 14 5 24 5 C34 5 41.4 11 39 24.4 Q36.6 24.6 35.4 20.4 Q24 17.4 12.6 20.4 Q11.4 24.6 9 24.4 Z", h) }),
  kidCap: (h, c) =>
    kid(c, {
      front: (
        <>
          {shape("M10.2 22.6 Q9.6 18 11.4 15.6 H36.6 Q38.4 18 37.8 22.6 Q35.6 20.6 34.8 18 H13.2 Q12.4 20.6 10.2 22.6 Z", h)}
          {shape("M11.4 15 C11.8 7.6 17 4.2 24 4.2 C31 4.2 36.2 7.6 36.6 15 Z", "#f1ce6a")}
          {shape("M5.6 17 Q24 10.4 42.4 17 Q42 19.4 39 18.8 Q24 14.6 9 18.8 Q6 19.4 5.6 17 Z", "#f1ce6a")}
        </>
      ),
    }),
  kidBob: (h, c) =>
    kid(c, {
      back: shape("M7.8 31.4 C6.6 23 8.4 16 13 11 H35 C39.6 16 41.4 23 40.2 31.4 Q36 33.4 32 32 H16 Q12 33.4 7.8 31.4 Z", h),
      front: shape("M10 24.6 C8 11.6 14.4 5.6 24 5.6 C33.6 5.6 40 11.6 38 24.6 Q36 22 35.6 18.4 H12.4 Q12 22 10 24.6 Z", h),
    }),
  kidTwin: (h, c) =>
    kid(c, {
      back: shape("M11 18 Q2.6 15.6 3 23.6 Q3.2 30.6 7.4 32 Q11.6 28 11.6 21 Z M37 18 Q45.4 15.6 45 23.6 Q44.8 30.6 40.6 32 Q36.4 28 36.4 21 Z", h),
      front: (
        <>
          {shape("M10.2 21 C8.8 11 15 5.8 24 5.8 C33 5.8 39.2 11 37.8 21 Q30 19.4 24 11.4 Q18 19.4 10.2 21 Z", h)}
          <circle cx="9.8" cy="19.4" r="2" fill={c} {...LINE} strokeWidth={1.2} />
          <circle cx="38.2" cy="19.4" r="2" fill={c} {...LINE} strokeWidth={1.2} />
        </>
      ),
    }),
  kidBun: (h, c) =>
    kid(c, {
      back: (
        <>
          <circle cx="13" cy="7.4" r="5" fill={h} {...LINE} />
          <circle cx="35" cy="7.4" r="5" fill={h} {...LINE} />
        </>
      ),
      front: shape("M10.2 21.4 C8.8 11 15 6 24 6 C33 6 39.2 11 37.8 21.4 Q36 19.4 35.4 17 Q24 14.4 12.6 17 Q12 19.4 10.2 21.4 Z", h),
    }),

  schoolPart: (h, c) => school(c, { front: shape("M13 19.4 C10.8 8.4 16 3.4 24.6 3.4 C33 3.4 37.2 8.6 35 19.4 Q33.4 17.6 33 14 Q24.6 14.6 19.4 9.6 Q18.6 13.4 15 14.8 Q14.6 17.6 13 19.4 Z", h) }),
  schoolSpike: (h, c) => school(c, { front: shape("M13 19 Q11.4 14.6 12 11.6 L9.6 9 L13.8 7.6 L13.6 3.4 L18.4 4.6 L20.8 0.9 L24.6 3.6 L29 1 L30.4 4.8 L35 4.2 L34.4 8.2 L38.2 10 L35.8 12.4 Q36.4 15 35 19 L33 14.4 L29.6 15.4 L27.4 12.2 L23.6 15.2 L20.8 12.2 L18 15.2 L15 14 Z", h) }),
  schoolGlasses: (h, c) =>
    school(
      c,
      { front: shape("M13 20 C10.6 8.4 16 3.6 24 3.6 C32 3.6 37.4 8.4 35 20 Q33.4 18 33.2 14.4 Q28 12.6 24 14.4 Q20 12.6 14.8 14.4 Q14.6 18 13 20 Z", h) },
      glasses,
    ),
  schoolLong: (h, c) =>
    school(c, {
      back: shape("M10.4 40.6 C8.6 30 10.4 19 15 10 H33 C37.6 19 39.4 30 37.6 40.6 Q33 42 30 40 H18 Q15 42 10.4 40.6 Z", h),
      front: shape("M13 22 C10.6 9 16 3.8 24 3.8 C32 3.8 37.4 9 35 22 Q32.4 18.6 31.6 13.6 Q26 13.4 22.4 9.4 Q20.6 14 15.8 15.4 Q15.2 19 13 22 Z", h),
    }),
  schoolPony: (h, c) =>
    school(c, {
      back: (
        <>
          {shape("M31 7 Q40 2.6 43 11 Q45.4 20 40.6 28.6 Q38.4 27.4 38.4 24 Q36 18 34 12 Z", h)}
        </>
      ),
      front: (
        <>
          {shape("M13.2 19.6 C11 9 16 3.8 24 3.8 C32 3.8 37 9 34.8 19.6 Q33.2 17 32.6 13.4 Q24 9.4 15.4 13.4 Q14.8 17 13.2 19.6 Z", h)}
          <circle cx="34.4" cy="8.2" r="2.1" fill={c} {...LINE} strokeWidth={1.2} />
        </>
      ),
    }),
  schoolBraid: (h, c) =>
    school(c, {
      front: (
        <>
          {shape("M13 21 C10.6 9 16 3.8 24 3.8 C32 3.8 37.4 9 35 21 Q28.6 17.6 24 9.4 Q19.4 17.6 13 21 Z", h)}
          {[12.2, 35.8].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="25" rx="2.9" ry="2.5" fill={h} {...LINE} strokeWidth={1.3} />
              <ellipse cx={x} cy="29.4" rx="2.7" ry="2.5" fill={h} {...LINE} strokeWidth={1.3} />
              <ellipse cx={x} cy="33.6" rx="2.5" ry="2.4" fill={h} {...LINE} strokeWidth={1.3} />
              <path d={`M${x} 37 L${x - 2.2} 41 H${x + 2.2} Z`} fill={h} {...LINE} strokeWidth={1.3} />
              <circle cx={x} cy="36.6" r="1.6" fill={PAPER} {...LINE} strokeWidth={1.1} />
            </g>
          ))}
        </>
      ),
    }),

  babyFew: (h, c) => baby(c, { front: <path d="M20 12.6 Q19.4 8.6 17 6.6 M24 12 Q24.4 7.6 23 4.8 M28 12.6 Q29.6 9 29.4 6" {...THIN} stroke={h} strokeWidth={2} /> }),
  babySleep: (h, c) =>
    baby(c, {
      front: shape("M8.6 20.5 C10 11.5 16 7.4 24 7.4 C32 7.4 38 11.5 39.4 20.5 Q33 19 30 14 Q24 18.6 13.6 16.4 Q11.4 19 8.6 20.5 Z", h),
      eyes: <path d="M14.4 26.4 Q17 29.4 19.6 26.4 M28.4 26.4 Q31 29.4 33.6 26.4" {...THIN} />,
    }),
  babyKnit: (h, c) =>
    baby(c, {
      front: (
        <>
          {shape("M10 17.6 C11 9 16 5.6 24 5.6 C32 5.6 37 9 38 17.6 Z", c)}
          {shape("M8.4 15.4 Q24 10.4 39.6 15.4 Q41 18.4 39.8 21 Q24 15.8 8.2 21 Q7 18.4 8.4 15.4 Z", PAPER)}
          {dot(24, 4.4, 3, PAPER)}
        </>
      ),
    }),
  babyTwin: (h, c) =>
    baby(c, {
      back: shape("M12.4 13 Q4.4 12.4 5 5.6 Q10.4 4.6 14.6 10.4 Z M35.6 13 Q43.6 12.4 43 5.6 Q37.6 4.6 33.4 10.4 Z", h),
      front: (
        <>
          {shape("M9 19 C10.6 11.6 16.4 7.6 24 7.6 C31.6 7.6 37.4 11.6 39 19 Q33.6 13.8 24 14.4 Q14.4 13.8 9 19 Z", h)}
          {dot(12.6, 12, 1.9, c)}
          {dot(35.4, 12, 1.9, c)}
        </>
      ),
    }),
  babyFlower: (h, c) =>
    baby(c, {
      front: (
        <>
          {shape("M8.6 20.5 C10 11.5 16 7.4 24 7.4 C32 7.4 38 11.5 39.4 20.5 Q35 14.6 24 14.4 Q13 14.6 8.6 20.5 Z", h)}
          {[0, 72, 144, 216, 288].map((r) => (
            <ellipse key={r} cx="14.6" cy="9.4" rx="2.2" ry="2.8" transform={`rotate(${r} 14.6 12.4)`} fill={c} {...LINE} strokeWidth={1.1} />
          ))}
          {dot(14.6, 12.4, 1.7, "#f1ce6a")}
        </>
      ),
    }),
  babyBonnet: (h, c) =>
    baby(c, {
      back: shape("M24 3.6 C36 3.6 43.6 12 43 24 Q42.6 32 37 36 H11 Q5.4 32 5 24 C4.4 12 12 3.6 24 3.6 Z", c),
      front: (
        <>
          {shape("M18.4 13.4 Q24 9 29.6 13.4 Q27.4 17.4 24 14.8 Q20.6 17.4 18.4 13.4 Z", h)}
          {shape("M7.8 25 C6.6 13 14 7 24 7 C34 7 41.4 13 40.2 25 Q38.4 25.8 37.6 23.4 C37.4 15 32 10.8 24 10.8 C16 10.8 10.6 15 10.4 23.4 Q9.6 25.8 7.8 25 Z", PAPER)}
        </>
      ),
    }),

  kidCurly: (h, c) => kid(c, { front: shape("M10.2 22.4 Q6 20.4 8.4 16.6 Q6.6 11.6 11.4 10.6 Q12.4 5 17.6 6 Q21 1.8 24.8 4.8 Q30 2.2 32 6.6 Q37.6 6.6 37.4 11.6 Q41.4 13.6 39.4 17.6 Q41 21 37.8 22.4 Q35 21.4 34.4 18.4 Q31 19.4 29.4 16.2 Q26.6 18.8 24 16.2 Q21.4 18.8 18.6 16.2 Q17 19.4 13.6 18.4 Q13 21.4 10.2 22.4 Z", h), eyes: happyKidEyes }),
  kidBuzz: (_h, c) => kid(c, { front: shape("M10.4 20 C10 11.6 16 7.4 24 7.4 C32 7.4 38 11.6 37.6 20 Q35.6 17.6 34 13.8 Q24 11.6 14 13.8 Q12.4 17.6 10.4 20 Z", HAIR_THIN) }),
  kidBaseball: (h, c) =>
    kid(c, {
      front: (
        <>
          {shape("M10.2 22.6 Q9.6 18 11.4 15.6 H36.6 Q38.4 18 37.8 22.6 Q35.6 20.6 34.8 18 H13.2 Q12.4 20.6 10.2 22.6 Z", h)}
          {shape("M10.4 16.4 C10.4 7.6 16.4 4 24 4 C31.6 4 37.6 7.6 37.6 16.4 Z", c)}
          {shape("M11 15.4 Q24 9.8 37 15.4 Q40.4 18.6 37.4 19.4 Q24 15 10.6 19.4 Q7.6 18.6 11 15.4 Z", PAPER)}
          {dot(24, 8.6, 2, PAPER)}
        </>
      ),
    }),
  kidBand: (h, c) =>
    kid(c, {
      back: shape("M7.6 35 C5.8 24 8 16 13 11 H35 C40 16 42.2 24 40.4 35 Q36 37 32 35 H16 Q12 37 7.6 35 Z", h),
      front: (
        <>
          {shape("M10 23 C8 11.4 14.4 5.6 24 5.6 C33.6 5.6 40 11.4 38 23 Q34.6 19.6 33.4 15.4 Q24 19 14.6 15.4 Q13.4 19.6 10 23 Z", h)}
          {shape("M10.6 14.6 C13 8.4 18 6.4 24 6.4 C30 6.4 35 8.4 37.4 14.6 L35.8 16.4 C33 11.4 29 9.8 24 9.8 C19 9.8 15 11.4 12.2 16.4 Z", c)}
        </>
      ),
    }),
  kidTop: (h, c) =>
    kid(c, {
      back: shape("M24 8 Q15.4 8 15 1.8 Q20 -0.2 24 3.4 Q28 -0.2 33 1.8 Q32.6 8 24 8 Z", h),
      front: (
        <>
          {shape("M10.2 23 C8.6 11 15 6 24 6 C33 6 39.4 11 37.8 23 Q35.4 21 35 17.6 Q31.6 18.4 29.4 16 Q24 18.6 18.6 16 Q16.4 18.4 13 17.6 Q12.6 21 10.2 23 Z", h)}
          <ellipse cx="24" cy="6.6" rx="2.9" ry="1.7" fill={c} {...LINE} strokeWidth={1.2} />
        </>
      ),
      eyes: happyKidEyes,
    }),
  kidWavy: (h, c) =>
    kid(c, {
      back: shape("M12 12 Q5.4 15 7.6 20 Q3.4 23.6 6.6 27.6 Q3.6 32 8 34.6 Q11 38 15.4 35 H32.6 Q37 38 40 34.6 Q44.4 32 41.4 27.6 Q44.6 23.6 40.4 20 Q42.6 15 36 12 Z", h),
      front: (
        <>
          {shape("M10.2 22 C8.6 11 15 5.6 24 5.6 C33 5.6 39.4 11 37.8 22 Q33 20.6 31 14.6 Q24 19 15.4 16.8 Q13.6 20.6 10.2 22 Z", h)}
          {shape("M33 11.6 L28.8 8.6 Q28 11.8 29.2 14.8 Z M33 11.6 L37.4 9.4 Q38.4 12.4 36.6 15.2 Z", c)}
          {dot(33, 11.6, 1.3, PAPER)}
        </>
      ),
    }),

  schoolCurly: (h, c) => school(c, { front: shape("M13 20 Q9.4 18.4 11.4 15 Q9.6 10.8 13.6 9.4 Q14 4.8 18.4 5 Q21 1.2 24.8 3.4 Q29 1 31 4.8 Q35.4 5 34.8 9.6 Q38.4 11.4 36.6 15 Q38.4 18.4 35 20 Q33.2 18.6 33 15.6 Q30 16.6 28.4 13.8 Q26.2 16 24 13.8 Q21.8 16 19.6 13.8 Q18 16.6 15 15.6 Q14.8 18.6 13 20 Z", h) }),
  schoolBuzz: (_h, c) => school(c, { front: shape("M13 18.4 C11.8 8.6 16.4 4.6 24 4.6 C31.6 4.6 36.2 8.6 35 18.4 Q33.4 16 32.6 11.4 Q24 9.6 15.4 11.4 Q14.6 16 13 18.4 Z", HAIR_THIN) }),
  schoolBaseball: (h, c) =>
    school(c, {
      front: (
        <>
          {shape("M13 20.4 Q12.2 16.4 13.6 13.4 H34.4 Q35.8 16.4 35 20.4 Q33.2 18.4 32.8 15.4 H15.2 Q14.8 18.4 13 20.4 Z", h)}
          {shape("M12.6 13.8 C12.6 6 17 2.6 24 2.6 C31 2.6 35.4 6 35.4 13.8 Z", c)}
          {shape("M13 12.8 Q24 8 35 12.8 Q38.2 15.8 35.4 16.6 Q24 12.8 12.6 16.6 Q9.8 15.8 13 12.8 Z", PAPER)}
          {dot(24, 6.6, 1.8, PAPER)}
        </>
      ),
    }),
  schoolBob: (h, c) =>
    school(c, {
      back: shape("M10 30.4 C8.8 22 10.4 14 15 9 H33 C37.6 14 39.2 22 38 30.4 Q34.4 32.6 31 30.6 H17 Q13.6 32.6 10 30.4 Z", h),
      front: (
        <>
          {shape("M13 22 C10.6 9 16 3.8 24 3.8 C32 3.8 37.4 9 35 22 Q32.8 19 32.4 14.6 Q24 16.4 17.6 11.6 Q17 17.4 13 22 Z", h)}
          <path d="M14.6 13.6 L19 10.6" {...THIN} strokeWidth={4} />
          <path d="M14.6 13.6 L19 10.6" {...THIN} stroke={c} strokeWidth={2} />
        </>
      ),
    }),
  schoolBun: (h, c) =>
    school(c, {
      back: <circle cx="24" cy="3" r="3.9" fill={h} {...LINE} />,
      front: (
        <>
          {shape("M13.2 20 C11 9 16 4.2 24 4.2 C32 4.2 37 9 34.8 20 Q33.4 17 32.8 13 Q28 12.6 24 9.4 Q20 12.6 15.2 13 Q14.6 17 13.2 20 Z", h)}
          <ellipse cx="24" cy="5" rx="3.6" ry="1.5" fill={c} {...LINE} strokeWidth={1.2} />
        </>
      ),
    }),
  schoolGirlGlasses: (h, c) =>
    school(
      c,
      {
        back: shape("M10 30.4 C8.8 22 10.4 14 15 9 H33 C37.6 14 39.2 22 38 30.4 Q34.4 32.6 31 30.6 H17 Q13.6 32.6 10 30.4 Z", h),
        front: shape("M13 22 C10.6 9 16 3.8 24 3.8 C32 3.8 37.4 9 35 22 Q33 19 33 14.8 Q24 13 15 14.8 Q15 19 13 22 Z", h),
      },
      glasses,
    ),
};

/** color は子どもの色（服とリボンに付く） */
export function ChildFace({ color, face, size = 28 }: { color: string; face: FaceKey; size?: number }) {
  return (
    <svg aria-hidden viewBox="0 0 48 48" width={size} height={size} className="shrink-0" data-face={face}>
      {DRAW[face](HAIR, color)}
    </svg>
  );
}
