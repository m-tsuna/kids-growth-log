// CSV の書き出し・読み込み（requirements.md 10章）
//
// 1行に1回の記録。全員分を1つのファイルにする。Numbers・Excel で文字化けしないよう、先頭に BOM を付ける。
// 記録が1つも無い子どもも残せるよう、その子は「測った日」が空の行を1行書く。

import { isValidYmd } from "./age.ts";
import { MEASURES, type AppData, type Child, type GrowthRecord, type MeasureKey, type Sex } from "./types.ts";

export const CSV_HEADER = ["呼び名", "性別", "生年月日", "測った日", "身長cm", "体重kg", "頭囲cm", "胸囲cm", "足cm"] as const;
const BOM = "\uFEFF";
const SEX_TEXT: Record<Sex, string> = { male: "男", female: "女" };

/** カンマ・引用符・改行を含む欄は "" で囲む */
function cell(v: string): string {
  return /[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

/** 書き出す CSV の文字（BOM 付き） */
export function toCsv(data: AppData): string {
  const lines = [CSV_HEADER.join(",")];
  for (const child of data.children) {
    const base = [child.name, SEX_TEXT[child.sex], child.birth];
    const records = data.records
      .filter((r) => r.childId === child.id)
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    if (records.length === 0) lines.push([...base, "", "", "", "", "", ""].map(cell).join(","));
    for (const r of records) {
      const values = MEASURES.map((k) => (r[k] === undefined ? "" : String(r[k])));
      lines.push([...base, r.date, ...values].map(cell).join(","));
    }
  }
  return BOM + lines.join("\r\n") + "\r\n";
}

/** CSV の文字を欄の表に分ける（"" で囲んだ欄の中のカンマ・改行にも対応） */
export function splitCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  // 空の行（Excel が最後に足すものなど）は外す
  return rows.filter((r) => r.some((f) => f.trim() !== ""));
}

/** 読み込んだ1行 */
export type CsvRow = {
  name: string;
  sex: Sex;
  birth: string;
  date: string | null;
  values: Partial<Record<MeasureKey, number>>;
};

export type ParseResult = { ok: true; rows: CsvRow[] } | { ok: false; errors: string[] };

const NOT_OUR_FILE = "このファイルは読み込めません → このアプリで書き出した CSV を選んでください";

/** CSV を読んで確かめる。1行でもおかしければ、何も読み込まない（今の記録を守るため） */
export function parseCsv(text: string): ParseResult {
  const table = splitCsv(text.replace(/^\uFEFF/, ""));
  if (table.length === 0) return { ok: false, errors: [NOT_OUR_FILE] };
  const header = table[0].map((h) => h.trim());
  if (header.length !== CSV_HEADER.length || header.some((h, i) => h !== CSV_HEADER[i])) {
    return { ok: false, errors: [NOT_OUR_FILE] };
  }

  const rows: CsvRow[] = [];
  const errors: string[] = [];
  table.slice(1).forEach((f, i) => {
    const line = i + 2; // 見出しが1行目
    const problems: string[] = [];
    if (f.length !== CSV_HEADER.length) {
      errors.push(`${line}行目：欄の数が違います`);
      return;
    }
    const [name, sexText, birth, date, ...nums] = f.map((x) => x.trim());
    if (name === "") problems.push("呼び名が空です");
    const sex = sexText === "男" ? "male" : sexText === "女" ? "female" : null;
    if (!sex) problems.push("性別は「男」か「女」");
    if (!isValidYmd(birth)) problems.push("生年月日の形が違います（例 2024-04-01）");
    if (date !== "" && !isValidYmd(date)) problems.push("測った日の形が違います（例 2024-06-01）");
    const values: CsvRow["values"] = {};
    MEASURES.forEach((k, j) => {
      const s = nums[j];
      if (s === "") return;
      const n = Number(s);
      if (!/^\d+(\.\d+)?$/.test(s) || !(n > 0)) problems.push(`${CSV_HEADER[4 + j]}が数字ではありません`);
      else values[k] = n;
    });
    if (date === "" && Object.keys(values).length > 0) problems.push("測った日が空です");
    if (problems.length > 0) {
      errors.push(`${line}行目：${problems.join("、")}`);
      return;
    }
    rows.push({ name, sex: sex!, birth, date: date === "" ? null : date, values });
  });
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, rows };
}

/**
 * 読み込んだ行を今の記録に合わせる
 * - 子どもは「呼び名＋生年月日」が同じなら同じ子。知らない子は登録する
 * - 同じ子・同じ日の記録は、ファイルの値で置き換える（2回読み込んでも重ならない）
 */
export function mergeRows(data: AppData, rows: CsvRow[], newId: () => string): { data: AppData; added: number; replaced: number } {
  const children: Child[] = [...data.children];
  const records: GrowthRecord[] = [...data.records];
  let added = 0;
  let replaced = 0;
  for (const row of rows) {
    let child = children.find((c) => c.name === row.name && c.birth === row.birth);
    if (!child) {
      child = { id: newId(), name: row.name, sex: row.sex, birth: row.birth };
      children.push(child);
    }
    if (row.date === null) continue;
    const record: GrowthRecord = { id: newId(), childId: child.id, date: row.date, ...row.values };
    const at = records.findIndex((r) => r.childId === child.id && r.date === row.date);
    if (at >= 0) {
      records[at] = { ...record, id: records[at].id };
      replaced++;
    } else {
      records.push(record);
      added++;
    }
  }
  return { data: { ...data, children, records }, added, replaced };
}
