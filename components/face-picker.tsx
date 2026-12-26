"use client";

// 顔を選ぶ部品（スマホの絵文字のように並べ、押して選ぶ。今選んでいる色で見せる）

import { ChildFace } from "@/components/child-face";
import { CHILD_PALETTE, type ChildColorKey } from "@/lib/colors";
import { FACES, FACE_KEYS, type FaceKey } from "@/lib/faces";

export function FacePicker({ value, color, onChange }: { value: FaceKey; color: ChildColorKey; onChange: (key: FaceKey) => void }) {
  const p = CHILD_PALETTE[color];
  return (
    <fieldset>
      <legend className="mb-1 block text-sm font-bold text-teal">顔（{FACES[value]}）</legend>
      <div className="grid grid-cols-6 gap-1">
        {FACE_KEYS.map((k) => {
          const on = k === value;
          return (
            <button
              key={k}
              type="button"
              aria-pressed={on}
              aria-label={FACES[k]}
              data-face-key={k}
              onClick={() => onChange(k)}
              className={`flex h-12 items-center justify-center rounded-2xl border-2 ${on ? "" : "border-transparent"}`}
              style={on ? { borderColor: p.main, backgroundColor: p.soft } : undefined}
            >
              <ChildFace color={p.main} face={k} size={38} />
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
