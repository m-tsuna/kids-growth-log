"use client";

// 記録を直す・消す（F-12）。ホームの一覧の行を押すと /record?edit=〇〇 で開く
// - 子どもは変えられない（取り違えたときは、消してから入れ直す）
// - 欄を空にすると、その項目だけ消える
// - 直した・消したあとは、ホームで「元に戻す」が押せる

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { childColor, useAppData } from "@/components/use-app-data";
import { useToday } from "@/components/use-page-state";
import { ChildFace } from "@/components/child-face";
import { DateField } from "@/components/date-field";
import { BTN_SECONDARY, CARD, NOTE_WARN } from "@/components/ui";
import { formatAge, isValidYmd } from "@/lib/age";
import { faceOf } from "@/lib/faces";
import { rememberChange, removeRecord, replaceRecord, sameDayRecord } from "@/lib/records";
import { getData, newId, setData } from "@/lib/storage";
import { MEASURES, type GrowthRecord, type MeasureKey } from "@/lib/types";
import { checkRecord } from "@/lib/validate";
import { ErrorList, MeasureFields, SaveButtons, type Inputs } from "./record-fields";

export function EditForm({ record }: { record: GrowthRecord }) {
  const router = useRouter();
  const { data, saveError } = useAppData();
  const today = useToday();
  const [date, setDate] = useState(record.date);
  const [inputs, setInputs] = useState<Inputs>(() => Object.fromEntries(MEASURES.filter((k) => record[k] !== undefined).map((k) => [k, String(record[k])])));
  const [confirming, setConfirming] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const childIndex = data.children.findIndex((c) => c.id === record.childId);
  const child = data.children[childIndex];
  if (!child) return null;
  const color = childColor(data.children, childIndex);

  const others = data.records.filter((r) => r.childId === child.id && r.id !== record.id);
  const result = checkRecord({ date, ...inputs }, child.birth, others, today);
  const errors = [...result.errors];
  if (sameDayRecord(data.records, child.id, date, record.id)) errors.push("この日の記録がもう1件あります → 別の日にするか、ホームの一覧からその日の記録を直してください");
  const changed = MEASURES.filter((k) => result.values[k] !== record[k]);
  const isChanged = date !== record.date || changed.length > 0;
  const canSave = errors.length === 0 && isChanged;

  const edit = (fn: () => void) => {
    fn();
    setConfirming(false);
  };

  function save(force: boolean) {
    if (!canSave) return;
    if (result.warnings.length > 0 && !force) {
      setConfirming(true);
      return;
    }
    const after: GrowthRecord = { id: record.id, childId: record.childId, date, ...result.values };
    if (!setData(replaceRecord(getData(), after))) return;
    const at = newId();
    rememberChange(at, { before: record, after });
    // 直した項目のグラフを見せる（消した項目には点が無いので外す）
    const show = changed.filter((k: MeasureKey) => result.values[k] !== undefined).join(".");
    router.push(`/?child=${child.id}&saved=${record.id}&show=${show}&at=${at}&edited=1`);
  }

  function remove() {
    if (!setData(removeRecord(getData(), record.id))) return;
    const at = newId();
    rememberChange(at, { before: record, after: null });
    router.push(`/?child=${child.id}&deleted=1&at=${at}`);
  }

  return (
    <form className={`space-y-5 ${CARD}`} data-testid="edit-form" onSubmit={(e) => e.preventDefault()}>
      <div className="flex items-center gap-2 rounded-[20px] border-2 p-2" style={{ backgroundColor: color.soft, borderColor: color.main }}>
        <ChildFace color={color.main} face={faceOf(child, today)} size={40} />
        <p className="min-w-0 flex-1 font-bold [overflow-wrap:anywhere]">{child.name}の記録を直す</p>
      </div>

      <div>
        <DateField id="edit-date" label="測った日" value={record.date} today={today} onChange={(v) => edit(() => setDate(v))} />
        {isValidYmd(date) && formatAge(child.birth, date) !== "—" && (
          <p className="mt-1 text-sm text-ink">
            このとき {child.name} は <span className="font-bold">{formatAge(child.birth, date)}</span>
          </p>
        )}
      </div>

      <MeasureFields idPrefix="edit" inputs={inputs} onChange={(k, v) => edit(() => setInputs((now) => ({ ...now, [k]: v })))} />
      <ErrorList errors={errors} started />

      <SaveButtons label="直した内容を保存する" canSave={canSave} confirming={confirming} warnings={result.warnings} onSave={save} onBack={() => setConfirming(false)} />
      {saveError && <p className="text-sm text-red-600">{saveError}</p>}

      <Link href={`/?child=${child.id}`} className={`${BTN_SECONDARY} flex items-center justify-center`}>
        直さずに戻る
      </Link>

      {confirmingDelete ? (
        <div role="alert" className={`space-y-3 p-4 ${NOTE_WARN}`}>
          <p className="text-base font-bold">
            {child.name}の {record.date} の記録を削除しますか？
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setConfirmingDelete(false)} className={BTN_SECONDARY}>
              残す
            </button>
            <button type="button" onClick={remove} className="h-12 w-full rounded-full border-b-4 border-red-900 bg-red-700 text-base font-bold text-white">
              削除する
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirmingDelete(true)} className="h-11 w-full text-sm text-red-700 underline">
          この記録を削除する…
        </button>
      )}
    </form>
  );
}
