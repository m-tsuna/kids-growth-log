// 記録の保存（その iPhone の中の localStorage だけ。外には送らない）
//
// 画面のどこからでも同じデータを見られるよう、読み込んだデータを1つだけ持ち、
// 変わったら画面に知らせる（useSyncExternalStore で使う）。

import { isChildColorKey } from "./colors.ts";
import { isFaceKey } from "./faces.ts";
import { isValidYmd } from "./age.ts";
import { EMPTY_DATA, MEASURES, type AppData, type Child, type GrowthRecord } from "./types.ts";

export const STORAGE_KEY = "kids-growth-log:v1";
/** 最後に見ていた子の ID。記録とは別に置く（書き換えに失敗しても記録に影響しない） */
const LAST_CHILD_KEY = "kids-growth-log:last-child";

/**
 * 保存されていた中身を確かめて取り出す。
 * 壊れた項目はその項目だけ外す（1件まるごと捨てると、次の保存で消えてしまうため）。
 */
export function sanitize(raw: unknown): AppData {
  if (!raw || typeof raw !== "object") return EMPTY_DATA;
  const o = raw as Record<string, unknown>;
  const children: Child[] = [];
  for (const c of Array.isArray(o.children) ? o.children : []) {
    if (!c || typeof c !== "object") continue;
    const x = c as Record<string, unknown>;
    if (typeof x.id !== "string" || typeof x.name !== "string" || typeof x.birth !== "string" || !isValidYmd(x.birth)) continue;
    const child: Child = { id: x.id, name: x.name, sex: x.sex === "female" ? "female" : "male", birth: x.birth };
    if (isChildColorKey(x.color)) child.color = x.color; // 知らない色の名前なら外す（並び順の色になる）
    if (isFaceKey(x.face)) child.face = x.face;
    children.push(child);
  }
  const ids = new Set(children.map((c) => c.id));
  const records: GrowthRecord[] = [];
  for (const r of Array.isArray(o.records) ? o.records : []) {
    if (!r || typeof r !== "object") continue;
    const x = r as Record<string, unknown>;
    if (typeof x.id !== "string" || typeof x.childId !== "string" || !ids.has(x.childId)) continue;
    if (typeof x.date !== "string" || !isValidYmd(x.date)) continue;
    const rec: GrowthRecord = { id: x.id, childId: x.childId, date: x.date };
    for (const k of MEASURES) {
      const v = x[k];
      if (typeof v === "number" && Number.isFinite(v) && v > 0) rec[k] = v; // おかしな値の項目だけ外す
    }
    records.push(rec);
  }
  const lastExportAt = typeof o.lastExportAt === "string" && isValidYmd(o.lastExportAt) ? o.lastExportAt : null;
  return { children, records, lastExportAt };
}

let current: AppData | null = null;
let saveError: string | null = null;
const listeners = new Set<() => void>();

function readStorage(): AppData {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    return text ? sanitize(JSON.parse(text)) : EMPTY_DATA;
  } catch {
    return EMPTY_DATA;
  }
}

/** 今のデータ（ブラウザの中でだけ呼ぶ） */
export function getData(): AppData {
  if (current === null) current = readStorage();
  return current;
}

/** 保存に失敗したときの文（なければ null） */
export function getSaveError(): string | null {
  return saveError;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // ほかのタブで書き換えられたら読み直す
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      current = readStorage();
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** データを書き換えて保存する。保存できなければ false */
export function setData(next: AppData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    saveError = null;
    current = next;
    listeners.forEach((l) => l());
    return true;
  } catch {
    saveError = "保存できませんでした → iPhone の空き容量を確かめるか、プライベートブラウズをやめて開き直してください";
    listeners.forEach((l) => l());
    return false;
  }
}

/** 最後に見ていた子の ID（まだなら null。もういない子の ID のこともある） */
export function getLastChildId(): string | null {
  try {
    return localStorage.getItem(LAST_CHILD_KEY);
  } catch {
    return null;
  }
}

export function setLastChildId(id: string): void {
  if (getLastChildId() === id) return;
  try {
    localStorage.setItem(LAST_CHILD_KEY, id);
  } catch {
    // 覚えられなくても、1人目が出るだけなので知らせない
  }
  listeners.forEach((l) => l());
}

/** 記録を消さないようブラウザに頼む（断られても動きは変わらない） */
export function requestPersist(): void {
  try {
    void navigator.storage?.persist?.();
  } catch {
    // 古いブラウザなど。何もしない
  }
}

/** 新しい ID（ボタンを押したときに呼ぶ） */
export function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}
