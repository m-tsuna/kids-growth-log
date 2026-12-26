// 計算の部品の単体テスト（node --test tests/unit/lib.test.ts）
// データはすべて、にせの子ども「テスト太郎」など。本物の記録は使わない。

import { test } from "node:test";
import assert from "node:assert/strict";
import { ageInMonths, ageParts, formatAge, formatInterval, isValidYmd, todayYmd } from "../../lib/age.ts";
import { checkRecord } from "../../lib/validate.ts";
import { mergeRows, parseCsv, toCsv } from "../../lib/csv.ts";
import { sanitize } from "../../lib/storage.ts";
import { bandPosition, bandRows, fullRange, percentilesAt, rangeOptions } from "../../lib/growth.ts";
import { checkChild, countBeforeBirth, removeChild, restoreChild } from "../../lib/children.ts";
import { defaultFace, faceOf } from "../../lib/faces.ts";
import { colorKeyOf, firstUnusedColor, withResolvedColors } from "../../lib/colors.ts";
import type { AppData } from "../../lib/types.ts";
import { newestFirst, removeRecord, replaceRecord, sameDayRecord, undoChange } from "../../lib/records.ts";

// ===== 月齢 =====
test("月齢：生まれた日は0歳0か月0日", () => {
  assert.deepEqual(ageParts("2024-04-01", "2024-04-01"), { years: 0, months: 0, days: 0 });
});

test("月齢：ピヨログと同じ数え方（16日生まれ）", () => {
  assert.deepEqual(ageParts("2023-10-16", "2023-12-18"), { years: 0, months: 2, days: 2 });
  assert.deepEqual(ageParts("2023-10-16", "2024-03-15"), { years: 0, months: 4, days: 28 }); // うるう年の2月をまたぐ
  assert.deepEqual(ageParts("2023-10-16", "2026-11-22"), { years: 3, months: 1, days: 6 });
  assert.equal(formatAge("2023-10-16", "2026-11-22"), "3歳1か月");
});

test("月齢：月末生まれ（1/31 生まれの2月末は1か月ちょうど）", () => {
  assert.deepEqual(ageParts("2025-01-31", "2025-02-28"), { years: 0, months: 1, days: 0 });
  assert.deepEqual(ageParts("2025-01-31", "2025-03-30"), { years: 0, months: 1, days: 30 });
  assert.deepEqual(ageParts("2025-01-31", "2025-03-31"), { years: 0, months: 2, days: 0 });
});

test("月齢：うるう日生まれ", () => {
  assert.deepEqual(ageParts("2024-02-29", "2025-02-28"), { years: 1, months: 0, days: 0 });
});

test("月齢：生まれる前・ありえない日付は null", () => {
  assert.equal(ageParts("2024-04-01", "2024-03-31"), null);
  assert.equal(ageParts("2024-04-01", "2024-02-30"), null);
  assert.equal(isValidYmd("20266-01-01"), false);
  assert.equal(isValidYmd("0026-01-01"), false);
});

test("月齢（小数）と間隔", () => {
  assert.ok(Math.abs(ageInMonths("2024-04-01", "2024-06-16")! - (2 + 15 / 30.4375)) < 1e-9);
  assert.equal(formatInterval("2024-04-01", "2024-06-01"), "2か月で");
  assert.equal(formatInterval("2024-06-01", "2024-06-13"), "12日で");
  assert.equal(todayYmd(new Date(2026, 0, 5)), "2026-01-05");
});

// ===== 入力の確かめ =====
const BIRTH = "2024-04-01";
const TODAY = "2025-04-01";

test("確かめ：ふつうの値は何も言わない", () => {
  const r = checkRecord({ date: "2025-03-01", height: "75.2", weight: "9.4" }, BIRTH, [], TODAY);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings, []);
  assert.deepEqual(r.values, { height: 75.2, weight: 9.4 });
});

test("確かめ：何も入っていない・数字でないとエラー", () => {
  assert.ok(checkRecord({ date: "2025-03-01", height: "", weight: "" }, BIRTH, [], TODAY).errors.length > 0);
  assert.ok(checkRecord({ date: "2025-03-01", height: "abc", weight: "" }, BIRTH, [], TODAY).errors.length > 0);
  assert.ok(checkRecord({ date: "", height: "75", weight: "" }, BIRTH, [], TODAY).errors.length > 0);
});

