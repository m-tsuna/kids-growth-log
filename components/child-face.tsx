// 子どものマーク：絵本のような素朴な線画。選んだ顔（lib/faces.ts）に、選んだ色の髪・耳・帽子が付く

import type { ReactNode } from "react";
import { DEFAULT_FACE, type FaceKey } from "@/lib/faces";

const INK = "#3e4645";
const SKIN = "#f8d9c2";
const LINE = { stroke: INK, strokeWidth: 1.6, strokeLinejoin: "round", strokeLinecap: "round" } as const;
const THIN = { fill: "none", stroke: INK, strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

// ----- 部品：目・口・ほっぺ -----
const dotEyes = (
  <>
    <circle cx="15" cy="24" r="1.6" fill={INK} />
    <circle cx="25" cy="24" r="1.6" fill={INK} />
  </>
);
const happyEyes = <path d="M12.8 24.6 Q15 21.8 17.2 24.6 M22.8 24.6 Q25 21.8 27.2 24.6" {...THIN} />;
const sleepEyes = <path d="M12.8 23.6 Q15 26 17.2 23.6 M22.8 23.6 Q25 26 27.2 23.6" {...THIN} />;
const smile = <path d="M17.2 28.6 Q20 31 22.8 28.6" {...THIN} />;
const bigSmile = <path d="M16.2 28 H23.8 Q23.2 33 20 33 Q16.8 33 16.2 28 Z" fill="#c9604f" {...LINE} strokeWidth={1.4} />;
const cheeks = (
  <>
    <ellipse cx="11.8" cy="28" rx="2.4" ry="1.6" fill="#ee9a8f" opacity="0.75" />
    <ellipse cx="28.2" cy="28" rx="2.4" ry="1.6" fill="#ee9a8f" opacity="0.75" />
  </>
);
/** 動物の鼻と口 */
const muzzle = (
  <>
    <ellipse cx="20" cy="26.6" rx="1.9" ry="1.3" fill={INK} />
    <path d="M20 27.8 V29 M17.4 29 Q18.8 30.8 20 29 Q21.2 30.8 22.6 29" {...THIN} strokeWidth={1.3} />
  </>
);

// ----- 部品：頭と髪 -----
const head = <circle cx="20" cy="22" r="14" fill={SKIN} {...LINE} />;
const shortHair = (c: string) => <path d="M6.2 21 A13.8 13.8 0 0 1 33.8 21 Q27.5 14.5 20 17.5 Q12.5 14.5 6.2 21 Z" fill={c} {...LINE} />;
const bangs = (c: string) => <path d="M6.2 20 A13.8 13.8 0 0 1 33.8 20 Q20 16.5 6.2 20 Z" fill={c} {...LINE} />;
const child = (c: string, face: ReactNode) => (
  <>
    {head}
    {shortHair(c)}
    {face}
    {cheeks}
  </>
);
const animal = (fill: string, ears: ReactNode, face: ReactNode) => (
  <>
    {ears}
    <circle cx="20" cy="23" r="13" fill={fill} {...LINE} />
    {face}
    {cheeks}
  </>
);

const DRAW: Record<FaceKey, (c: string) => ReactNode> = {
  nikkori: (c) => child(c, <>{dotEyes}{smile}</>),
  warau: (c) => child(c, <>{happyEyes}{bigSmile}</>),
  wink: (c) => child(c, <><circle cx="15" cy="24" r="1.6" fill={INK} /><path d="M22.8 24.6 Q25 21.8 27.2 24.6" {...THIN} />{smile}</>),
  pero: (c) => child(c, <>{dotEyes}<path d="M19.6 29.6 V31.4 A1.8 1.8 0 0 0 23.2 31.4 V28.6" fill="#ee9a8f" {...LINE} strokeWidth={1.2} /><path d="M16.4 28.4 Q20 31 23.8 28.2" {...THIN} /></>),
  nemui: (c) => child(c, <>{sleepEyes}<circle cx="20" cy="29.6" r="1.2" fill={INK} /><path d="M31 5 H35.5 L31 10 H35.5" {...THIN} strokeWidth={1.3} /></>),
  bikkuri: (c) => child(c, <><circle cx="15" cy="23.6" r="2.3" fill="#fff" {...LINE} strokeWidth={1.2} /><circle cx="25" cy="23.6" r="2.3" fill="#fff" {...LINE} strokeWidth={1.2} /><circle cx="15" cy="23.6" r="1" fill={INK} /><circle cx="25" cy="23.6" r="1" fill={INK} /><ellipse cx="20" cy="30.2" rx="1.8" ry="2.2" fill="#c9604f" {...LINE} strokeWidth={1.2} /></>),
  baby: (c) => (
    <>
      {head}
      <path d="M20 8.4 Q14.5 12 18.5 14.6 Q22.6 16 22 12.4 Q21.4 10.6 19.4 12" {...THIN} stroke={INK} strokeWidth={3.6} />
      <path d="M20 8.4 Q14.5 12 18.5 14.6 Q22.6 16 22 12.4 Q21.4 10.6 19.4 12" {...THIN} stroke={c} strokeWidth={1.8} />
      {dotEyes}
      {cheeks}
      <circle cx="20" cy="29.6" r="3.2" fill={c} {...LINE} strokeWidth={1.3} />
      <circle cx="20" cy="29.6" r="1.2" fill="#fff" {...LINE} strokeWidth={1} />
    </>
  ),
  kuri: (c) => (
    <>
      {head}
      <path d="M6.6 20.5 Q3 17 6.6 14.4 Q5.6 9.6 10.6 9.4 Q12 4.6 16.6 6.4 Q20 2.6 23.4 6.4 Q28 4.6 29.4 9.4 Q34.4 9.6 33.4 14.4 Q37 17 33.4 20.5 Q30.6 20.6 29.6 17.6 Q26.4 19.4 24.4 16.4 Q22 18.8 20 16.4 Q18 18.8 15.6 16.4 Q13.6 19.4 10.4 17.6 Q9.4 20.6 6.6 20.5 Z" fill={c} {...LINE} />
      {dotEyes}
      {smile}
      {cheeks}
    </>
  ),
  okappa: (c) => (
    <>
      <path d="M4.6 31 V20 A15.4 15.4 0 0 1 35.4 20 V31 Q31 33 29 31 H11 Q9 33 4.6 31 Z" fill={c} {...LINE} />
      <path d="M9 18.5 H31 V24 A11 11.6 0 0 1 9 24 Z" fill={SKIN} {...LINE} />
      {dotEyes}
      {smile}
      <ellipse cx="12.4" cy="27.6" rx="2" ry="1.4" fill="#ee9a8f" opacity="0.75" />
      <ellipse cx="27.6" cy="27.6" rx="2" ry="1.4" fill="#ee9a8f" opacity="0.75" />
    </>
  ),
  futatsu: (c) => (
    <>
      <path d="M8 16 Q0.5 14 1.5 22 Q2 28 5.5 28.5 Q8.5 25 8.5 19 Z M32 16 Q39.5 14 38.5 22 Q38 28 34.5 28.5 Q31.5 25 31.5 19 Z" fill={c} {...LINE} />
      {head}
      {shortHair(c)}
      {happyEyes}
      {smile}
      {cheeks}
    </>
  ),
  odango: (c) => (
    <>
      <circle cx="10" cy="8" r="4.8" fill={c} {...LINE} />
      <circle cx="30" cy="8" r="4.8" fill={c} {...LINE} />
      {head}
      {bangs(c)}
      {dotEyes}
      {smile}
      {cheeks}
    </>
  ),
  boushi: (c) => (
    <>
      {head}
      <path d="M7.6 17.4 A12.6 12.6 0 0 1 32.4 17.4 Z" fill={c} {...LINE} />
      <path d="M4.4 17.4 Q20 13.4 35.6 17.4 Q36.4 20.6 33 20.2 Q20 17.4 7 20.2 Q3.6 20.6 4.4 17.4 Z" fill={c} {...LINE} />
      <circle cx="20" cy="5" r="1.8" fill="#fff" {...LINE} strokeWidth={1.3} />
      {dotEyes}
      {smile}
      {cheeks}
    </>
  ),
  kuma: (c) => animal(c, <><circle cx="9.4" cy="12" r="4.8" fill={c} {...LINE} /><circle cx="30.6" cy="12" r="4.8" fill={c} {...LINE} /></>, <><ellipse cx="20" cy="28.4" rx="5.6" ry="4.4" fill="#fffaf0" />{dotEyes}{muzzle}</>),
  usagi: (c) => animal("#fffaf0", <><ellipse cx="14" cy="9" rx="3.6" ry="8" fill="#fffaf0" {...LINE} /><ellipse cx="26" cy="9" rx="3.6" ry="8" fill="#fffaf0" {...LINE} /><ellipse cx="14" cy="9" rx="1.5" ry="5" fill={c} /><ellipse cx="26" cy="9" rx="1.5" ry="5" fill={c} /></>, <>{dotEyes}{muzzle}</>),
  neko: (c) => animal(c, <path d="M8 18 L8.4 6 L17 11 Z M32 18 L31.6 6 L23 11 Z" fill={c} {...LINE} />, <>{dotEyes}{muzzle}<path d="M3.5 25 L9 26 M3.5 30 L9 29 M36.5 25 L31 26 M36.5 30 L31 29" {...THIN} strokeWidth={1.1} /></>),
  inu: (c) => (
    <>
      <circle cx="20" cy="22" r="13" fill="#fffaf0" {...LINE} />
      <path d="M12 11 Q3 9 3.4 20 Q4 28 8.4 27 Q11 22 12 11 Z M28 11 Q37 9 36.6 20 Q36 28 31.6 27 Q29 22 28 11 Z" fill={c} {...LINE} />
      {dotEyes}
      {muzzle}
    </>
  ),
  panda: (c) => animal("#fffaf0", <><circle cx="9.4" cy="12" r="4.6" fill={c} {...LINE} /><circle cx="30.6" cy="12" r="4.6" fill={c} {...LINE} /></>, <><ellipse cx="14.4" cy="24" rx="3.2" ry="3.8" transform="rotate(25 14.4 24)" fill={c} /><ellipse cx="25.6" cy="24" rx="3.2" ry="3.8" transform="rotate(-25 25.6 24)" fill={c} />{dotEyes}{muzzle}</>),
  hiyoko: (c) => animal(c, <path d="M20 11 Q16 7 17.4 4.6 Q20 5 20 8 Q20.6 4 23.4 4.8 Q24 8 20 11 Z" fill={c} {...LINE} />, <>{dotEyes}<path d="M16.6 27.4 Q20 24.6 23.4 27.4 Q20 31.4 16.6 27.4 Z" fill="#f0b95a" {...LINE} strokeWidth={1.3} /></>),
};

export function ChildFace({ color, face = DEFAULT_FACE, size = 28 }: { color: string; face?: FaceKey; size?: number }) {
  return (
    <svg aria-hidden viewBox="0 0 40 40" width={size} height={size} className="shrink-0" data-face={face}>
      {DRAW[face](color)}
    </svg>
  );
}
