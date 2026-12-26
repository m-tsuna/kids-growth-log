"use client";

// 記録する（F-03・F-04）：子ども → 測った日 → 身長 → 体重 → 保存
// - 必須（日付・身長か体重のどちらか）が入るまで保存を押せない
// - ありえなさそうな値は一言聞き、「このまま保存」も選べる
// - 保存したらホームに戻り、新しい点を見せる

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { childColor, useAppData } from "@/components/use-app-data";
import { useLeaveCount, useToday } from "@/components/use-page-state";
import { DateField } from "@/components/date-field";
import { ChildFace } from "@/components/child-face";
import { faceOf } from "@/lib/faces";
import { BTN_PRIMARY, BTN_SECONDARY, CARD, INPUT, LABEL, NOTE_WARN } from "@/components/ui";
import { formatAge, isValidYmd } from "@/lib/age";
import { checkRecord } from "@/lib/validate";
import { newId, setData } from "@/lib/storage";
import type { GrowthRecord } from "@/lib/types";

export function RecordForm() {
  // 画面を離れたら入れかけを空にする（別の子の記録として保存しないように）
  return <RecordFormBody key={useLeaveCount()} />;
}

function RecordFormBody() {
  const router = useRouter();
  const params = useSearchParams();
  const { data, saveError } = useAppData();
  const today = useToday();

  const fromUrl = data.children.find((c) => c.id === params.get("child"))?.id;
  // 手で選んだ子 → 押したリンク（URL）の子 → 1人目 の順。URL の子は state に写さず、開くたびに見る（前に開いた子のまま残らないように）
  const [pickedChildId, setChildId] = useState<string | null>(null);
  const childId = pickedChildId ?? fromUrl ?? data.children[0]?.id ?? "";
  // 選んでいなければ今日
  const [pickedDate, setDate] = useState<string | null>(null);
  const date = pickedDate ?? today;
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  /** 確認の文を出している最中か（出したあとに値を変えたら消す） */
  const [confirming, setConfirming] = useState(false);

  // 子どもが1人もいなければ、登録の画面へ案内する
  const noChild = data.children.length === 0;
  useEffect(() => {
    if (noChild) router.replace("/children");
  }, [noChild, router]);
  if (noChild) return <p className="text-sub">子どもの登録の画面に移ります…</p>;

  const childIndex = Math.max(0, data.children.findIndex((c) => c.id === childId));
  const child = data.children[childIndex];
  const others = data.records.filter((r) => r.childId === child.id && r.date !== date);
  const sameDay = data.records.find((r) => r.childId === child.id && r.date === date);
  const result = checkRecord({ date, height, weight }, child.birth, others, today);
  const warnings = [...result.warnings];
  if (sameDay) {
    const before = [sameDay.height !== undefined && `身長 ${sameDay.height}cm`, sameDay.weight !== undefined && `体重 ${sameDay.weight}kg`]
      .filter(Boolean)
      .join("・");
    warnings.push(`この日の記録（${before}）がもうあります。入れた値で置き換えます`);
  }
  const canSave = result.errors.length === 0;

  function save(force: boolean) {
    if (!canSave) return;
    if (warnings.length > 0 && !force) {
      setConfirming(true);
      return;
    }
    // 同じ日の記録があれば、入れた項目だけ置き換える（入れていない項目は残す）
    const record: GrowthRecord = sameDay ? { ...sameDay, ...result.values } : { id: newId(), childId: child.id, date, ...result.values };
    const records = sameDay ? data.records.map((r) => (r.id === sameDay.id ? record : r)) : [...data.records, record];
    if (setData({ ...data, records })) {
      // 新しい記録だけ「取り消す」を出す（置き換えたときは元の値に戻せないため）
      router.push(`/?child=${child.id}&saved=${record.id}${sameDay ? "" : "&new=1"}`);
    }
  }

  const edit = (fn: () => void) => {
    fn();
    setConfirming(false);
  };

  return (
    <form
      className={`space-y-5 ${CARD}`}
      // Enter では保存しない（入れている途中の Enter で保存されないように）。ボタンを押したときだけ
      onSubmit={(e) => e.preventDefault()}
    >
      <fieldset>
        <legend className={LABEL}>だれの記録？</legend>
        <div className="flex flex-wrap gap-2">
          {data.children.map((c, i) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={c.id === child.id}
              onClick={() => edit(() => setChildId(c.id))}
              className={`flex h-12 min-w-24 items-center gap-1.5 rounded-full border-2 pl-1.5 pr-4 text-base ${
                c.id === child.id ? "font-bold text-ink" : "border-line bg-white text-sub"
              }`}
              style={c.id === child.id ? { backgroundColor: childColor(data.children, i).soft, borderColor: childColor(data.children, i).main } : undefined}
            >
              <ChildFace color={childColor(data.children, i).main} face={faceOf(c, today)} size={34} />
              {c.name}
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <DateField
          key={today}
          id="record-date"
          label="測った日"
          value={date}
          today={today}
          onChange={(v) => edit(() => setDate(v))}
        />
        {isValidYmd(date) && formatAge(child.birth, date) !== "—" && (
          <p className="mt-1 text-sm text-ink">
            このとき {child.name} は <span className="font-bold">{formatAge(child.birth, date)}</span>
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <NumberField id="record-height" label="身長" unit="cm" example="85.3" value={height} onChange={(v) => edit(() => setHeight(v))} />
        <NumberField id="record-weight" label="体重" unit="kg" example="12.5" value={weight} onChange={(v) => edit(() => setWeight(v))} />
      </div>
      <p className="-mt-3 text-xs text-sub">どちらか1つだけでも保存できます</p>

      {result.errors.length > 0 && (height !== "" || weight !== "" || !isValidYmd(date)) && (
        <ul className="space-y-1 text-sm text-red-600">
          {result.errors
            .filter((e) => !(e.startsWith("身長か体重") && height === "" && weight === ""))
            .map((e) => (
              <li key={e}>{e}</li>
            ))}
        </ul>
      )}

      {confirming && warnings.length > 0 ? (
        <div role="alert" className={`space-y-3 p-4 ${NOTE_WARN}`}>
          <ul className="space-y-1 text-sm font-bold">
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setConfirming(false)} className={BTN_SECONDARY}>
              直す
            </button>
            <button type="button" onClick={() => save(true)} className="h-12 w-full rounded-full border-b-4 border-[#a07a1e] bg-mustard text-base font-bold text-[#3f300a] transition active:translate-y-0.5 active:border-b-2">
              このまま保存
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          data-testid="save"
          onClick={() => save(false)}
          disabled={!canSave}
          className={BTN_PRIMARY}
        >
          保存する
        </button>
      )}
      {saveError && <p className="text-sm text-red-600">{saveError}</p>}

      <p className="text-center text-sm">
        <Link href="/children" className="text-teal underline">
          子どもを登録する
        </Link>
      </p>
    </form>
  );
}

function NumberField(props: { id: string; label: string; unit: string; example: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label htmlFor={props.id} className={LABEL}>
        {props.label}
      </label>
      <div className="flex items-center gap-1">
        <input
          id={props.id}
          inputMode="decimal"
          autoComplete="off"
          placeholder={props.example}
          value={props.value}
          onChange={(e) => props.onChange(e.target.value)}
          className={`${INPUT} min-w-0 text-right !text-lg`}
        />
        <span className="text-sub">{props.unit}</span>
      </div>
    </div>
  );
}