test("確かめ：全角の数字も受け付ける", () => {
  assert.deepEqual(checkRecord({ date: "2025-03-01", height: "７５．２", weight: "" }, BIRTH, [], TODAY).values, { height: 75.2 });
});

test("確かめ：小数点の打ち忘れ・g で入れた体重に候補を出す", () => {
  assert.match(checkRecord({ date: "2025-03-01", height: "850", weight: "" }, BIRTH, [], TODAY).warnings[0], /85\.0cm ではありませんか/);
  assert.match(checkRecord({ date: "2025-03-01", height: "", weight: "9500" }, BIRTH, [], TODAY).warnings[0], /9\.5kg ではありませんか/);
});

test("確かめ：前回より3cm以上低いと聞く（1cm未満のずれは聞かない）", () => {
  const prev = [{ id: "a", childId: "c", date: "2025-02-01", height: 75.0 }];
  assert.match(checkRecord({ date: "2025-03-01", height: "71.5", weight: "" }, BIRTH, prev, TODAY).warnings[0], /3\.5cm 低く/);
  assert.deepEqual(checkRecord({ date: "2025-03-01", height: "74.4", weight: "" }, BIRTH, prev, TODAY).warnings, []);
});

test("確かめ：生まれる前・明日以降の日付", () => {
  assert.match(checkRecord({ date: "2024-03-01", height: "50", weight: "" }, BIRTH, [], TODAY).warnings.join(), /生まれる前/);
  assert.match(checkRecord({ date: "2025-04-02", height: "75", weight: "" }, BIRTH, [], TODAY).warnings.join(), /明日以降/);
});

// ===== CSV =====
let seq = 0;
const id = () => `id${++seq}`;
const SAMPLE: AppData = {
  children: [
    { id: "c1", name: "テスト太郎", sex: "male", birth: "2024-04-01" },
    { id: "c2", name: "テスト,花子", sex: "female", birth: "2025-02-01" }, // カンマ入りの呼び名
    { id: "c3", name: "記録なし", sex: "male", birth: "2025-06-01" },
  ],
  records: [
    { id: "r2", childId: "c1", date: "2024-06-01", height: 58.0, weight: 5.6 },
    { id: "r1", childId: "c1", date: "2024-04-01", height: 49.5 },
    { id: "r3", childId: "c2", date: "2025-03-01", weight: 4.2 },
  ],
  lastExportAt: null,
};

test("CSV：BOM 付きで、見出しのあとに日付の順で並ぶ", () => {
  const csv = toCsv(SAMPLE);
  assert.ok(csv.startsWith("\uFEFF呼び名,性別,生年月日,測った日,身長cm,体重kg,頭囲cm,胸囲cm,足cm\r\n"));
  const lines = csv.trim().split("\r\n");
  assert.equal(lines[1], "テスト太郎,男,2024-04-01,2024-04-01,49.5,,,,");
  assert.equal(lines[2], "テスト太郎,男,2024-04-01,2024-06-01,58,5.6,,,");
  assert.equal(lines[3], '"テスト,花子",女,2025-02-01,2025-03-01,,4.2,,,');
  assert.equal(lines[4], "記録なし,男,2025-06-01,,,,,,");
});

test("CSV：書いて読むと元どおり（空の状態に読み込む）", () => {
  const parsed = parseCsv(toCsv(SAMPLE));
  assert.ok(parsed.ok);
  const { data } = mergeRows({ children: [], records: [], lastExportAt: null }, parsed.rows, id);
  assert.deepEqual(data.children.map((c) => [c.name, c.sex, c.birth]), SAMPLE.children.map((c) => [c.name, c.sex, c.birth]));
  const pick = (d: AppData) =>
    d.records
      .map((r) => {
        const c = d.children.find((x) => x.id === r.childId)!;
        return JSON.stringify({ child: c.name, date: r.date, height: r.height, weight: r.weight });
      })
      .sort();
  assert.deepEqual(pick(data), pick(SAMPLE));
});

test("CSV：同じファイルを2回読み込んでも重ならない", () => {
  const parsed = parseCsv(toCsv(SAMPLE));
  assert.ok(parsed.ok);
  const once = mergeRows(SAMPLE, parsed.rows, id);
  assert.equal(once.added, 0);
  assert.equal(once.replaced, 3);
  assert.equal(once.data.children.length, 3);
  assert.equal(once.data.records.length, 3);
});

