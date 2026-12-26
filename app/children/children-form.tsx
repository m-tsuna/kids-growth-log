"use client";

// 子どもの登録（F-01）と、登録した子の直し・削除（F-13）
// 削除は一言確かめてから行い、消したあとも「元に戻す」で記録ごと戻せる

import { useRouter } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { childColor, useAppData } from "@/components/use-app-data";
import { useLeaveCount, useToday } from "@/components/use-page-state";
import { ChildFace } from "@/components/child-face";
import { faceOf } from "@/lib/faces";
import { BTN_SECONDARY, CARD, NOTE_OK, NOTE_WARN } from "@/components/ui";
import { formatAge } from "@/lib/age";
import { countBeforeBirth, removeChild, restoreChild, type RemovedChild } from "@/lib/children";
import { firstUnusedColor, resolveColorKeys, withResolvedColors } from "@/lib/colors";
import { getData, newId, setData } from "@/lib/storage";
import type { Child } from "@/lib/types";
import { ChildFields, type ChildInput } from "./child-fields";

export function ChildrenForm() {
  const router = useRouter();
  const { data, saveError } = useAppData();
  const today = useToday();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // 削除した子と記録。ほかの操作をしても「元に戻す」が消えないよう、知らせとは別に持つ（最後が一番新しい）。
  // 押し間違いで失わないよう、閉じるボタンは付けない
  const [removed, setRemoved] = useState<RemovedChild[]>([]);
  const leaveCount = useLeaveCount();
  // 画面を離れたら、直しかけ・知らせも閉じる
  useLayoutEffect(
    () => () => {
      setEditingId(null);
      setConfirmingDelete(false);
      setNotice(null);
    },
    [],
  );
  const lastRemoved = removed.at(-1);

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
    setNotice(
      keyChanged
        ? `${input.name}の情報を直しました。前の CSV を読み込むと別の子として登録されるので、「バックアップ」で書き出し直してください`
        : `${input.name}の情報を直しました`,
    );
  }

  function remove(id: string) {
    const result = removeChild(getData(), id);
    if (!result || !setData(result.data)) return;
    openEdit(null);
    setRemoved((list) => [...list, result.removed]);
  }

  function undo(target: RemovedChild) {
    const next = restoreChild(getData(), target);
    if (!next) {
      setNotice(`同じ呼び名・生年月日の「${target.child.name}」がいるため戻せません → いまいる子の呼び名か生年月日を直してから、もう一度押してください`);
      return;
    }
    if (!setData(next)) return;
    setRemoved((list) => list.filter((r) => r !== target));
    setNotice(`${target.child.name}を元に戻しました`);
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
              const open = editing?.id === c.id;
              const count = data.records.filter((r) => r.childId === c.id).length;
              return (
                <li key={c.id} data-testid="child-item" className="rounded-[24px] border-2 p-3" style={{ backgroundColor: p.soft, borderColor: p.main }}>
                  <div className="flex items-center gap-2">
                    <ChildFace color={p.main} face={faceOf(c, today)} size={40} />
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
                        warnBirth={(birth) => {
                          const n = birth === c.birth ? 0 : countBeforeBirth(data.records, c.id, birth);
                          return n > 0 ? `この生年月日より前の記録が ${n}件あり、グラフに出なくなります。生年月日は合っていますか？` : null;
                        }}
                      />
                      {confirmingDelete ? (
                        <div role="alert" className={`space-y-3 p-4 ${NOTE_WARN}`}>
                          <p className="text-base font-bold">
                            {c.name}（{c.birth} 生まれ）と、記録 {count}件を削除しますか？
                          </p>
                          <p className="text-sm">
                            すぐなら「元に戻す」で戻せますが、この画面を離れると戻せません。{count > 0 && "心配なときは、先に「バックアップ」で書き出してください。"}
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

      {/* 直している間は、入れる欄が2つ並ばないように登録の枠を隠す（外すと、入れかけの内容が消えるので hidden にする） */}
      <section hidden={editing !== null} className={`space-y-5 ${CARD}`}>
          <h2 className="font-bold text-ink">{data.children.length === 0 ? "1人目を登録" : "もう1人登録"}</h2>
          <ChildFields key={leaveCount} idPrefix="child" defaultColor={firstUnusedColor(data.children)} siblings={data.children} today={today} submitLabel="登録する" onSubmit={register} />
      </section>

      {/* 知らせは、長い画面のどこにいても見えるよう、下のメニューのすぐ上に固定する */}
      {(notice || lastRemoved || saveError) && (
        <>
        {/* 知らせに隠れたボタンも、下まで動かせば押せるようにする余白 */}
        <div aria-hidden className="h-56" />
        <div className="fixed inset-x-0 z-20 mx-auto max-w-md space-y-2 px-4" style={{ bottom: "calc(5rem + env(safe-area-inset-bottom))" }}>
          {saveError && (
            <p role="alert" className="rounded-2xl border-2 border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {saveError}
            </p>
          )}
          {notice && (
            <div role="status" className={`flex items-center justify-between gap-2 px-4 py-2 text-sm ${NOTE_OK}`}>
              <span>{notice}</span>
              <CloseButton onClick={() => setNotice(null)} />
            </div>
          )}
          {lastRemoved && (
            <div role="status" data-testid="removed" className={`flex items-center gap-1 px-4 py-2 text-sm ${NOTE_OK}`}>
              <span className="flex-1">
                {lastRemoved.child.name}（{lastRemoved.child.birth} 生まれ）を削除しました
              </span>
              <button type="button" onClick={() => undo(lastRemoved)} className="min-h-11 shrink-0 rounded-full border-2 border-[#c3dbbf] bg-white px-4 font-bold">
                元に戻す
              </button>
            </div>
          )}
        </div>
        </>
      )}
    </div>
  );
}

function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" aria-label="知らせを閉じる" onClick={onClick} className="h-11 w-11 shrink-0 text-lg">
      ×
    </button>
  );
}
