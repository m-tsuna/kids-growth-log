"use client";

// 顔を選ぶ部品（年齢ごとに並べ、押して選ぶ。今選んでいる色の服で見せる）

import { ChildFace } from "@/components/child-face";
import { CHILD_PALETTE, type ChildColorKey } from "@/lib/colors";
import { FACE_GROUPS, faceLabel, type FaceKey } from "@/lib/faces";

type Props = {
  value: FaceKey;
  /** まだ選んでいない（性別と年齢に合わせた顔を見せている）か */
  auto: boolean;
  color: ChildColorKey;
  /** undefined は「おまかせ」に戻す */
  onChange: (key: FaceKey | undefined) => void;
};

export function FacePicker({ value, auto, color, onChange }: Props) {
  const p = CHILD_PALETTE[color];
  return (
    <fieldset>
      <legend className="mb-1 block text-sm font-bold text-teal">顔（{auto ? "おまかせ" : faceLabel(value)}）</legend>
      <button
        type="button"
        aria-pressed={auto}
        onClick={() => onChange(undefined)}
        className={`h-11 w-full rounded-full border-2 text-sm ${auto ? "font-bold text-ink" : "border-line bg-white text-sub"}`}
        style={auto ? { borderColor: p.main, backgroundColor: p.soft } : undefined}
      >
        おまかせ（年齢に合わせて変わる）
      </button>
      {FACE_GROUPS.map((g) => (
        <div key={g.label}>
          <p className="mt-1 text-xs text-sub">{g.label}</p>
          <div className="grid grid-cols-6 gap-1">
            {(Object.keys(g.faces) as FaceKey[]).map((k) => {
              const on = !auto && k === value;
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={on}
                  aria-label={`${g.label}・${faceLabel(k)}`}
                  data-face-key={k}
                  onClick={() => onChange(k)}
                  className={`flex h-13 items-center justify-center rounded-2xl border-2 ${on ? "" : "border-transparent"}`}
                  style={on ? { borderColor: p.main, backgroundColor: p.soft } : undefined}
                >
                  <ChildFace color={p.main} face={k} size={44} />
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </fieldset>
  );
}
