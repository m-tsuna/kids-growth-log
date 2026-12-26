"use client";

// 子どもの情報の入れる欄（登録と直しで同じものを使う）：呼び名 → 性別 → 生年月日 → 色 → 顔

import { useState } from "react";
import { ColorPicker } from "@/components/color-picker";
import { FacePicker } from "@/components/face-picker";
import { DateField } from "@/components/date-field";
import { BTN_PRIMARY, BTN_SECONDARY, INPUT, LABEL, NOTE_WARN } from "@/components/ui";
import { formatAge, isValidYmd } from "@/lib/age";
import { checkChild } from "@/lib/children";
import { resolveColorKeys, type ChildColorKey } from "@/lib/colors";
import { defaultFace, type FaceKey } from "@/lib/faces";
import type { Child, Sex } from "@/lib/types";

export type ChildInput = Omit<Child, "id" | "color" | "face"> & { color: ChildColorKey; face?: FaceKey };

type Props = {
  idPrefix: string;
  /** 直すときの今の値（登録のときは無し） */
  initial?: Child;
  /** まだ色を選んでいないときの色 */
  defaultColor: ChildColorKey;
  siblings: Child[];
  today: string;
  submitLabel: string;
  onSubmit: (input: ChildInput) => void;
  /** 保存の前に一言聞く文（無ければ null） */
  warnBirth?: (birth: string) => string | null;
};

/** 色ごとに、その色を使っている子の呼び名（自分は除く） */
function usedColors(children: Child[], exceptId?: string): Partial<Record<ChildColorKey, string>> {
  const used: Partial<Record<ChildColorKey, string>> = {};
  const keys = resolveColorKeys(children);
  children.forEach((c, i) => {
    if (c.id !== exceptId) used[keys[i]] ??= c.name;
  });
  return used;
}

export function ChildFields({ idPrefix, initial, defaultColor, siblings, today, submitLabel, onSubmit, warnBirth }: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [sex, setSex] = useState<Sex | null>(initial?.sex ?? null);
  const [birth, setBirth] = useState(initial?.birth ?? "");
  const [pickedColor, setPickedColor] = useState<ChildColorKey | null>(null);
  // 選んでいなければ、性別と年齢に合わせた顔（保存しないので、大きくなると自動で変わる）
  const [pickedFace, setFace] = useState<FaceKey | undefined>(initial?.face);
  const face = pickedFace ?? defaultFace(sex, birth, today);
  const color = pickedColor ?? defaultColor;

  const [confirming, setConfirming] = useState(false);
  const warning = warnBirth?.(birth) ?? null;

  const problems = checkChild({ name, birth }, siblings, today, initial);
  const ready = name.trim() !== "" && sex !== null && isValidYmd(birth) && problems.length === 0;

  function submit(force: boolean) {
    if (!ready || sex === null) return;
    if (warning && !force) {
      setConfirming(true);
      return;
    }
    onSubmit({ name: name.trim(), sex, birth, color, face: pickedFace });
  }

  return (
    // Enter では登録しない（日付を入れている途中の Enter で登録されてしまったため）。ボタンを押したときだけ
    <form className="space-y-5" onSubmit={(e) => e.preventDefault()}>
      <div>
        <label htmlFor={`${idPrefix}-name`} className={LABEL}>
          呼び名
        </label>
        <input id={`${idPrefix}-name`} value={name} onChange={(e) => setName(e.target.value)} placeholder="例）上の子" autoComplete="off" className={INPUT} />
        <p className="mt-1 text-xs text-sub">本名でなくてかまいません</p>
      </div>

      <fieldset>
        <legend className={LABEL}>性別（成長曲線が男女で違うため）</legend>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ["male", "男の子"],
              ["female", "女の子"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={sex === value}
              onClick={() => setSex(value)}
              className={`h-12 rounded-full border-2 text-base ${sex === value ? "border-teal bg-teal font-bold text-white" : "border-line bg-white text-ink"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <DateField id={`${idPrefix}-birth`} label="生年月日" value={birth} today={today} onChange={(v) => { setBirth(v); setConfirming(false); }} />
        {/* 間違いに気づけるよう、今の年齢を見せる */}
        {formatAge(birth, today) !== "—" && (
          <p className="mt-1 text-sm text-ink">
            いま <span className="font-bold">{formatAge(birth, today)}</span>
          </p>
        )}
      </div>

      <ColorPicker legend="色（グラフの線やマークの色）" value={color} onChange={setPickedColor} usedBy={usedColors(siblings, initial?.id)} face={face} />

      <FacePicker value={face} auto={pickedFace === undefined} color={color} onChange={setFace} />

      {problems.length > 0 && (
        <ul className="space-y-1 text-sm text-red-600">
          {problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}

      {confirming && warning ? (
        <div role="alert" className={`space-y-3 p-4 ${NOTE_WARN}`}>
          <p className="text-sm font-bold">{warning}</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setConfirming(false)} className={BTN_SECONDARY}>
              見直す
            </button>
            <button type="button" disabled={!ready} onClick={() => submit(true)} className={BTN_SECONDARY}>
              このまま保存
            </button>
          </div>
        </div>
      ) : (
        <button type="button" disabled={!ready} onClick={() => submit(false)} className={BTN_PRIMARY}>
          {submitLabel}
        </button>
      )}
    </form>
  );
}