test("CSV：Excel で保存し直した形（BOM なし・LF・最後に空行）も読める", () => {
  const text = "呼び名,性別,生年月日,測った日,身長cm,体重kg,頭囲cm,胸囲cm,足cm\nテスト太郎,男,2024-04-01,2024-06-01,58.0,5.6,,,\n\n";
  const parsed = parseCsv(text);
  assert.ok(parsed.ok);
  assert.deepEqual(parsed.rows[0].values, { height: 58, weight: 5.6 });
});

test("CSV：ほかのファイル・壊れた行は何も読み込まない", () => {
  const other = parseCsv("これはただのメモです\n買い物：牛乳");
  assert.equal(other.ok, false);
  if (!other.ok) assert.match(other.errors[0], /このアプリで書き出した CSV/);

  const broken = parseCsv(
    "呼び名,性別,生年月日,測った日,身長cm,体重kg,頭囲cm,胸囲cm,足cm\nテスト太郎,男,2024-04-01,2024-06-01,58.0,,,,\nテスト太郎,男,2024-04-01,2024-13-01,abc,,,,\n",
  );
  assert.equal(broken.ok, false);
  if (!broken.ok) assert.match(broken.errors[0], /^3行目：/);
});

// ===== 保存の中身の確かめ =====
test("保存：壊れた項目だけ外す", () => {
  const data = sanitize({
    children: [{ id: "c1", name: "テスト太郎", sex: "male", birth: "2024-04-01" }, { id: "x", name: 1 }],
    records: [
      { id: "r1", childId: "c1", date: "2024-06-01", height: 58, weight: "おかしい" },
      { id: "r2", childId: "なし", date: "2024-06-01", height: 58 },
      { id: "r3", childId: "c1", date: "2024-02-30", height: 58 },
    ],
    lastExportAt: "2024-06-01",
  });
  assert.equal(data.children.length, 1);
  assert.deepEqual(data.records, [{ id: "r1", childId: "c1", date: "2024-06-01", height: 58 }]);
  assert.equal(data.lastExportAt, "2024-06-01");
  assert.deepEqual(sanitize("こわれた"), { children: [], records: [], lastExportAt: null });
});

// ===== 成長曲線 =====
test("成長曲線：表の点ではその値、点の間は直線でつなぐ", () => {
  // 男の子の身長・出生時の 50 パーセンタイル（概要 PDF の表2 の 49.4）
  assert.equal(percentilesAt("height", "male", 0)![3], 49.42);
  // 1.5か月と2.5か月の真ん中
  const mid = percentilesAt("height", "male", 2)![3];
  assert.ok(Math.abs(mid - (55.46 + 59.16) / 2) < 1e-9);
  assert.equal(percentilesAt("height", "male", 200), null);
});

test("成長曲線：帯の中・外", () => {
  assert.equal(bandPosition("height", "male", 0, 49), "inside");
  assert.equal(bandPosition("height", "male", 0, 44), "below");
  assert.equal(bandPosition("height", "male", 0, 54), "above");
});

test("子どもの色：選んだ色を使い、選んでいなければ並び順の色。新しい子は使っていない色", () => {
  assert.equal(colorKeyOf([{ color: "momo" }], 0), "momo");
  assert.equal(colorKeyOf([{}, {}], 1), "sango");
  // 1人目が「さんご」を選び、2人目（CSV から読み込んで色なし）は、同じ色にならず「そら」
  assert.equal(colorKeyOf([{ color: "sango" }, {}], 1), "sora");
  // 色なしの子の後ろの子が選んだ色も避ける
  assert.equal(colorKeyOf([{}, { color: "sora" }], 0), "sango");
  // 保存するときは全員分の色を書き込む
  assert.deepEqual(withResolvedColors([{ color: "sango" }, {}]).map((c) => c.color), ["sango", "sora"]);
  assert.equal(firstUnusedColor([]), "sora");
  assert.equal(firstUnusedColor([{ color: "sora" }, { color: "sango" }]), "kusa");
  assert.equal(firstUnusedColor([{ color: "kusa" }]), "sora");
});

