// 記録の直し・削除・元に戻すで使う計算（画面とは別にして、単体テストできるようにする）

import type { AppData, GrowthRecord } from "./types.ts";

/** その子の記録を、新しい日付が上になるよう並べる */
export function newestFirst(records: GrowthRecord[], childId: string): GrowthRecord[] {
  return records.filter((r) => r.childId === childId).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

/** 同じ子・同じ日の、ほかの記録（1日1件にそろえるため。2件あると CSV で読み込んだとき片方が消える） */
export function sameDayRecord(records: GrowthRecord[], childId: string, date: string, exceptId?: string): GrowthRecord | undefined {
  return records.find((r) => r.childId === childId && r.date === date && r.id !== exceptId);
}

/** 記録を1件置き換える */
export function replaceRecord(data: AppData, record: GrowthRecord): AppData {
  return { ...data, records: data.records.map((r) => (r.id === record.id ? record : r)) };
}

export function removeRecord(data: AppData, id: string): AppData {
  return { ...data, records: data.records.filter((r) => r.id !== id) };
}

/**
 * 直す前・消す前の記録に戻す。
 * その子がもういない・その日に別の記録ができているときは null（今ある記録を消さないため）
 */
export function restoreRecord(data: AppData, before: GrowthRecord): AppData | null {
  if (!data.children.some((c) => c.id === before.childId)) return null;
  if (sameDayRecord(data.records, before.childId, before.date, before.id)) return null;
  return data.records.some((r) => r.id === before.id) ? replaceRecord(data, before) : { ...data, records: [...data.records, before] };
}

// ----- 「元に戻す」のために、最後の1回だけ覚えておく -----
// 画面を読み直すと消える（端末には保存しない）。合言葉 at は、保存したあとのホームの URL に付けるものと同じ

let last: { at: string; before: GrowthRecord } | null = null;

export function rememberBefore(at: string, before: GrowthRecord): void {
  last = { at, before };
}

export function recallBefore(at: string): GrowthRecord | null {
  return last !== null && last.at === at ? last.before : null;
}

export function forgetBefore(): void {
  last = null;
}
