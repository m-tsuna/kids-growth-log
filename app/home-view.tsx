"use client";

// ホーム（F-02・F-05・F-06・F-08）
// 子どもの切り替え → 身長・体重の切り替え → 最新の値と前回からの伸び → 成長曲線 → 最後に書き出した日

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { childColor, useAppData } from "@/components/use-app-data";
import { ShareFailedNote, useExport } from "@/components/use-export";
import { useToday } from "@/components/use-page-state";
import { GrowthChart, type ChartPoint } from "@/components/growth-chart";
import { ChildFace } from "@/components/child-face";
import { faceOf } from "@/lib/faces";
import { CARD, NOTE_OK, NOTE_WARN } from "@/components/ui";
import { ageInMonths, daysBetween, formatAge, formatInterval } from "@/lib/age";
import { bandPosition, percentilesAt } from "@/lib/growth";
import { canUndo, forgetChange, newestFirst, recallChange, undoChange, type RecordChange } from "@/lib/records";
import { getData, setData } from "@/lib/storage";
import { MEASURES, MEASURE_LABEL, formatValue, type MeasureKey } from "@/lib/types";
import { RecordList } from "./record-list";

/** 書き出しから何日たったら目立たせるか */
const EXPORT_WARN_DAYS = 30;
/** 知らせの中の「取り消す」「元に戻す」「書き出す」 */
const NOTE_BUTTON = "min-h-11 shrink-0 rounded-full border-2 border-[#c3dbbf] bg-white px-4 font-bold";
/** 切り替えのボタンの文字（5つ並べるので「足のサイズ」は短く） */
const tabName = (k: MeasureKey) => (k === "foot" ? "足" : MEASURE_LABEL[k].name);