test("保存したデータの色：知らない色の名前は外し、子どもは残す", () => {
  const data = sanitize({
    children: [
      { id: "a", name: "テスト太郎", sex: "male", birth: "2023-05-10", color: "fuji", face: "kidMash" },
      { id: "b", name: "テスト次郎", sex: "male", birth: "2025-03-01", color: "ないいろ", face: "toString" },
    ],
    records: [],
    lastExportAt: null,
  });
  assert.equal(data.children[0].color, "fuji");
  assert.equal(data.children.length, 2);
  assert.equal(data.children[1].color, undefined);
  assert.equal(data.children[0].face, "kidMash");
  assert.equal(data.children[1].face, undefined); // 知らない顔の名前なら外す
});


test("子どもの確かめ：明日以降・同じ子はだめ。直している本人とは比べない", () => {
  const kids = [{ id: "a", name: "テスト太郎", sex: "male" as const, birth: "2024-05-10" }];
  assert.equal(checkChild({ name: "テスト太郎", birth: "2024-05-10" }, kids, "2026-01-01").length, 1);
  assert.equal(checkChild({ name: "テスト太郎", birth: "2024-05-10" }, kids, "2026-01-01", kids[0]).length, 0);
  // 長い呼び名でも、変えていなければ止めない。変えたら止める
  const long = { ...kids[0], name: "あ".repeat(21) };
  assert.equal(checkChild(long, [long], "2026-01-01", long).length, 0);
  assert.equal(checkChild({ ...long, name: "い".repeat(21) }, [long], "2026-01-01", long).length, 1);
  assert.equal(checkChild({ name: "テスト次郎", birth: "2026-01-02" }, kids, "2026-01-01").length, 1);
});

test("子どもの削除：その子の記録だけ消え、残った子の色は変わらず、元に戻せる", () => {
  const data: AppData = {
    children: [
      { id: "a", name: "テスト太郎", sex: "male", birth: "2024-05-10" },
      { id: "b", name: "テスト次郎", sex: "male", birth: "2025-03-01" },
    ],
    records: [
      { id: "1", childId: "a", date: "2025-05-10", height: 74.5 },
      { id: "2", childId: "b", date: "2025-05-10", height: 60 },
    ],
    lastExportAt: null,
  };
  assert.equal(countBeforeBirth(data.records, "a", "2025-05-10"), 0);
  assert.equal(countBeforeBirth(data.records, "a", "2025-05-11"), 1);
  const colorOfB = colorKeyOf(data.children, 1);
  const result = removeChild(data, "a")!;
  assert.deepEqual(result.data.records.map((r) => r.id), ["2"]);
  assert.equal(colorKeyOf(result.data.children, 0), colorOfB);
  const back = restoreChild(result.data, result.removed)!;
  assert.deepEqual(back.children.map((c) => c.id), ["a", "b"]);
  assert.deepEqual(back.records.map((r) => r.id).sort(), ["1", "2"]);
  assert.equal(restoreChild(back, result.removed), back);
  assert.equal(removeChild(data, "ない"), null);
  // 同じ呼び名・生年月日の子がいたら戻さない
  const twin = { ...result.data, children: [{ ...result.data.children[0], name: "テスト太郎", birth: "2024-05-10" }] };
  assert.equal(restoreChild(twin, result.removed), null);
});

test("顔：選んでいなければ性別と年齢に合わせ、選んだ顔はそのまま", () => {
  assert.equal(defaultFace("male", "2024-05-10", "2025-05-09"), "babyCurl");
  assert.equal(defaultFace("male", "2024-05-10", "2025-05-10"), "kidShort");
  assert.equal(defaultFace("female", "2024-05-10", "2030-05-10"), "schoolLong");
  assert.equal(defaultFace(null, "", "2025-01-01"), "kidShort"); // まだ何も入れていないとき
  assert.equal(faceOf({ id: "a", name: "テスト太郎", sex: "male", birth: "2024-05-10", face: "schoolPony" }, "2025-01-01"), "schoolPony");
});

