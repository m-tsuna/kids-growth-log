"use client";

// ホーム（F-02・F-05・F-06・F-08）
// 子どもの切り替え → 身長・体重の切り替え → 最新の値と前回からの伸び → 成長曲線 → 最後に書き出した日

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { childColor, useAppData } from "@/components/use-app-data";
import { useToday } from "@/components/use-page-state";
import { GrowthChart, type ChartPoint } from "@/components/growth-chart";
import { ChildFace } from "@/components/child-face";
import { faceOf } from "@/lib/faces";
import { CARD, NOTE_OK, NOTE_WARN } from "@/components/ui";
import { ageInMonths, daysBetween, formatAge, formatInterval } from "@/lib/age";
import { bandPosition, maxTableMonths } from "@/lib/growth";
import { setData } from "@/lib/storage";
import { MEASURE_LABEL, formatValue, type GrowthRecord } from "@/lib/types";

/** 書き出しから何日たったら目立たせるか */
const EXPORT_WARN_DAYS = 30;
const SHOWN = ["height", "weight"] as const; // MVP で見られる項目

export function HomeView() {
  const router = useRouter();
  const params = useSearchParams();
  const { data } = useAppData();
  const today = useToday();
  const [measure, setMeasure] = useState<(typeof SHOWN)[number]>("height");

  // 子どもが1人もいなければ、登録の画面へ案内する
  const noChild = data.children.length === 0;
  useEffect(() => {
    if (noChild) router.replace("/children");
  }, [noChild, router]);
  if (noChild) return <p className="text-sub">子どもの登録の画面に移ります…</p>;

  const childIndex = Math.max(0, data.children.findIndex((c) => c.id === params.get("child")));
  const child = data.children[childIndex];
  const color = childColor(data.children, childIndex);
  const unit = MEASURE_LABEL[measure].unit;

  // この子の、この項目の記録（日付の順）
  const records = data.records
    .filter((r) => r.childId === child.id && r[measure] !== undefined)
    .sort((a, b) => daysBetween(b.date, a.date));
  const latest = records.at(-1);
  const prev = records.at(-2);
  const points: ChartPoint[] = records.flatMap((r) => {
    const m = ageInMonths(child.birth, r.date);
    return m === null ? [] : [{ m, v: r[measure]!, id: r.id }];
  });

  // 横の軸：今の月齢（と記録）が入る長さ。1歳まで・2歳まで・それより先は1歳ごと（表は6歳まで）
  const nowMonths = Math.max(ageInMonths(child.birth, today) ?? 0, ...points.map((p) => p.m));
  const maxMonths = Math.min(nowMonths <= 12 ? 12 : nowMonths <= 24 ? 24 : Math.ceil((nowMonths + 1) / 12) * 12, Math.floor(maxTableMonths(measure, child.sex)));

  const savedId = params.get("saved");
  const saved = data.records.find((r) => r.id === savedId && r.childId === child.id);

  function selectChild(id: string) {
    router.replace(`/?child=${id}`, { scroll: false });
  }
  function undo(record: GrowthRecord) {
    setData({ ...data, records: data.records.filter((r) => r.id !== record.id) });
    router.replace(`/?child=${child.id}`, { scroll: false });
  }

  return (
    <div className="space-y-4">
      {/* 子どもの切り替え */}
      <div className="flex gap-2 overflow-x-auto" role="tablist" aria-label="子ども">
        {data.children.map((c, i) => (
          <button
            key={c.id}
            role="tab"
            aria-selected={c.id === child.id}
            onClick={() => selectChild(c.id)}
            className={`flex h-12 shrink-0 items-center gap-1.5 rounded-full border-2 pl-1.5 pr-4 text-base ${c.id === child.id ? "font-bold text-ink" : "border-line bg-card text-sub"}`}
            style={c.id === child.id ? { backgroundColor: childColor(data.children, i).soft, borderColor: childColor(data.children, i).main } : undefined}
          >
            <ChildFace color={childColor(data.children, i).main} face={faceOf(c, today)} size={34} />
            {c.name}
          </button>
        ))}
        <Link href="/children" aria-label="子どもを登録する" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-[#c9bfa9] text-lg text-sub">
          ＋
        </Link>
      </div>

      {saved && (
        <div role="status" className={`flex items-center justify-between gap-2 px-4 py-3 text-sm ${NOTE_OK}`}>
          <span>✓ {saved.date} の記録を保存しました</span>
          {params.get("new") === "1" && (
            <button onClick={() => undo(saved)} className="min-h-11 shrink-0 rounded-full border-2 border-[#c3dbbf] bg-white px-4 font-bold">
              取り消す
            </button>
          )}
        </div>
      )}

      {/* 身長・体重の切り替え */}
      <div className="grid grid-cols-2 gap-1 rounded-full border-2 border-line bg-card p-1" role="tablist" aria-label="項目">
        {SHOWN.map((k) => (
          <button
            key={k}
            role="tab"
            aria-selected={measure === k}
            onClick={() => setMeasure(k)}
            className={`h-11 rounded-full text-base ${measure === k ? "bg-teal font-bold text-white" : "text-sub"}`}
          >
            {MEASURE_LABEL[k].name}
          </button>
        ))}
      </div>

      {/* 最新の値と前回からの伸び */}
      <section className="relative overflow-hidden rounded-[28px] border-2 p-4 pr-24" style={{ backgroundColor: color.soft, borderColor: color.main }} data-testid="latest" data-band={latest ? (bandPosition(measure, child.sex, ageInMonths(child.birth, latest.date) ?? -1, latest[measure]!) ?? "") : ""}>
        {latest ? (
          <>
            <span className="absolute -bottom-2 right-3">
              <ChildFace color={color.main} face={faceOf(child, today)} size={76} />
            </span>
            <p className="text-sm text-sub">
              {latest.date}（{formatAge(child.birth, latest.date)}）
            </p>
            <p className="text-4xl font-bold" style={{ color: color.deep }}>
              {formatValue(measure, latest[measure]!)}
              <span className="ml-1 text-base font-normal text-ink">{unit}</span>
            </p>
            <p className="mt-1 text-base" data-testid="diff">
              {prev ? `前回から ${signed(latest[measure]! - prev[measure]!, measure === "weight" ? 2 : 1)}${unit}（${formatInterval(prev.date, latest.date)}）` : "記録が2回になると、前回からの伸びが出ます"}
            </p>
          </>
        ) : (
          <p className="text-base">
            まだ{MEASURE_LABEL[measure].name}の記録がありません。
            <br />
            下の「記録する」から入れてください。
          </p>
        )}
      </section>

      <section className={`${CARD} !p-2`}>
        <GrowthChart measure={measure} sex={child.sex} points={points} maxMonths={maxMonths} color={color.deep} highlightId={saved?.id} />
        <p className="px-2 pb-1 text-xs leading-relaxed text-sub">
          砂色の帯は、同じ月齢の{child.sex === "male" ? "男の子" : "女の子"}の94%が入る範囲（母子手帳の帯と同じ）。点線が真ん中です。
          <br />
          成長曲線は目安であり、診断ではありません。気になるときは健診や小児科で相談してください。
        </p>
      </section>

      <Link href={`/record?child=${child.id}`} className="flex h-14 items-center justify-center rounded-full border-b-4 border-coral-deep bg-coral text-lg font-bold tracking-wider text-white transition active:translate-y-0.5 active:border-b-2">
        {child.name}の記録をつける
      </Link>

      <ExportReminder lastExportAt={data.lastExportAt} today={today} hasRecords={data.records.length > 0} />
    </div>
  );
}

function signed(n: number, digits: number): string {
  const s = Math.abs(n).toFixed(digits);
  return n > 0 ? `+${s}` : n < 0 ? `−${s}` : `±${s}`;
}

/** 最後に書き出した日（F-08）。30日を超えたら目立たせる */
function ExportReminder({ lastExportAt, today, hasRecords }: { lastExportAt: string | null; today: string; hasRecords: boolean }) {
  if (!hasRecords) return null;
  const days = lastExportAt ? daysBetween(lastExportAt, today) : null;
  const warn = days === null || days > EXPORT_WARN_DAYS;
  return (
    <Link
      href="/backup"
      data-testid="export-reminder"
      className={`block px-4 py-3 text-sm ${warn ? `${NOTE_WARN} font-bold` : "text-sub"}`}
    >
      {days === null ? "まだ書き出していません → 記録を失わないよう、バックアップしておきましょう" : `最後に書き出した日：${days === 0 ? "今日" : `${days}日前`}`}
      {warn && days !== null && " → そろそろバックアップしましょう"}
    </Link>
  );
}
