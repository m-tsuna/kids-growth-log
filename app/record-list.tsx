"use client";

// 記録の一覧（F-12）：日付・月齢・値を新しい順に並べる。行を押すと直す画面へ

import Link from "next/link";
import { useState } from "react";
import { BTN_SECONDARY, CARD } from "@/components/ui";
import { formatAge } from "@/lib/age";
import { MEASURES, MEASURE_LABEL, formatValue, type Child, type GrowthRecord } from "@/lib/types";

/** 最初に出す件数 */
const FIRST_COUNT = 5;

export function RecordList({ child, records, onOpen }: { child: Child; records: GrowthRecord[]; onOpen: () => void }) {
  const [showAll, setShowAll] = useState(false);
  if (records.length === 0) return null;
  const shown = showAll ? records : records.slice(0, FIRST_COUNT);
  return (
    <section className={CARD} data-testid="record-list">
      <h2 className="font-bold text-ink">{child.name}の記録の一覧</h2>
      <p className="mb-2 text-xs text-sub">押すと、直したり消したりできます</p>
      <ul className="divide-y-2 divide-line">
        {shown.map((r) => {
          const age = formatAge(child.birth, r.date);
          return (
            <li key={r.id}>
              <Link href={`/record?edit=${r.id}`} onClick={onOpen} className="flex min-h-14 items-center gap-2 py-2">
                <span className="w-24 shrink-0 text-sm">
                  {r.date.replaceAll("-", "/")}
                  <span className="block text-xs text-sub">{age === "—" ? "生まれる前" : age}</span>
                </span>
                <span className="flex min-w-0 flex-1 flex-wrap gap-x-3 text-sm">
                  {MEASURES.filter((k) => r[k] !== undefined).map((k) => (
                    <span key={k} className="whitespace-nowrap">
                      <span className="text-xs text-sub">{k === "foot" ? "足" : MEASURE_LABEL[k].name}</span> <span className="font-bold">{formatValue(k, r[k]!)}</span>
                      <span className="text-xs">{MEASURE_LABEL[k].unit}</span>
                    </span>
                  ))}
                </span>
                <span aria-hidden className="shrink-0 text-sub">
                  ›
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {records.length > FIRST_COUNT && (
        <button type="button" aria-expanded={showAll} onClick={() => setShowAll(!showAll)} className={`mt-3 ${BTN_SECONDARY}`}>
          {showAll ? "新しい5件だけにする" : `すべて見る（${records.length}件）`}
        </button>
      )}
    </section>
  );
}
