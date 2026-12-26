"use client";

// 子どもの登録（F-01）と、登録した子の直し・削除（F-13）
// 削除は一言確かめてから行い、消したあとも「元に戻す」で記録ごと戻せる

import { useRouter } from "next/navigation";
import { useState } from "react";
import { childColor, useAppData } from "@/components/use-app-data";
import { ChildFace } from "@/components/child-face";
import { BTN_SECONDARY, CARD, NOTE_OK, NOTE_WARN } from "@/components/ui";
import { formatAge, todayYmd } from "@/lib/age";
import { removeChild, restoreChild, type RemovedChild } from "@/lib/children";
import { firstUnusedColor, resolveColorKeys, withResolvedColors } from "@/lib/colors";
import { getData, newId, setData } from "@/lib/storage";
import type { Child } from "@/lib/types";
import { ChildFields, type ChildInput } from "./child-fields";

type Notice = { text: string; removed?: RemovedChild } | null;

export function ChildrenForm() {
  const router = useRouter();
  const { data, saveError } = useAppData();
  const [today] = useState(() => todayYmd());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  // 直している子がいなくなったら（ほかのタブで消したときなど）、直す画面を閉じた扱いにする
  const editing = data.children.find((c) => c.id === editingId) ?? null;

  function openEdit(id: string | null) {
    setEditingId(id);
    setConfirmingDelete(false);
    setNotice(null);
  }

  function register(input: ChildInput) {
    const child: Child = { id: newId(), ...input };
    const now = getData();
    // 前からいる子の色を先に決めてから足す（新しい子の色のせいで、前からいる子の色が変わらないように）
    if (setData({ ...now, children: [...withResolvedColors(now.children), child] })) {
      router.push(`/?child=${child.id}`);
    }
  }

  function saveEdit(before: Child, input: ChildInput) {
    const now = getData();
    if (!setData({ ...now, children: withResolvedColors(now.children).map((c) => (c.id === before.id ? { ...c, ...input } : c)) })) return;
    openEdit(null);
    // CSV では「呼び名＋生年月日」で同じ子かを見分けるので、変えたら書き出し直してもらう
    const keyChanged = before.name !== input.name || before.birth !== input.birth;
    setNotice({
      text:
        keyChanged && now.lastExportAt
          ? `${input.name}の情報を直しました。前に書き出したファイルを読み込むと別の子として登録されるので、「バックアップ」で書き出し直してください`
          : `${input.name}の情報を直しました`,
    });
  }

  function remove(id: string) {
    const result = removeChild(getData(), id);
    if (!result || !setData(result.data)) return;
    openEdit(null);
    setNotice({ text: `${result.removed.child.name}（${result.removed.child.birth} 生まれ）を削除しました`, removed: result.removed });
  }

  function undo(removed: RemovedChild) {
    if (setData(restoreChild(getData(), removed))) setNotice({ text: `${removed.child.name}を元に戻しました` });
  }

  return (
    <div className="space-y-6">
      {notice && (
        <div role="status" className={`flex items-center justify-between gap-2 px-4 py-3 text-sm ${NOTE_OK}`}>
          <span>{notice.text}</span>
          {notice.removed && (
            <button type="button" onClick={() => undo(notice.removed!)} className="min-h-11 shrink-0 rounded-full border-2 border-[#c3dbbf] bg-white px-4 font-bold">
              元に戻す
            </button>
          )}
        </div>
      )}
      {saveError && <p className="text-sm text-red-600">{saveError}</p>}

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
              const open = editing?.id === c.id;
              const count = data.records.filter((r) => r.childId === c.id).length;
              return (
                <li key={c.id} data-testid="child-item" className="rounded-[24px] border-2 p-3" style={{ backgroundColor: p.soft, borderColor: p.main }}>
                  <div className="flex items-center gap-2">
                    <ChildFace color={p.main} face={c.face} size={40} />
                    <div className="min-w-0 flex-1">
                      <span className="font-bold [overflow-wrap:anywhere]">{c.name}</span>
                      <span className="block text-xs text-sub">
                        {c.sex === "male" ? "男の子" : "女の子"}・{c.birth} 生まれ（{formatAge(c.birth, today)}）・記録 {count}件
                      </span>
                    </div>
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-label={open ? `${c.name}を直すのをやめる` : `${c.name}を直す`}
                      onClick={() => openEdit(open ? null : c.id)}
                      className="h-11 shrink-0 rounded-full border-2 border-line bg-white px-4 text-sm font-bold text-ink"
                    >
                      {open ? "やめる" : "直す"}
                    </button>
                  </div>

                  {open && (
                    <div className="mt-3 space-y-3 rounded-[20px] bg-card p-3">
                      <ChildFields
                        idPrefix="edit"
                        initial={c}
                        defaultColor={resolveColorKeys(data.children)[i]}
                        siblings={data.children}
                        today={today}
                        submitLabel="直した内容を保存する"
                        onSubmit={(input) => saveEdit(c, input)}
                      />
                      {confirmingDelete ? (
                        <div role="alert" className={`space-y-3 p-4 ${NOTE_WARN}`}>
                          <p className="text-base font-bold">
                            {c.name}（{c.birth} 生まれ）と、記録 {count}件を削除しますか？
                          </p>
                          <div className="grid grid-cols-2 gap-2">
                            <button type="button" onClick={() => setConfirmingDelete(false)} className={BTN_SECONDARY}>
                              残す
                            </button>
                            <button type="button" onClick={() => remove(c.id)} className="h-12 w-full rounded-full border-b-4 border-red-900 bg-red-700 text-base font-bold text-white">
                              削除する
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button type="button" onClick={() => setConfirmingDelete(true)} className="h-11 w-full text-sm text-red-700 underline">
                          この子を削除する…
                        </button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* 直している間は、入れる欄が2つ並ばないように登録の枠を隠す */}
      {!editing && (
        <section className={`space-y-5 ${CARD}`}>
          <h2 className="font-bold text-ink">{data.children.length === 0 ? "1人目を登録" : "もう1人登録"}</h2>
          <ChildFields idPrefix="child" defaultColor={firstUnusedColor(data.children)} siblings={data.children} today={today} submitLabel="登録する" onSubmit={register} />
        </section>
      )}
    </div>
  );
}