test("成長曲線：胸囲は平成22年の表、足のサイズは帯なし", () => {
  assert.equal(percentilesAt("chest", "male", 0)![3], 32.0); // 表3 出生時 男子 中央値
  assert.equal(percentilesAt("chest", "female", 1.5)![0], 32.86); // 0年1〜2月未満 女子 3パーセンタイル
  assert.equal(percentilesAt("chest", "male", 12.5)![6], 50.09); // 1年0〜1月未満 男子 97パーセンタイル
  assert.equal(percentilesAt("chest", "female", 75)![3], 55.11); // 6年0〜6月未満 女子 中央値
  assert.equal(bandPosition("chest", "male", 12.5, 46), "inside");
  assert.equal(bandPosition("foot", "male", 12, 13), null);
  assert.deepEqual(bandRows("foot", "male", 36), []);
  assert.equal(percentilesAt("head", "male", 40), null); // 頭囲の帯は途中まで
});

test("確かめ：頭囲・胸囲・足だけでも保存でき、打ち忘れに候補を出す", () => {
  const ok = checkRecord({ date: "2025-04-01", head: "46.0", foot: "12.5" }, "2024-04-01", [], "2026-01-01");
  assert.deepEqual([ok.errors, ok.warnings, ok.values], [[], [], { head: 46, foot: 12.5 }]);
  const typo = checkRecord({ date: "2025-04-01", head: "460", chest: "あ" }, "2024-04-01", [], "2026-01-01");
  assert.deepEqual(typo.warnings, ["頭囲は 46.0cm ではありませんか？"]);
  assert.equal(typo.errors.length, 1);
});

test("確かめ：0 とけた外れの値は保存させない（CSV が読み込めなくなる・グラフが固まるため）", () => {
  for (const k of ["height", "weight", "head", "chest", "foot"] as const) {
    assert.equal(checkRecord({ date: "2025-04-01", [k]: "0" }, "2024-04-01", [], "2026-01-01").errors.length, 1, k);
    assert.equal(checkRecord({ date: "2025-04-01", [k]: "8531250000" }, "2024-04-01", [], "2026-01-01").errors.length, 1, k);
  }
  assert.equal(checkRecord({ date: "2025-04-01", weight: "12500" }, "2024-04-01", [], "2026-01-01").errors.length, 0); // g で入れた体重は聞くだけ
});

test("記録の直し・削除：元に戻せる。その日に別の記録ができていたら、今の記録を消さないよう戻さない", () => {
  const child = { id: "c", name: "テスト太郎", sex: "male" as const, birth: "2024-04-01" };
  const a = { id: "a", childId: "c", date: "2025-01-01", height: 70 };
  const b = { id: "b", childId: "c", date: "2025-02-01", height: 71 };
  const data = { children: [child], records: [a, b], lastExportAt: null };
  assert.deepEqual(newestFirst(data.records, "c").map((r) => r.id), ["b", "a"]);
  const a2 = { ...a, height: 72 };
  const edited = replaceRecord(data, a2);
  assert.deepEqual(undoChange(edited, { before: a, after: a2 }), data);
  assert.equal(undoChange(replaceRecord(data, { ...a, height: 74, weight: 9.2 }), { before: a, after: a2 }), null); // 直したあと CSV の読み込みなどで変わった
  const removed = removeRecord(data, "a");
  assert.deepEqual(undoChange(removed, { before: a, after: null })?.records, [b, a]);
  assert.equal(undoChange({ ...removed, records: [b, { ...a, id: "x" }] }, { before: a, after: null }), null); // 同じ日に別の記録
  assert.equal(undoChange({ ...removed, children: [] }, { before: a, after: null }), null); // その子がもういない
  assert.deepEqual(undoChange(data, { before: null, after: a }), removed); // 新しく入れた記録の取り消し
  assert.equal(undoChange(edited, { before: null, after: a }), null); // 入れたあとに直した記録は、取り消しで消さない
  assert.equal(sameDayRecord(data.records, "c", "2025-01-01", "a"), undefined);
  assert.equal(sameDayRecord(data.records, "c", "2025-02-01", "a")?.id, "b");
});

test("グラフの期間：1歳までの子には選択肢を出さない。全部より短いものだけ", () => {
  assert.deepEqual([10, 12, 13, 24, 25, 37, 80].map(fullRange), [12, 12, 24, 24, 36, 48, 84]);
  assert.deepEqual(rangeOptions(12), []);
  assert.deepEqual(rangeOptions(24), [12]);
  assert.deepEqual(rangeOptions(36), [12]);
  assert.deepEqual(rangeOptions(48), [12, 36]);
});
