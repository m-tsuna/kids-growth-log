"use client";

// 記録する（F-03・F-04）：子ども → 測った日 → 身長 → 体重 →（なくてもよい）頭囲・胸囲・足 → 保存
// - 必須（日付・どれか1つの値）が入るまで保存を押せない
// - ありえなさそうな値は一言聞き、「このまま保存」も選べる
// - 保存したらホームに戻り、新しい点を見せる

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { childColor, useAppData, useLastChildId } from "@/components/use-app-data";
import { useLeaveCount, useToday } from "@/components/use-page-state";
import { DateField } from "@/components/date-field";
import { ChildFace } from "@/components/child-face";
import { faceOf } from "@/lib/faces";
import { BTN_SECONDARY, CARD, LABEL } from "@/components/ui";
import { formatAge, isValidYmd } from "@/lib/age";
import { rememberChange, sameDayRecord } from "@/lib/records";
import { checkRecord } from "@/lib/validate";
import { newId, setData } from "@/lib/storage";
import { MEASURES, MEASURE_LABEL, formatValue, type GrowthRecord, type MeasureKey } from "@/lib/types";
import { EditForm } from "./edit-form";
import { ErrorList, MeasureFields, SaveButtons, type Inputs } from "./record-fields";

export function RecordForm() {
  // 画面を離れたら入れかけを空にする（別の子の記録として保存しないように）
  const leaveCount = useLeaveCount();
  const editId = useSearchParams().get("edit");
  const { data } = useAppData();
  if (editId === null) return <RecordFormBody key={leaveCount} />;

  const record = data.records.find((r) => r.id === editId);
  // 記録の中身も key に入れる（「元に戻す」や CSV の読み込みで変わったあと、古い値が欄に残らないように）
  if (record) return <EditForm key={`${leaveCount}/${JSON.stringify(record)}`} record={record} />;
  return (
    <div className={`space-y-4 ${CARD}`}>
      <p>この記録は、もうありません。</p>
      <Link href="/" className={`${BTN_SECONDARY} flex items-center justify-center`}>
        ホームに戻る
      </Link>
    </div>
  );
}

function RecordFormBody() {
  const router = useRouter();
  const params = useSearchParams();
  const { data, saveError } = useAppData();
  const today = useToday();

  const fromUrl = data.children.find((c) => c.id === params.get("child"))?.id;
  const lastId = useLastChildId();
  const lastChild = data.children.find((c) => c.id === lastId)?.id;
  // 手で選んだ子 → 押したリンク（URL）の子 → ホームで最後に見ていた子 → 1人目 の順。URL の子は state に写さず、開くたびに見る（前に開いた子のまま残らないように）
  const [pickedChildId, setChildId] = useState<string | null>(null);
  const childId = pickedChildId ?? fromUrl ?? lastChild ?? data.children[0]?.id ?? "";
  // 選んでいなければ今日
  const [pickedDate, setDate] = useState<string | null>(null);
  const date = pickedDate ?? today;
  const [inputs, setInputs] = useState<Inputs>({});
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
  const sameDay = sameDayRecord(data.records, child.id, date);
  const result = checkRecord({ date, ...inputs }, child.birth, others, today);
  const warnings = [...result.warnings];
  if (sameDay) {
    const before = MEASURES.filter((k) => sameDay[k] !== undefined)
      .map((k) => `${MEASURE_LABEL[k].name} ${formatValue(k, sameDay[k]!)}${MEASURE_LABEL[k].unit}`)
      .join("・");
    warnings.push(`この日の記録（${before}）がもうあります。入れた項目だけ置き換えます`);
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
      const at = newId();
      rememberChange(at, { before: sameDay ?? null, after: record });
      router.push(`/?child=${child.id}&saved=${record.id}&show=${MEASURES.filter((k) => result.values[k] !== undefined).join(".")}&at=${at}`);
    }
  }

  const anyInput = MEASURES.some((k) => (inputs[k] ?? "") !== "");
  const setInput = (k: MeasureKey, v: string) => edit(() => setInputs((now) => ({ ...now, [k]: v })));

  const edit = (fn: () => void) => {
    fn();
    // 入れ始めたら、いま選ばれている子に固定する（別のタブでほかの子を見ても、途中で入れ替わらないように）
    setChildId((now) => now ?? child.id);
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

      <MeasureFields idPrefix="record" inputs={inputs} onChange={setInput} />
      {(anyInput || !isValidYmd(date)) && <ErrorList errors={result.errors} started={anyInput} />}
      <SaveButtons label="保存する" canSave={canSave} confirming={confirming} warnings={warnings} onSave={save} onBack={() => setConfirming(false)} />
      {saveError && <p className="text-sm text-red-600">{saveError}</p>}

      <p className="text-center text-sm">
        <Link href="/children" className="text-teal underline">
          子どもを登録する
        </Link>
      </p>
    </form>
  );
}
