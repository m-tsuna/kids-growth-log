"use client";

// 子どもの色を選ぶ部品（6色。押した瞬間に顔の髪の色が変わる）

import { ChildFace } from "@/components/child-face";
import type { FaceKey } from "@/lib/faces";
import { CHILD_COLOR_KEYS, CHILD_PALETTE, type ChildColorKey } from "@/lib/colors";

type Props = {
  /** 見出し（画面の読み上げにも使う） */
  legend: string;
  value: ChildColorKey;
  onChange: (key: ChildColorKey) => void;
  /** ほかの子が使っている色（「〇〇と同じ色」と知らせる） */
  usedBy?: Partial<Record<ChildColorKey, string>>;
  /** 見本に使う顔（今選んでいる顔） */
  face?: FaceKey;
};

export function ColorPicker({ legend, value, onChange, usedBy = {}, face }: Props) {
  const same = usedBy[value];
  return (
    <fieldset>
      <legend className="mb-1 block text-sm font-bold text-teal">{legend}</legend>
      <div className="grid grid-cols-6 gap-1">
        {CHILD_COLOR_KEYS.map((k) => {
          const p = CHILD_PALETTE[k];
          const on = k === value;
          return (
            <button
              key={k}
              type="button"
              aria-pressed={on}
              aria-label={`${p.name}色`}
              data-color={k}
              onClick={() => onChange(k)}
              className={`flex min-h-14 flex-col items-center justify-center rounded-2xl border-2 text-[11px] ${on ? "font-bold" : "border-transparent text-sub"}`}
              style={on ? { borderColor: p.main, backgroundColor: p.soft, color: p.deep } : undefined}
            >
              <ChildFace color={p.main} face={face} size={30} />
              {p.name}
            </button>
          );
        })}
      </div>
      {same && <p className="mt-1 text-xs text-mustard-deep">{same}と同じ色です。見分けやすいよう、ちがう色もえらべます</p>}
    </fieldset>
  );
}
