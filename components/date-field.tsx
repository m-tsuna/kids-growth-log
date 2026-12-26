"use client";

// 日付の欄：年・月・日を別々に選ぶ
// ブラウザの日付欄（input type="date"）は、カレンダーが1か月ずつしか動かず、キーボードでも入れにくかったので使わない。
// 3つそろうまでは親に "" を渡すので、途中の日付のまま保存されることはない。

import { useState } from "react";
import { LABEL } from "@/components/ui";
import { daysInMonth, isValidYmd, parseYmd } from "@/lib/age";

/** 年の一覧に出す年数（今年からさかのぼる） */
const YEARS_BACK = 20;

type Props = {
  id: string;
  label: string;
  /** 最初の値 "YYYY-MM-DD"（まだなら ""）。あとから外で変えるときは key を変えて作り直す */
  value: string;
  onChange: (value: string) => void;
  /** 今日 "YYYY-MM-DD"（年の一覧の一番新しい年に使う） */
  today: string;
};

type Parts = { y: string; m: string; d: string };

function split(value: string): Parts {
  const p = parseYmd(value);
  return p ? { y: String(p.y), m: String(p.m), d: String(p.d) } : { y: "", m: "", d: "" };
}

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

export function DateField({ id, label, value, onChange, today }: Props) {
  const [parts, setParts] = useState<Parts>(() => split(value));

  const thisYear = Number(today.slice(0, 4));
  const years = range(thisYear - YEARS_BACK, thisYear).reverse();
  // 読み込んだ CSV の古い日付なども、直すときに消えないよう一覧に足す
  if (parts.y !== "" && !years.includes(Number(parts.y))) {
    years.push(Number(parts.y));
    years.sort((a, b) => b - a);
  }
  // 年がまだなら、うるう年と同じ日数（2月は29日まで）を出す
  const lastDay = parts.m === "" ? 31 : daysInMonth(parts.y === "" ? 2000 : Number(parts.y), Number(parts.m));

  function change(patch: Partial<Parts>) {
    const next = { ...parts, ...patch };
    // 31日を選んだあとに2月へ変えたときなど、その月に無い日は選び直してもらう（勝手に別の日にしない）
    if (next.m !== "" && next.d !== "" && Number(next.d) > daysInMonth(next.y === "" ? 2000 : Number(next.y), Number(next.m))) next.d = "";
    setParts(next);
    const ymd = `${next.y}-${next.m.padStart(2, "0")}-${next.d.padStart(2, "0")}`;
    onChange(isValidYmd(ymd) ? ymd : "");
  }

  const missing = [parts.y === "" && "年", parts.m === "" && "月", parts.d === "" && "日"].filter(Boolean);

  return (
    <fieldset>
      <legend className={LABEL}>{label}</legend>
      <div className="grid grid-cols-[1.4fr_1fr_1fr] gap-2">
        <PartSelect id={`${id}-y`} name={`${label}の年`} unit="年" value={parts.y} options={years} onChange={(y) => change({ y })} />
        <PartSelect id={`${id}-m`} name={`${label}の月`} unit="月" value={parts.m} options={range(1, 12)} onChange={(m) => change({ m })} />
        <PartSelect id={`${id}-d`} name={`${label}の日`} unit="日" value={parts.d} options={range(1, lastDay)} onChange={(d) => change({ d })} />
      </div>
      {missing.length > 0 && missing.length < 3 && <p className="mt-1 text-sm text-mustard-deep">{missing.join("・")}も選んでください</p>}
    </fieldset>
  );
}

function PartSelect(props: { id: string; name: string; unit: string; value: string; options: number[]; onChange: (v: string) => void }) {
  return (
    <select
      id={props.id}
      aria-label={props.name}
      value={props.value}
      onChange={(e) => props.onChange(e.currentTarget.value)}
      className={`h-12 w-full min-w-0 rounded-2xl border-2 border-line bg-white px-2 text-base focus:border-teal focus:outline-none ${props.value === "" ? "text-sub" : "text-ink"}`}
    >
      <option value="" disabled>
        {props.unit}
      </option>
      {props.options.map((n) => (
        <option key={n} value={n}>
          {n}
          {props.unit}
        </option>
      ))}
    </select>
  );
}
