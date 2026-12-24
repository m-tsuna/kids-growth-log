"use client";

// 日付の欄（input type="date"）
// 入れかけの日付（年だけなど）は、値が "" のまま変わらず onChange も来ないので、
// keyup・blur でも badInput を見て「途中です」を知らせる（pitfalls/react-nextjs.md の日付欄の項）。

import { useState } from "react";

type Props = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string, incomplete: boolean) => void;
  max?: string;
};

export function DateField({ id, label, value, onChange, max }: Props) {
  const [incomplete, setIncomplete] = useState(false);
  const check = (el: HTMLInputElement) => {
    const bad = el.validity.badInput;
    setIncomplete(bad);
    onChange(el.value, bad);
  };
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-bold text-slate-700">
        {label}
      </label>
      <input
        id={id}
        type="date"
        min="1900-01-01"
        max={max ?? "9999-12-31"}
        value={value}
        onChange={(e) => check(e.currentTarget)}
        onKeyUp={(e) => check(e.currentTarget)}
        onBlur={(e) => check(e.currentTarget)}
        className="block h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-base"
      />
      {incomplete && <p className="mt-1 text-sm text-red-600">日付が途中です → 年・月・日をすべて入れてください</p>}
    </div>
  );
}
