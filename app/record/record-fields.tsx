"use client";

// 記録の欄（新しく入れる画面と、直す画面で同じものを使う）

import { BTN_PRIMARY, BTN_SECONDARY, INPUT, LABEL, NOTE_WARN } from "@/components/ui";
import { EXAMPLE, NOTHING_ENTERED } from "@/lib/validate";
import { MEASURE_LABEL, OPTIONAL_MEASURES, type MeasureKey } from "@/lib/types";

export type Inputs = Partial<Record<MeasureKey, string>>;

/** 身長・体重と、「なくてもよい」の囲みの頭囲・胸囲・足 */
export function MeasureFields({ idPrefix, inputs, onChange }: { idPrefix: string; inputs: Inputs; onChange: (k: MeasureKey, v: string) => void }) {
  const field = (k: MeasureKey, small = false) => (
    <NumberField key={k} id={`${idPrefix}-${k}`} measure={k} small={small} value={inputs[k] ?? ""} onChange={(v) => onChange(k, v)} />
  );
  return (
    <>
      <div className="grid grid-cols-2 gap-3">{(["height", "weight"] as const).map((k) => field(k))}</div>
      <p className="-mt-3 text-xs text-sub">どちらか1つだけでも保存できます</p>

      <fieldset className="rounded-[20px] bg-teal-soft p-3" data-testid="optional">
        <legend className="sr-only">なくてもよい項目</legend>
        <p className="mb-2 text-sm text-sub">
          <span className="font-bold text-teal">なくてもよい</span>（健診などで測ったときだけ）
        </p>
        <div className="grid grid-cols-3 gap-2">{OPTIONAL_MEASURES.map((k) => field(k, true))}</div>
      </fieldset>
    </>
  );
}

/** 保存できない理由。入れ始める前は「どれか1つ入れて」を出さない */
export function ErrorList({ errors, started }: { errors: string[]; started: boolean }) {
  const shown = errors.filter((e) => started || e !== NOTHING_ENTERED);
  if (shown.length === 0) return null;
  return (
    <ul className="space-y-1 text-sm text-red-600">
      {shown.map((e) => (
        <li key={e}>{e}</li>
      ))}
    </ul>
  );
}

/** 保存のボタン。確かめることがあれば、一言聞いてから「このまま保存」に変わる */
export function SaveButtons(props: { label: string; canSave: boolean; confirming: boolean; warnings: string[]; onSave: (force: boolean) => void; onBack: () => void }) {
  if (!props.confirming || props.warnings.length === 0) {
    return (
      <button type="button" data-testid="save" onClick={() => props.onSave(false)} disabled={!props.canSave} className={BTN_PRIMARY}>
        {props.label}
      </button>
    );
  }
  return (
    <div role="alert" className={`space-y-3 p-4 ${NOTE_WARN}`}>
      <ul className="space-y-1 text-sm font-bold">
        {props.warnings.map((w) => (
          <li key={w}>{w}</li>
        ))}
      </ul>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={props.onBack} className={BTN_SECONDARY}>
          直す
        </button>
        <button type="button" onClick={() => props.onSave(true)} className="h-12 w-full rounded-full border-b-4 border-[#a07a1e] bg-mustard text-base font-bold text-[#3f300a] transition active:translate-y-0.5 active:border-b-2">
          このまま保存
        </button>
      </div>
    </div>
  );
}

/** 数字の欄。small は3つ並べる「なくてもよい」の欄（単位を見出しに入れて幅を節約する） */
function NumberField({ id, measure, value, onChange, small }: { id: string; measure: MeasureKey; value: string; onChange: (v: string) => void; small: boolean }) {
  const { name, unit } = MEASURE_LABEL[measure];
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={LABEL}>
        {small ? `${measure === "foot" ? "足" : name}（${unit}）` : name}
      </label>
      <div className="flex items-center gap-1">
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          aria-label={`${name}（${unit}）`}
          placeholder={EXAMPLE[measure]}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${INPUT} min-w-0 text-right !text-lg`}
        />
        {!small && <span className="text-sub">{unit}</span>}
      </div>
    </div>
  );
}
