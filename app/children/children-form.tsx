"use client";

// 子どもの登録（F-01）：呼び名 → 性別 → 生年月日 → 登録

import { useRouter } from "next/navigation";
import { useState } from "react";
import { childColor, useAppData } from "@/components/use-app-data";
import { DateField } from "@/components/date-field";
import { BTN_PRIMARY, CARD, INPUT, LABEL } from "@/components/ui";
import { daysBetween, formatAge, isValidYmd, todayYmd } from "@/lib/age";
import { newId, setData } from "@/lib/storage";
import type { Sex } from "@/lib/types";

const NAME_MAX = 20;

export function ChildrenForm() {
  const router = useRouter();
  const { data, saveError } = useAppData();
  const [today] = useState(() => todayYmd());
  const [name, setName] = useState("");
  const [sex, setSex] = useState<Sex | null>(null);
  const [birth, setBirth] = useState("");
  const [birthIncomplete, setBirthIncomplete] = useState(false);

  const trimmed = name.trim();
  const problems: string[] = [];
  if (trimmed.length > NAME_MAX) problems.push(`呼び名は${NAME_MAX}文字までにしてください`);
  if (birth !== "" && !isValidYmd(birth)) problems.push("生年月日の年は4けたで入れてください");
  if (isValidYmd(birth) && daysBetween(today, birth) > 0) problems.push("生年月日が明日以降になっています");
  if (data.children.some((c) => c.name === trimmed && c.birth === birth)) problems.push("同じ呼び名・生年月日の子が、もう登録されています");
  const ready = trimmed !== "" && sex !== null && isValidYmd(birth) && !birthIncomplete && problems.length === 0;

  function register() {
    if (!ready || sex === null) return;
    const child = { id: newId(), name: trimmed, sex, birth };
    if (setData({ ...data, children: [...data.children, child] })) {
      router.push(`/?child=${child.id}`);
    }
  }

  return (
    <div className="space-y-6">
      {data.children.length === 0 ? (
        <p className="rounded-3xl border-2 border-sky-200 bg-sky-50 p-4 text-sm leading-relaxed text-sky-900">
          <span aria-hidden className="mr-1 text-lg">👋</span>
          はじめに、記録する子どもを登録してください。記録はこの端末の中にだけ保存され、インターネットには送られません。
        </p>
      ) : (
        <section>
          <h2 className="mb-2 text-sm font-bold text-amber-900">登録している子ども</h2>
          <ul className="space-y-2">
            {data.children.map((c, i) => (
              <li key={c.id} className={`rounded-2xl border-2 px-4 py-3 ${childColor(i).soft}`}>
                <span aria-hidden className="mr-1">
                  {childColor(i).animal}
                </span>
                <span className="font-bold">{c.name}</span>
                <span className="ml-2 text-sm">
                  {c.sex === "male" ? "男の子" : "女の子"}・{c.birth} 生まれ（{formatAge(c.birth, today)}）
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <form
        className={`space-y-5 ${CARD}`}
        onSubmit={(e) => {
          e.preventDefault();
          register();
        }}
      >
        <h2 className="font-bold text-amber-900">{data.children.length === 0 ? "1人目を登録" : "もう1人登録"}</h2>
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
          <p className="mt-1 text-xs text-amber-900/70">本名でなくてかまいません</p>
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
                className={`h-12 rounded-2xl text-base ${
                  sex === value ? "border-b-4 border-sky-600 bg-sky-400 font-bold text-white" : "border-2 border-amber-200 bg-white"
                }`}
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

        {problems.length > 0 && (
          <ul className="space-y-1 text-sm text-red-600">
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}
        {saveError && <p className="text-sm text-red-600">{saveError}</p>}

        <button
          type="submit"
          disabled={!ready}
          className={BTN_PRIMARY}
        >
          登録する
        </button>
      </form>
    </div>
  );
}
