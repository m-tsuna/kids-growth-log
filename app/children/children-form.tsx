"use client";

// 子どもの登録（F-01）：呼び名 → 性別 → 生年月日 → 色 → 登録
// 登録した子の色は、上の一覧でいつでも変えられる（押すとすぐ保存する）

import { useRouter } from "next/navigation";
import { useState } from "react";
import { childColor, useAppData } from "@/components/use-app-data";
import { ChildFace } from "@/components/child-face";
import { ColorPicker } from "@/components/color-picker";
import { DateField } from "@/components/date-field";
import { BTN_PRIMARY, CARD, INPUT, LABEL } from "@/components/ui";
import { daysBetween, formatAge, isValidYmd, todayYmd } from "@/lib/age";
import { firstUnusedColor, resolveColorKeys, withResolvedColors, type ChildColorKey } from "@/lib/colors";
import { newId, setData } from "@/lib/storage";
import type { Child, Sex } from "@/lib/types";

const NAME_MAX = 20;

/** 色ごとに、その色を使っている子の呼び名（自分は除く） */
function usedColors(children: Child[], exceptId?: string): Partial<Record<ChildColorKey, string>> {
  const used: Partial<Record<ChildColorKey, string>> = {};
  const keys = resolveColorKeys(children);
  children.forEach((c, i) => {
    if (c.id !== exceptId) used[keys[i]] ??= c.name;
  });
  return used;
}

export function ChildrenForm() {
  const router = useRouter();
  const { data, saveError } = useAppData();
  const [today] = useState(() => todayYmd());
  const [name, setName] = useState("");
  const [sex, setSex] = useState<Sex | null>(null);
  const [birth, setBirth] = useState("");
  const [birthIncomplete, setBirthIncomplete] = useState(false);
  // 選んでいなければ、ほかの子がまだ使っていない色
  const [pickedColor, setPickedColor] = useState<ChildColorKey | null>(null);
  const color = pickedColor ?? firstUnusedColor(data.children);

  const trimmed = name.trim();
  const problems: string[] = [];
  if (trimmed.length > NAME_MAX) problems.push(`呼び名は${NAME_MAX}文字までにしてください`);
  if (birth !== "" && !isValidYmd(birth)) problems.push("生年月日の年は4けたで入れてください");
  if (isValidYmd(birth) && daysBetween(today, birth) > 0) problems.push("生年月日が明日以降になっています");
  if (data.children.some((c) => c.name === trimmed && c.birth === birth)) problems.push("同じ呼び名・生年月日の子が、もう登録されています");
  const ready = trimmed !== "" && sex !== null && isValidYmd(birth) && !birthIncomplete && problems.length === 0;

  function register() {
    if (!ready || sex === null) return;
    const child: Child = { id: newId(), name: trimmed, sex, birth, color };
    // 前からいる子の色を先に決めてから足す（新しい子の色のせいで、前からいる子の色が変わらないように）
    if (setData({ ...data, children: [...withResolvedColors(data.children), child] })) {
      router.push(`/?child=${child.id}`);
    }
  }

  function changeColor(id: string, key: ChildColorKey) {
    setData({ ...data, children: withResolvedColors(data.children).map((c) => (c.id === id ? { ...c, color: key } : c)) });
  }

  return (
    <div className="space-y-6">
      {data.children.length === 0 ? (
        <p className="rounded-[28px] border-2 border-[#c9dcd9] bg-teal-soft p-4 text-sm leading-relaxed text-teal">
          はじめに、記録する子どもを登録してください。記録はこの端末の中にだけ保存され、インターネットには送られません。
        </p>
      ) : (
        <section>
          <h2 className="mb-2 text-sm font-bold text-teal">登録している子ども</h2>
          <ul className="space-y-3">
            {data.children.map((c, i) => {
              const p = childColor(data.children, i);
              return (
                <li key={c.id} data-testid="child-item" className="rounded-[24px] border-2 p-3" style={{ backgroundColor: p.soft, borderColor: p.main }}>
                  <div className="mb-2 flex items-center gap-2">
                    <ChildFace color={p.main} size={40} />
                    <div>
                      <span className="font-bold">{c.name}</span>
                      <span className="block text-xs text-sub">
                        {c.sex === "male" ? "男の子" : "女の子"}・{c.birth} 生まれ（{formatAge(c.birth, today)}）
                      </span>
                    </div>
                  </div>
                  <ColorPicker
                    legend={`${c.name}の色`}
                    showLegend={false}
                    value={resolveColorKeys(data.children)[i]}
                    onChange={(k) => changeColor(c.id, k)}
                    usedBy={usedColors(data.children, c.id)}
                  />
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-xs text-sub">色を押すと、すぐに変わります</p>
        </section>
      )}

      <form
        className={`space-y-5 ${CARD}`}
        onSubmit={(e) => {
          e.preventDefault();
          register();
        }}
      >
        <h2 className="font-bold text-ink">{data.children.length === 0 ? "1人目を登録" : "もう1人登録"}</h2>
        <div>
          <label htmlFor="child-name" className={LABEL}>
            呼び名
          </label>
          <input
            id="child-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="例）上の子"
            autoComplete="off"
            className={INPUT}
          />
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

        <DateField
          id="child-birth"
          label="生年月日"
          value={birth}
          max={today}
          onChange={(v, bad) => {
            setBirth(v);
            setBirthIncomplete(bad);
          }}
        />

        <ColorPicker legend="色（グラフの線やマークの色）" value={color} onChange={setPickedColor} usedBy={usedColors(data.children)} />

        {problems.length > 0 && (
          <ul className="space-y-1 text-sm text-red-600">
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}
        {saveError && <p className="text-sm text-red-600">{saveError}</p>}

        <button type="submit" disabled={!ready} className={BTN_PRIMARY}>
          登録する
        </button>
      </form>
    </div>
  );
}
