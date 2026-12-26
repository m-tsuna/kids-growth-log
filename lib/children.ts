// 子どもの登録・直し・削除で使う計算（画面とは別にして、単体テストできるようにする）

import { daysBetween, isValidYmd } from "./age.ts";
import { withResolvedColors } from "./colors.ts";
import type { AppData, Child, GrowthRecord } from "./types.ts";

export const NAME_MAX = 20;

/** 登録・直しの欄の値を確かめる。original は直す前の値。CSV から入った長い呼び名などで色も変えられなくならないよう、変えていない項目では止めない */
export function checkChild(input: { name: string; birth: string }, children: Child[], today: string, original?: Child): string[] {
  const name = input.name.trim();
  const problems: string[] = [];
  const nameChanged = name !== original?.name;
  const birthChanged = input.birth !== original?.birth;
  if (nameChanged && name.length > NAME_MAX) problems.push(`呼び名は${NAME_MAX}文字までにしてください`);
  if (birthChanged && isValidYmd(input.birth) && daysBetween(today, input.birth) > 0) problems.push("生年月日が明日以降になっています");
  if ((nameChanged || birthChanged) && children.some((c) => c.id !== original?.id && c.name === name && c.birth === input.birth)) problems.push("同じ呼び名・生年月日の子が、もう登録されています");
  return problems;
}

/** 生年月日を直すとき、その日より前の記録が何件あるか（グラフに出なくなるので一言聞く） */
export function countBeforeBirth(records: GrowthRecord[], childId: string, birth: string): number {
  return records.filter((r) => r.childId === childId && daysBetween(birth, r.date) < 0).length;
}

/** 削除した子と記録（「元に戻す」で使う） */
export type RemovedChild = { child: Child; index: number; records: GrowthRecord[] };

/** 子どもと、その子の記録を消す。残った子の色が変わらないよう、先に全員の色を決めておく */
export function removeChild(data: AppData, id: string): { data: AppData; removed: RemovedChild } | null {
  const children = withResolvedColors(data.children);
  const index = children.findIndex((c) => c.id === id);
  if (index < 0) return null;
  return {
    data: { ...data, children: children.filter((c) => c.id !== id), records: data.records.filter((r) => r.childId !== id) },
    removed: { child: children[index], index, records: data.records.filter((r) => r.childId === id) },
  };
}

/**
 * 削除した子と記録を、元の並び順に戻す。
 * 同じ呼び名・生年月日の子がいるときは null（CSV で2人を見分けられず、記録が混ざるため）
 */
export function restoreChild(data: AppData, removed: RemovedChild): AppData | null {
  if (data.children.some((c) => c.id === removed.child.id)) return data; // もう戻っている
  if (data.children.some((c) => c.name === removed.child.name && c.birth === removed.child.birth)) return null;
  const children = [...data.children];
  children.splice(removed.index, 0, removed.child);
  return { ...data, children, records: [...data.records, ...removed.records] };
}
