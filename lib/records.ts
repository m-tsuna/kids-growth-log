// 記録の直し・削除・元に戻すで使う計算（画面とは別にして、単体テストできるようにする）

import { MEASURES, type AppData, type GrowthRecord } from "./types.ts";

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

/** 記録への1回の操作。before が null なら新しく入れた、after が null なら消した */
export type RecordChange = { before: GrowthRecord | null; after: GrowthRecord | null };

/** 中身（日付と値）が同じか */
function sameContent(a: GrowthRecord | null, b: GrowthRecord | null): boolean {
  if (a === null || b === null) return a === b;
  return a.id === b.id && a.childId === b.childId && a.date === b.date && MEASURES.every((k) => a[k] === b[k]);
}

/** その操作のあと、記録が変わっていないか。直し・CSV の読み込みなどで変わっていたら、新しい値を消さないよう「元に戻す」を出さない */
export function canUndo(data: AppData, change: RecordChange): boolean {
  const id = (change.after ?? change.before)?.id;
  return sameContent(data.records.find((r) => r.id === id) ?? null, change.after);
}

/**
 * 操作の前に戻す。
 * 記録がそのあと変わった・その子がもういない・戻す日に別の記録ができているときは null（今ある記録を消さないため）
 */
export function undoChange(data: AppData, change: RecordChange): AppData | null {
  const { before, after } = change;
  if (!canUndo(data, change)) return null;
  if (before === null) return after === null ? null : removeRecord(data, after.id);
  if (!data.children.some((c) => c.id === before.childId)) return null;
  if (sameDayRecord(data.records, before.childId, before.date, before.id)) return null;
  return after === null ? { ...data, records: [...data.records, before] } : replaceRecord(data, before);
}

// ----- 「元に戻す」のために、最後の1回だけ覚えておく -----
// 画面を読み直すと消える（端末には保存しない）。合言葉 at は、操作のあとのホームの URL に付けるものと同じ

let last: { at: string; change: RecordChange } | null = null;

export function rememberChange(at: string, change: RecordChange): void {
  last = { at, change };
}

export function recallChange(at: string): RecordChange | null {
  return last !== null && last.at === at ? last.change : null;
}

export function forgetChange(): void {
  last = null;
}