export function HomeView() {
  const router = useRouter();
  const params = useSearchParams();
  const { data, saveError } = useAppData();
  const today = useToday();
  const [picked, setPicked] = useState<{ key: MeasureKey; at: string } | null>(null);
  /** 「元に戻す」ができなかった操作の印 */
  const [cannotUndo, setCannotUndo] = useState<string | null>(null);

  // 子どもが1人もいなければ、登録の画面へ案内する
  const noChild = data.children.length === 0;
  useEffect(() => {
    if (noChild) router.replace("/children");
  }, [noChild, router]);
  if (noChild) return <p className="text-sub">子どもの登録の画面に移ります…</p>;

  const childIndex = Math.max(0, data.children.findIndex((c) => c.id === params.get("child")));
  const child = data.children[childIndex];
  const color = childColor(data.children, childIndex);

  const savedId = params.get("saved");
  const saved = data.records.find((r) => r.id === savedId && r.childId === child.id);
  // 見せる項目：押して選んだもの。ただし保存した直後は、いま入れた項目（URL の show）の点が見えるようにする
  const show = saved ? (params.get("show") ?? "") : "";
  const entered = MEASURES.filter((k) => show.split(".").includes(k));
  const deleted = !saved && params.get("deleted") === "1";
  const at = saved || deleted ? (params.get("at") ?? "") : ""; // 保存するたびに変わる印。同じ日を入れ直したときも「保存した直後」と分かる
  const keepPicked = picked !== null && (entered.length === 0 || picked.at === at || entered.includes(picked.key));
  const measure: MeasureKey = keepPicked ? picked.key : (entered[0] ?? "height");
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

  // 横の軸：今の月齢（と記録）が入る長さ。1歳まで・2歳まで・それより先は1歳ごと。帯は表の終わり（6歳すぎ）で切れるが、記録の点はその先も描く
  const nowMonths = Math.max(ageInMonths(child.birth, today) ?? 0, ...points.map((p) => p.m));
  const maxMonths = nowMonths <= 12 ? 12 : nowMonths <= 24 ? 24 : Math.ceil((nowMonths + 1) / 12) * 12;

  // 子どもを切り替えても・取り消しても、見ている項目は変えない（URL から保存の印が消えるので、ここで引き継ぐ）
  function selectChild(id: string) {
    setPicked({ key: measure, at: "" });
    router.replace(`/?child=${id}`, { scroll: false });
  }
  // 最後の操作で、そのあと記録が変わっていないときだけ「取り消す」「元に戻す」を出す（読み直したあとは出さない）
  const recalled = at === "" ? null : recallChange(at);
  const change = recalled && canUndo(data, recalled) ? recalled : null;
  function undo(target: RecordChange) {
    const next = undoChange(getData(), target);
    if (!next) {
      setCannotUndo(at);
      return;
    }
    if (!setData(next)) return;
    forgetChange();
    setPicked({ key: measure, at: "" });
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

      {(saved || (deleted && change?.before)) && (
        <div role="status" className={`px-4 py-3 text-sm ${NOTE_OK}`}>
          <div className="flex items-center justify-between gap-2">
            <span>
              ✓ {saved ? `${saved.date} の記録を${params.get("edited") === "1" ? "直しました" : "保存しました"}` : `${change!.before!.date} の記録を削除しました`}
            </span>
            {change && (
              <button onClick={() => undo(change)} className={NOTE_BUTTON}>
                {change.before === null ? "取り消す" : "元に戻す"}
              </button>
            )}
          </div>
          {change?.before && cannotUndo === at && <p className="mt-2 font-bold text-red-700">{change.before.date} に別の記録があるため戻せません → 一覧からその日の記録を直してください</p>}
          {/* 記録が変わるたびに作り直す（前に書き出した「✓」が、次の保存のあとに残らないように） */}
          <ExportPrompt key={at} />
        </div>
      )}
      {saveError && (
        <p role="alert" className="text-sm text-red-600">
          {saveError}
        </p>
      )}

      {/* 項目の切り替え */}
      <div className="grid grid-cols-5 gap-1 rounded-full border-2 border-line bg-card p-1" role="tablist" aria-label="項目">
        {MEASURES.map((k) => (
          <button
            key={k}
            role="tab"
            aria-selected={measure === k}
            onClick={() => setPicked({ key: k, at })}
            className={`h-11 rounded-full text-sm ${measure === k ? "bg-teal font-bold text-white" : "text-sub"}`}
          >
            {tabName(k)}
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
          {measure === "foot" ? (
            "足のサイズには比べる調査がないので、記録の線だけを出しています。"
          ) : (
            <>
              砂色の帯は、同じ月齢の{child.sex === "male" ? "男の子" : "女の子"}の94%が入る範囲{measure !== "chest" && "（母子手帳の帯と同じ）"}。点線が真ん中です。
              {measure === "chest" && "胸囲の帯は平成22年の調査です（新しい調査では測っていないため）。"}
              {percentilesAt(measure, child.sex, maxMonths) === null && `帯は、調査のある${measure === "head" ? "2歳9か月" : "6歳3か月"}ごろまでです。`}
            </>
          )}
          <br />
          成長曲線は目安であり、診断ではありません。気になるときは健診や小児科で相談してください。
        </p>
      </section>

      <Link href={`/record?child=${child.id}`} className="flex h-14 items-center justify-center rounded-full border-b-4 border-coral-deep bg-coral text-lg font-bold tracking-wider text-white transition active:translate-y-0.5 active:border-b-2">
        {child.name}の記録をつける
      </Link>

      <ExportReminder lastExportAt={data.lastExportAt} today={today} hasRecords={data.records.length > 0} />

      {/* 開くときに今の項目を覚える（日付だけ直した・消したあとも、同じ項目のグラフに戻るように） */}
      <RecordList key={child.id} child={child} records={newestFirst(data.records, child.id)} onOpen={() => setPicked({ key: measure, at })} />
    </div>
  );
}

function signed(n: number, digits: number): string {
  const s = Math.abs(n).toFixed(digits);
  return n > 0 ? `+${s}` : n < 0 ? `−${s}` : `±${s}`;
}

/** 記録を変えた直後に、書き出しを勧める（F-16）。勧めるだけで、押さなくてもよい */
function ExportPrompt() {
  const [exported, setExported] = useState(false);
  const { exportCsv, download, shareFailed } = useExport(() => setExported(true));
  return (
    <div className="mt-2 space-y-2 border-t-2 border-[#c3dbbf] pt-2" data-testid="export-prompt">
      {exported ? (
        <p>✓ 書き出しました。「ファイル」などに保存したか確かめてください</p>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <span>書き出しておきますか？</span>
          <button type="button" onClick={exportCsv} className={NOTE_BUTTON}>
            書き出す
          </button>
        </div>
      )}
      {shareFailed && <ShareFailedNote onDownload={download} />}
    </div>
  );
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
