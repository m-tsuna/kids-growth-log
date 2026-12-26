// 受け入れテスト（requirements.md 12章の T1〜T11）を、画面に出さない Chrome で自動で行う
// 使い方：npm run build のあと  npm run test:e2e
//   テスト用のサーバー（3211番）はこのスクリプトが立て、終わったら必ず止める
// 公開 URL で試す：npm run test:e2e -- https://kids-growth-log.vercel.app
//   （サーバーを止められないので、T11 圏外は手元だけで試す）
// データはすべて、にせの子ども「テスト太郎」「テスト次郎」。本物の記録は使わない。

import puppeteer from "puppeteer-core";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// ===== 設定 =====
const PORT = 3211;
const REMOTE = process.argv[2] ?? null;
const BASE = REMOTE ?? `http://localhost:${PORT}`;
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const ARGS = ["--disable-component-update", "--disable-background-networking", "--no-first-run"];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
function check(no, name, ok, detail = "") {
  results.push({ no, name, ok });
  console.log(`${ok ? "✅" : "❌"} ${no} ${name}${detail ? `（${detail}）` : ""}`);
}

// ----- テスト用サーバー（落ちても必ず止める） -----
let server = null;
async function startServer() {
  if (REMOTE) return;
  server = spawn("node_modules/.bin/next", ["start", "-p", String(PORT)], { stdio: "ignore" });
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(BASE)).ok) return;
    } catch {
      // まだ起動中
    }
    await sleep(200);
  }
  throw new Error("テスト用サーバーが起動しませんでした");
}
function stopServer() {
  if (server && server.exitCode === null) server.kill("SIGINT");
  server = null;
}
process.on("exit", stopServer);

// ----- 画面の操作 -----
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "growth-e2e-"));
const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", userDataDir: path.join(tmp, "profile"), args: ARGS });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
const pageErrors = [];
page.on("pageerror", (e) => pageErrors.push(e.message));

// 共有の画面をにせものにして、渡されたファイルの中身を記録する
await page.evaluateOnNewDocument(() => {
  window.__shared = [];
  navigator.canShare = () => true;
  navigator.share = async ({ files }) => {
    // text() は BOM を取り除くので、先頭の3バイトを別に見る
    const bytes = new Uint8Array(await files[0].arrayBuffer());
    const bom = bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
    window.__shared.push({ name: files[0].name, text: await files[0].text(), bom });
  };
});

const bodyText = () => page.evaluate(() => document.body.innerText);
async function go(p) {
  await page.goto(BASE + p, { waitUntil: "networkidle0" });
}
// ボタンの文字を比べるとき、飾りの絵文字（🐻 など）は外す
async function clickByText(text) {
  const ok = await page.evaluate((t) => {
    const norm = (s) => s.replace(/[\p{Extended_Pictographic}\uFE0F]/gu, "").trim();
    const b = [...document.querySelectorAll("button, a")].find((x) => norm(x.innerText) === t);
    if (b) b.click();
    return Boolean(b);
  }, text);
  if (!ok) throw new Error(`「${text}」が見つかりません`);
}
// 日付（年・月・日の3つの選ぶ欄）を選ぶ
async function setDate(id, value) {
  const [y, m, d] = value.split("-").map((x) => String(Number(x)));
  await page.select(`${id}-y`, y);
  await page.select(`${id}-m`, m);
  await page.select(`${id}-d`, d);
}
async function registerChild(name, birth) {
  await go("/children");
  await page.waitForSelector("#child-name");
  await page.type("#child-name", name);
  await clickByText("男の子");
  await setDate("#child-birth", birth);
  await clickByText("登録する");
  await page.waitForSelector("[data-testid=latest]");
}
async function openRecord(childName) {
  await go("/record");
  await page.waitForSelector("#record-date-y");
  await clickByText(childName);
}
async function fillRecord(date, height, weight) {
  await setDate("#record-date", date);
  if (height) await page.type("#record-height", height);
  if (weight) await page.type("#record-weight", weight);
}
async function saveRecord(childName, date, height, weight) {
  await openRecord(childName);
  await fillRecord(date, height, weight);
  await clickByText("保存する");
  const confirm = await page.waitForSelector("[data-testid=latest], [role=alert]");
  if ((await confirm.evaluate((e) => e.getAttribute("role"))) === "alert") await clickByText("このまま保存");
  await page.waitForSelector("[data-testid=latest]");
  await sleep(200);
}
const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem("kids-growth-log:v1") ?? "null"));
const latest = () => page.$eval("[data-testid=latest]", (e) => ({ text: e.innerText, band: e.dataset.band }));

try {
  await startServer();

  // T1 初めて開くと、子どもの登録の画面に案内される
  await go("/");
  await page.waitForSelector("#child-name", { timeout: 5000 });
  check("T1", "初めて開くと登録の画面へ", page.url().endsWith("/children"), page.url());

  // T2 2人登録してタブで切り替える
  await registerChild("テスト太郎", "2024-04-01");
  await registerChild("テスト次郎", "2025-02-01");
  const tabs = await page.$$eval("[role=tablist][aria-label=子ども] [role=tab]", (bs) =>
    bs.map((b) => b.innerText.replace(/[\p{Extended_Pictographic}\uFE0F]/gu, "").trim()),
  );
  check("T2a", "2人のタブが並ぶ", JSON.stringify(tabs) === JSON.stringify(["テスト太郎", "テスト次郎"]), tabs.join("・"));

  // 色：2人目は1人目と違う色で登録され、登録の画面で色を変えるとすぐ保存され、ホームのタブの色も変わる
  const firstColors = (await stored()).children.map((c) => c.color);
  await go("/children");
  await page.waitForSelector("[data-testid=child-item]");
  const items = await page.$$("[data-testid=child-item]");
  await (await items[1].$("button[aria-expanded]")).click();
  await page.waitForSelector("#edit-name");
  await (await items[1].$('button[data-color="fuji"]')).click();
  await (await items[1].$('button[data-face-key="babySoft"]')).click();
  await clickByText("直した内容を保存する");
  await sleep(300);
  const afterColor = (await stored()).children.map((c) => c.color);
  await go(`/?child=${(await stored()).children[1].id}`);
  await page.waitForSelector("[data-testid=latest]");
  const tabBorder = await page.$eval("[role=tablist][aria-label=子ども] [role=tab][aria-selected=true]", (b) => getComputedStyle(b).borderColor);
  check(
    "色",
    "2人の色が違い、色を変えると保存されてタブの色も変わる",
    firstColors[0] !== firstColors[1] && afterColor[1] === "fuji" && afterColor[0] === firstColors[0] && tabBorder === "rgb(160, 140, 200)",
    `${firstColors.join("・")} → ${afterColor.join("・")}・${tabBorder}`,
  );

  const tabFace = await page.$eval("[role=tablist][aria-label=子ども] [role=tab][aria-selected=true] svg", (s) => s.dataset.face);
  check("T19", "顔を選ぶと保存され、ホームのタブの顔も変わる", (await stored()).children[1].face === "babySoft" && tabFace === "babySoft", tabFace);

  // 「おまかせ」に戻すと、選んだ顔が消えて年齢に合わせた顔になる
  await go("/children");
  await page.waitForSelector("[data-testid=child-item]");
  await (await (await page.$$("[data-testid=child-item]"))[1].$("button[aria-expanded]")).click();
  await page.waitForSelector("#edit-name");
  await clickByText("おまかせ（年齢に合わせて変わる）");
  await clickByText("直した内容を保存する");
  await sleep(300);
  check("T19b", "顔を「おまかせ」に戻せる", (await stored()).children[1].face === undefined);

  // T17 入れている途中の Enter では登録されない・途中の日付では登録を押せない・その月に無い日は選び直し
  await go("/children");
  await page.waitForSelector("#child-name");
  await page.type("#child-name", "テスト三郎");
  await clickByText("男の子");
  const submitDisabled = () => page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.innerText.trim() === "登録する").disabled);
  await page.select("#child-birth-y", "2024");
  await page.select("#child-birth-m", "1");
  const partial = await submitDisabled();
  const partialText = await bodyText();
  await page.select("#child-birth-d", "31");
  const full = await submitDisabled();
  await page.focus("#child-birth-d");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await page.focus("#child-name");
  await page.keyboard.press("Enter");
  await sleep(300);
  const afterEnter = (await stored()).children.length;
  await page.select("#child-birth-m", "2");
  const feb = await page.$eval("#child-birth-d", (e) => ({ value: e.value, last: e.options[e.options.length - 1].value }));
  check(
    "T17",
    "Enter では登録されず、途中の日付では押せない。2月に変えると31日は選び直し（うるう年は29日まで）",
    partial && partialText.includes("日も選んでください") && !full && afterEnter === 2 && feb.value === "" && feb.last === "29" && (await submitDisabled()),
    `Enter のあと${afterEnter}人・2月の最後は${feb.last}日`,
  );

  // T3 記録すると、ホームに戻って新しい点が出る。月齢が正しい
  await openRecord("テスト太郎");
  await setDate("#record-date", "2024-04-01");
  const ageText = await bodyText();
  await page.type("#record-height", "49.5");
  await page.type("#record-weight", "3.1");
  await clickByText("保存する");
  await page.waitForSelector("[data-testid=latest]");
  await sleep(300);
  const savedId = new URL(page.url()).searchParams.get("saved");
  const dot = await page.$eval(`circle[data-record="${savedId}"]`, (c) => c.getAttribute("r")).catch(() => null);
  const l1 = await latest();
  check("T3a", "保存後ホームに戻り、新しい点が大きく出る", page.url().includes("saved=") && dot === "7", `r=${dot}`);
  check("T3b", "月齢が正しい（生まれた日は0歳0か月）", ageText.includes("テスト太郎 は 0歳0か月") && l1.text.includes("0歳0か月"));
  check("T3c", "保存したことと「取り消す」が出る", (await bodyText()).includes("の記録を保存しました") && (await bodyText()).includes("取り消す"));

  // T2b 切り替えると、それぞれの記録になる
  await clickByText("テスト次郎");
  await sleep(300);
  const jiro = await latest();
  await clickByText("テスト太郎");
  await sleep(300);
  const taro = await latest();
  check("T2b", "タブで記録が切り替わる", jiro.text.includes("まだ身長の記録がありません") && taro.text.includes("49.5"));

  // T4 帯の中・外（調査の数値から手で計算した境目と比べる）
  // 2024-07-01（3か月）：3パーセンタイル ≒ 56.47cm → 52.0 は帯より下
  await saveRecord("テスト太郎", "2024-07-01", "52.0", "");
  const below = await latest();
  // 2025-04-01（12か月）：3〜97パーセンタイル ≒ 68.85〜77.93cm → 76.0 は帯の中
  await saveRecord("テスト太郎", "2025-04-01", "76.0", "9.6");
  const inside = await latest();
  // 2025-05-01（13か月）：97パーセンタイル ≒ 78.99cm → 85.0 は帯より上
  await saveRecord("テスト太郎", "2025-05-01", "85.0", "");
  const above = await latest();
  check("T4", "帯より下・中・上が正しい", below.band === "below" && inside.band === "inside" && above.band === "above", `${below.band}・${inside.band}・${above.band}`);

  // T5 前回からの伸び
  const diff = await page.$eval("[data-testid=diff]", (e) => e.innerText);
  check("T5", "前回からの伸びが正しい", diff === "前回から +9.0cm（1か月で）", diff);

  // T6 ありえない値・生まれる前の日付で一言聞かれる
  await openRecord("テスト太郎");
  await fillRecord("2025-06-01", "850", "");
  await clickByText("保存する");
  await page.waitForSelector("[role=alert]");
  const w1 = await bodyText();
  await clickByText("直す");
  await page.$eval("#record-height", (el) => el.select());
  await page.keyboard.press("Backspace");
  await page.type("#record-height", "50.0");
  await setDate("#record-date", "2024-03-01");
  await clickByText("保存する");
  await page.waitForSelector("[role=alert]");
  const w2 = await bodyText();
  check("T6", "「85.0cm ではありませんか？」「生まれる前」と聞かれ、このまま保存も選べる", w1.includes("85.0cm ではありませんか？") && w1.includes("このまま保存") && w2.includes("生まれる前の日付です"));

  // T7 何も入れずに保存しようとすると、押せない
  await openRecord("テスト太郎");
  const disabled = await page.$eval("[data-testid=save]", (b) => b.disabled);
  check("T7", "何も入れないと保存ボタンを押せない", disabled === true);

  // T8 書き出す
  const before = await stored();
  await go("/backup");
  await page.waitForSelector("[data-testid=last-export]");
  await clickByText("書き出す");
  await sleep(500);
  const shared = await page.evaluate(() => window.__shared);
  const csv = shared[0]?.text ?? "";
  const lines = csv.replace(/^\uFEFF/, "").trim().split("\r\n");
  const lastExport = await page.$eval("[data-testid=last-export]", (e) => e.innerText);
  check(
    "T8",
    "BOM 付きの CSV に全員分が並び、最後に書き出した日が今日になる",
    shared[0]?.bom === true &&
      csv.startsWith("呼び名,性別,生年月日,測った日") && lines.length === 1 + 4 + 1 && lines.includes("テスト次郎,男,2025-02-01,,,,,,") && lastExport.includes("今日"),
    `${shared[0]?.name}・${lines.length - 1}行・${lastExport}`,
  );
  const csvPath = path.join(tmp, shared[0]?.name ?? "export.csv");
  fs.writeFileSync(csvPath, csv);

  // T9 全部消してから読み込むと元どおり。2回読み込んでも重ならない
  await page.evaluate(() => localStorage.clear());
  await go("/backup");
  await page.waitForSelector("[data-testid=import-input]");
  const input = await page.$("[data-testid=import-input]");
  await input.uploadFile(csvPath);
  await page.waitForSelector("[role=status]");
  const afterImport = await stored();
  const same =
    afterImport.children.map((c) => c.name).join() === before.children.map((c) => c.name).join() &&
    afterImport.records.length === before.records.length;
  await (await page.$("[data-testid=import-input]")).uploadFile(csvPath);
  await sleep(500);
  const msg2 = await page.$eval("[role=status]", (e) => e.innerText);
  const afterTwice = await stored();
  check("T9", "読み込むと元どおり・2回目は置き換えだけ", same && afterTwice.records.length === before.records.length && msg2.includes("新しい記録 0件"), msg2);

  // T18 子どもの情報を直す・削除する・元に戻す（記録も一緒に戻る）
  await go("/children");
  await page.waitForSelector("[data-testid=child-item]");
  const openFirst = async () => {
    await page.click("[data-testid=child-item] button[aria-expanded]");
    await page.waitForSelector("#edit-name");
  };
  await openFirst();
  await setDate("#edit-birth", "2024-03-31");
  await clickByText("直した内容を保存する");
  await sleep(300);
  const edited = await stored();
  const editNotice = await bodyText();
  // 記録より後の生年月日にすると一言聞かれ、まだ保存されない
  await openFirst();
  await setDate("#edit-birth", "2025-04-02");
  await clickByText("直した内容を保存する");
  await page.waitForSelector("[role=alert]");
  const birthAsk = await page.$eval("[role=alert]", (e) => e.innerText);
  const notSaved = (await stored()).children[0].birth === "2024-03-31";
  await page.click("[data-testid=child-item] button[aria-expanded]"); // やめる
  await openFirst();
  await setDate("#edit-birth", "2024-04-01");
  await clickByText("直した内容を保存する");
  await sleep(300);
  await openFirst();
  await clickByText("この子を削除する…");
  await page.waitForSelector("[role=alert]");
  const ask = await page.$eval("[role=alert]", (e) => e.innerText);
  const beforeDelete = await stored();
  await clickByText("削除する");
  await sleep(300);
  const deleted = await stored();
  // 削除の知らせは画面の中に見え、残った子の「直す」を開け閉めしても「元に戻す」が消えない
  const visible = await page.$eval("[data-testid=removed]", (e) => {
    const r = e.getBoundingClientRect();
    return r.top >= 0 && r.bottom <= window.innerHeight;
  });
  await page.type("#child-name", "入れかけ");
  await openFirst();
  await page.click("[data-testid=child-item] button[aria-expanded]");
  const draft = await page.$eval("#child-name", (e) => e.value);
  // 一番下まで動かすと、登録のボタンが知らせに隠れない
  const covered = await page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    const b = [...document.querySelectorAll("button")].find((x) => x.innerText.trim() === "登録する").getBoundingClientRect();
    return b.bottom > document.querySelector("[data-testid=removed]").getBoundingClientRect().top;
  });
  check("T18c", "「直す」を開け閉めしても入れかけの登録が残り、知らせが登録ボタンに重ならない", draft === "入れかけ" && !covered);
  check("T18b", "記録より後の生年月日は一言聞く・CSV の注意が出る・「元に戻す」が画面の中に見える", birthAsk.includes("前の記録が 3件") && notSaved && editNotice.includes("書き出し直してください") && visible, birthAsk.split("\n")[0]);
  await clickByText("元に戻す");
  await sleep(300);
  const restored = await stored();
  check(
    "T18",
    "生年月日を直せる。削除は確かめてから行い、記録ごと元に戻せる",
    edited.children[0].birth === "2024-03-31" &&
      edited.records.length === before.records.length &&
      ask.includes("テスト太郎") &&
      ask.includes("記録 4件") &&
      beforeDelete.children.length === 2 &&
      deleted.children.length === 1 &&
      deleted.records.length === 0 &&
      JSON.stringify(restored.children) === JSON.stringify(beforeDelete.children) &&
      restored.records.length === beforeDelete.records.length,
    ask.split("\n")[0],
  );
  await go("/backup");
  await page.waitForSelector("[data-testid=import-input]");

  // T20 画面の中のリンクで移ると、前の入力が残らない（読み込み直さずに移る）
  const menu = async (href, wait) => {
    await page.click(`nav a[href="${href}"]`);
    await page.waitForSelector(wait, { visible: true });
    await sleep(300);
  };
  const value = (sel) => page.$eval(sel, (e) => e.value);
  await menu("/", "[data-testid=latest]");
  const selected = () => page.evaluate(() => [...document.querySelectorAll("form button[aria-pressed=true]")].find((b) => b.checkVisibility())?.innerText.trim());
  await clickByText("テスト次郎");
  await sleep(300);
  await clickByText("テスト次郎の記録をつける");
  await page.waitForSelector("#record-weight", { visible: true });
  const pick1 = await selected();
  await page.type("#record-weight", "4.2");
  await menu("/", "[data-testid=latest]");
  await clickByText("テスト太郎");
  await sleep(300);
  await clickByText("テスト太郎の記録をつける");
  await page.waitForSelector("#record-weight", { visible: true });
  await sleep(300);
  const pick2 = await selected();
  const leftover = await value("#record-weight");
  // 逆の順（1人目 → 2人目）でも、押した子が選ばれる
  await menu("/", "[data-testid=latest]");
  await clickByText("テスト次郎");
  await sleep(300);
  await clickByText("テスト次郎の記録をつける");
  await page.waitForSelector("#record-weight", { visible: true });
  await sleep(300);
  const pick3 = await selected();
  await menu("/", "[data-testid=latest]");
  await page.click('a[aria-label="子どもを登録する"]');
  await page.waitForSelector("#child-name", { visible: true });
  await page.type("#child-name", "入れかけ");
  await menu("/", "[data-testid=latest]");
  await page.click('a[aria-label="子どもを登録する"]');
  await page.waitForSelector("#child-name", { visible: true });
  await sleep(300);
  const leftName = await value("#child-name");
  check("T20", "画面を移ると入れかけが空になり、押した子の記録になる", pick1 === "テスト次郎" && pick2 === "テスト太郎" && pick3 === "テスト次郎" && leftover === "" && leftName === "", `${pick1}→${pick2}→${pick3}・残り「${leftover}${leftName}」`);
  await menu("/backup", "[data-testid=last-export]");

  // T21 頭囲だけ・胸囲と足を記録する
  const bands = () => page.$$eval("[data-testid=growth-chart] path.recharts-area-area", (e) => e.length);
  const tab = () => page.$eval("[role=tablist][aria-label=項目] [aria-selected=true]", (e) => e.innerText.trim());
  await openRecord("テスト太郎");
  await setDate("#record-date", "2025-06-01");
  await page.type("#record-head", "46.0");
  await clickByText("保存する");
  await page.waitForSelector("[data-testid=latest]");
  await sleep(400);
  const head = [await tab(), (await latest()).text.includes("46.0"), await bands()];
  await openRecord("テスト太郎");
  await setDate("#record-date", "2025-06-01");
  await page.type("#record-chest", "47.0");
  await page.type("#record-foot", "13.0");
  await clickByText("保存する");
  await page.waitForSelector("[role=alert]");
  await clickByText("このまま保存");
  await page.waitForSelector("[data-testid=latest]");
  await sleep(400);
  const chest = [await tab(), (await latest()).band, await bands(), (await bodyText()).includes("平成22年の調査")];
  await clickByText("足");
  await sleep(400);
  const foot = [await tab(), (await latest()).text.includes("13.0"), await bands()];
  const r21 = (await stored()).records.find((r) => r.date === "2025-06-01");
  check(
    "T21",
    "頭囲だけでも保存でき、入れた項目のグラフが出る。胸囲は帯つき・足は帯なし。同じ日に足しても前の値が残る",
    JSON.stringify([head, chest, foot]) === JSON.stringify([["頭囲", true, 2], ["胸囲", "inside", 2, true], ["足", true, 0]]) && r21.head === 46 && r21.chest === 47 && r21.foot === 13,
    JSON.stringify([head, chest, foot]),
  );
  // 子を切り替えても項目は変わらない。同じ日を入れ直したら、入れた項目に戻る。0 は保存できない。けた外れの値でもグラフが固まらない
  await openRecord("テスト太郎");
  await setDate("#record-date", "2025-06-01");
  await page.type("#record-foot", "0");
  const zero = await page.$eval("[data-testid=save]", (b) => b.disabled);
  await page.$eval("#record-foot", (el) => el.select());
  await page.keyboard.press("Backspace");
  const saveHead = async (v) => {
    await page.waitForSelector("#record-head", { visible: true });
    await setDate("#record-date", "2025-06-01");
    await page.type("#record-head", v);
    await clickByText("保存する");
    await page.waitForSelector("[role=alert]", { visible: true });
    await clickByText("このまま保存");
    await page.waitForSelector("[data-testid=latest]", { visible: true });
    await sleep(400);
  };
  await saveHead("46.2");
  await clickByText("テスト次郎");
  await sleep(300);
  const afterSwitch = await tab();
  await clickByText("テスト太郎");
  await sleep(300);
  await clickByText("体重");
  await clickByText("テスト太郎の記録をつける");
  await saveHead("46.3");
  const again = [await tab(), (await latest()).text.includes("46.3")];
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("kids-growth-log:v1"));
    s.records.find((r) => r.date === "2025-06-01").head = 8531250000;
    localStorage.setItem("kids-growth-log:v1", JSON.stringify(s));
  });
  await go("/");
  await clickByText("頭囲");
  await sleep(400);
  const huge = await page.$$eval("[data-testid=growth-chart] .recharts-yAxis .recharts-cartesian-axis-tick", (e) => e.length);
  check("T21b", "子を切り替えても項目はそのまま・入れ直すと入れた項目が出る・0 は保存できない・けた外れでも固まらない", zero && afterSwitch === "頭囲" && again[0] === "頭囲" && again[1] && huge >= 2 && huge <= 8, JSON.stringify([zero, afterSwitch, again, huge]));
  await page.evaluate((d) => {
    const s = JSON.parse(localStorage.getItem("kids-growth-log:v1"));
    s.records = s.records.filter((r) => r.date !== d);
    localStorage.setItem("kids-growth-log:v1", JSON.stringify(s));
  }, "2025-06-01");
  await go("/backup");
  await page.waitForSelector("[data-testid=import-input]");

  // 6歳3か月を過ぎた子の記録も、グラフの枠の中に点が出る
  const keep = await page.evaluate(() => {
    const before = localStorage.getItem("kids-growth-log:v1");
    const s = JSON.parse(before);
    s.children.push({ id: "big", name: "テスト大", sex: "male", birth: "2018-01-01" });
    s.records.push({ id: "bigfoot", childId: "big", date: "2025-09-01", foot: 19, height: 125 });
    localStorage.setItem("kids-growth-log:v1", JSON.stringify(s));
    return before;
  });
  await go("/?child=big");
  await page.waitForSelector("[data-testid=latest]");
  const inFrame = [];
  for (const t of ["足", "身長"]) {
    await clickByText(t);
    await sleep(400);
    inFrame.push(await page.evaluate(() => {
      const c = document.querySelector('circle[data-record="bigfoot"]')?.getBoundingClientRect();
      const g = document.querySelector("[data-testid=growth-chart] .recharts-cartesian-grid").getBoundingClientRect();
      return Boolean(c) && c.right <= g.right + 8 && c.left >= g.left - 8;
    }));
  }
  check("T21c", "7歳の子の記録もグラフの枠の中に出る", inFrame.every(Boolean) && (await bodyText()).includes("6歳3か月ごろまで"), JSON.stringify(inFrame));
  await page.evaluate((d) => localStorage.setItem("kids-growth-log:v1", d), keep);
  await go("/backup");
  await page.waitForSelector("[data-testid=import-input]");

  // T22 一覧から直す・消す・元に戻す。終わったら元のデータに戻す
  const keep22 = await page.evaluate(() => {
    const before = localStorage.getItem("kids-growth-log:v1");
    const s = JSON.parse(before);
    s.children = [{ id: "t22", name: "テスト三郎", sex: "male", birth: "2024-04-01" }];
    s.records = [1, 2, 3, 4, 5, 6].map((m) => ({ id: `r${m}`, childId: "t22", date: `2025-0${m}-01`, height: 70 + m, weight: 9 }));
    s.lastExportAt = null;
    localStorage.setItem("kids-growth-log:v1", JSON.stringify(s));
    return before;
  });
  const rows = () => page.$$eval("[data-testid=record-list] li", (e) => e.map((x) => x.innerText.replace(/\s+/g, " ")));
  const rec = async (id) => (await stored()).records.find((r) => r.id === id);
  const openRow = async (day) => {
    await page.evaluate((d) => [...document.querySelectorAll("[data-testid=record-list] a")].find((a) => a.innerText.includes(d)).click(), day);
    await page.waitForSelector("#edit-date-y", { visible: true });
  };
  const retype = async (id, v) => {
    await page.$eval(id, (el) => el.select());
    await page.keyboard.press("Backspace");
    if (v) await page.type(id, v);
  };
  const home = async () => {
    await page.waitForSelector("[data-testid=record-list]", { visible: true });
    await sleep(400);
  };
  await go("/");
  await home();
  const five = await rows();
  await clickByText("すべて見る（6件）");
  const six = await rows();
  check("T22a", "一覧は新しい順に5件、「すべて見る」で全部。日付と月齢が出る", five.length === 5 && six.length === 6 && five[0].includes("2025/06/01") && five[0].includes("1歳2か月") && five[0].includes("76.0"), five[0]);

  await openRow("2025/03/01");
  const untouched = await page.$eval("[data-testid=save]", (b) => b.disabled);
  await page.select("#edit-date-m", "4"); // 4月1日には別の記録がある
  const clash = (await page.$eval("[data-testid=save]", (b) => b.disabled)) && (await bodyText()).includes("この日の記録がもう1件あります");
  await page.select("#edit-date-m", "3");
  await retype("#edit-height", "73.5");
  await retype("#edit-weight", "");
  await clickByText("直した内容を保存する");
  await home();
  const e1 = await rec("r3");
  const editedNote = (await bodyText()).includes("2025-03-01 の記録を直しました");
  await clickByText("元に戻す");
  await sleep(300);
  const e2 = await rec("r3");
  await openRow("2025/03/01"); // 元に戻したあとに開くと、元の値が出る
  const reopened = await page.$eval("#edit-height", (e) => e.value);
  await clickByText("直さずに戻る");
  await home();
  check("T22b", "直せる・空にした項目は消える・別の記録がある日には変えられない・元に戻せる（開き直すと元の値）", reopened === "73" && untouched && clash && editedNote && e1.height === 73.5 && e1.weight === undefined && e2.height === 73 && e2.weight === 9, JSON.stringify([untouched, clash, editedNote, e1, e2, reopened]));

  await openRow("2025/06/01");
  const leftOver = await page.$eval("#edit-height", (e) => e.value); // 前に直した記録の値が残っていないか
  await clickByText("この記録を削除する…");
  const stillThere = Boolean(await rec("r6"));
  await clickByText("削除する");
  await home();
  const gone = (await rec("r6")) === undefined && (await bodyText()).includes("2025-06-01 の記録を削除しました");
  await clickByText("元に戻す");
  await sleep(300);
  const back = await rec("r6");
  check("T22c", "削除は確かめてから行い、元に戻せる", leftOver === "76" && stillThere && gone && back?.height === 76, JSON.stringify([leftOver, stillThere, gone, back]));

  await clickByText("テスト三郎の記録をつける");
  await page.waitForSelector("#record-height", { visible: true });
  await setDate("#record-date", "2025-05-01");
  await page.type("#record-height", "75.5");
  await clickByText("保存する");
  await clickByText("このまま保存");
  await home();
  const replaced = (await rec("r5")).height;
  await clickByText("元に戻す");
  await sleep(300);
  await openRow("2025/05/01");
  await page.click('nav a[href="/record"]'); // 直す画面から、下のメニューで新しく入れる画面へ
  await page.waitForSelector("#record-height", { visible: true });
  const fresh = await page.$eval("#record-height", (e) => e.value);
  check("T22d", "同じ日の置き換えも元に戻せる・直す画面からメニューで新しい入力に移れる", replaced === 75.5 && (await rec("r5")).height === 75 && fresh === "", JSON.stringify([replaced, fresh]));

  // 新しく入れる → 一覧から直す → 2回戻る：直した記録を消してしまう「取り消す」は出ない
  await page.type("#record-height", "77");
  await clickByText("保存する");
  await home();
  const canCancel = (await bodyText()).includes("取り消す");
  await page.evaluate(() => document.querySelector("[data-testid=record-list] a").click());
  await page.waitForSelector("#edit-weight", { visible: true });
  await page.type("#edit-weight", "9.8");
  await clickByText("直した内容を保存する");
  await home();
  await page.goBack();
  await sleep(400);
  await page.goBack();
  await home();
  const backUrl = new URL(page.url()).search;
  const noCancel = !(await bodyText()).includes("取り消す");
  check("T22e", "入れたあとに直した記録は、前の画面に戻っても「取り消す」で消えない", canCancel && noCancel && backUrl.includes("saved=") && !backUrl.includes("edited"), JSON.stringify([canCancel, noCancel]));

  // 頭囲だけ保存（項目のボタンは押さない）→ 日付だけ直す → 消す：ずっと頭囲のグラフのまま
  await go("/record");
  await page.waitForSelector("#record-head", { visible: true });
  await setDate("#record-date", "2025-07-01");
  await page.type("#record-head", "47");
  await clickByText("保存する");
  await home();
  const seen = [await tab()];
  await openRow("2025/07/01");
  await page.select("#edit-date-d", "2");
  await clickByText("直した内容を保存する");
  await home();
  seen.push(await tab());
  await openRow("2025/07/02");
  await clickByText("この記録を削除する…");
  await clickByText("削除する");
  await home();
  seen.push(await tab());
  check("T22f", "日付だけ直しても・消しても、見ていた項目のまま", seen.join() === "頭囲,頭囲,頭囲", seen.join());

  // T23 保存した直後にホームから書き出す。共有の画面を閉じただけなら、書き出したことにしない
  const saveHeight = async (day, v) => {
    await page.waitForSelector("#record-height", { visible: true });
    await setDate("#record-date", day);
    await page.type("#record-height", v);
    await clickByText("保存する");
    await home();
  };
  const prompt = () => page.$eval("[data-testid=export-prompt]", (e) => e.innerText.replace(/\s+/g, " "));
  await go("/record");
  await saveHeight("2025-08-01", "78");
  await page.evaluate(() => {
    window.__realShare = navigator.share;
    navigator.share = async () => {
      throw new DOMException("closed", "AbortError");
    };
  });
  await clickByText("書き出す");
  await sleep(300);
  const closed = [await prompt(), (await stored()).lastExportAt];
  await page.evaluate(() => (navigator.share = window.__realShare));
  await clickByText("書き出す");
  await sleep(500);
  const exportedNow = [await prompt(), (await stored()).lastExportAt, await page.evaluate(() => window.__shared.at(-1)?.text ?? "")];
  // 書き出したあとに子どもの情報が変わったら、戻ったときにまた勧める
  await page.click('a[href="/children"]');
  await page.waitForSelector("[data-testid=child-item]", { visible: true });
  await clickByText("直す");
  await page.waitForSelector("#edit-name", { visible: true });
  await page.type("#edit-name", "2");
  await clickByText("直した内容を保存する");
  await sleep(300);
  await page.goBack();
  await home();
  const changed23 = await prompt();
  // バックアップの画面で書き出してから戻ったら、もう勧めない
  await page.click('nav a[href="/backup"]');
  await page.waitForSelector("[data-testid=last-export]", { visible: true });
  await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.offsetParent && b.innerText.trim() === "書き出す").click());
  await sleep(500);
  await page.goBack();
  await home();
  const fromBackup = await prompt();
  check("T23b", "書き出したあとに中身が変わればまた勧め、バックアップの画面で書き出せば勧めない", changed23.includes("書き出しておきますか？") && fromBackup.includes("書き出しました"), JSON.stringify([changed23, fromBackup]));
  await page.evaluate(() => [...document.querySelectorAll('a[href^="/record?child="]')].find((a) => a.offsetParent).click());
  await saveHeight("2025-09-01", "79");
  const again23 = await prompt();
  check(
    "T23",
    "保存した直後にホームから書き出せる・閉じただけなら変わらない・次の保存でまた勧める",
    closed[0].includes("書き出しておきますか？") && closed[1] === null && exportedNow[0].includes("書き出しました") && exportedNow[1] !== null && exportedNow[2].includes("2025-08-01,78") && again23.includes("書き出しておきますか？"),
    JSON.stringify([closed, exportedNow.slice(0, 2), again23]),
  );

  // T25 きょうだいを重ねる（2人とも生後6か月に記録。横の位置がそろうか）
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("kids-growth-log:v1"));
    s.children = [
      { id: "ani", name: "テスト兄", sex: "male", birth: "2020-01-01" },
      { id: "oto", name: "テスト弟", sex: "male", birth: "2024-01-01" },
    ];
    s.records = [["ani", "2020-07-01", { height: 66, weight: 7 }], ["ani", "2020-12-01", { height: 72 }], ["ani", "2023-01-01", { height: 95 }], ["oto", "2024-07-01", { height: 68, head: 43 }]].map(([childId, date, v], i) => ({ id: `o${i}`, childId, date, ...v }));
    localStorage.setItem("kids-growth-log:v1", JSON.stringify(s));
  });
  await go("/?child=oto");
  await home();
  await clickByText("0〜1歳");
  await sleep(300);
  const over = () =>
    page.evaluate(() => {
      const c = [...document.querySelectorAll("[data-testid=growth-chart] circle[data-overlay]")].map((e) => Math.round(Number(e.getAttribute("cx"))));
      const own = Math.round(Number(document.querySelector('circle[data-record="o3"]')?.getAttribute("cx")));
      return { n: c.length, aligned: c[0] === own };
    });
  const off = await over();
  const label = await page.$eval("[data-testid=overlay]", (e) => e.innerText.replace(/\s+/g, ""));
  await page.click("[data-testid=overlay]");
  await sleep(400);
  const on = await over();
  const note = (await bodyText()).includes("テスト兄の同じ月齢のころの記録");
  await clickByText("頭囲"); // 兄に頭囲の記録は無い
  await sleep(300);
  const noButton = (await page.$("[data-testid=overlay]")) === null;
  await clickByText("身長");
  await sleep(300);
  await page.click("[data-testid=overlay]");
  await sleep(300);
  const offAgain = await over();
  check("T25", "きょうだいの線が同じ月齢の位置に重なり、もう一度押すと消える。記録が無い項目ではボタンが出ない", off.n === 0 && label === "テスト兄を重ねる" && on.n === 2 && on.aligned && note && noButton && offAgain.n === 0, JSON.stringify([off, label, on, note, noButton, offAgain]));

  // 性別が違えば「帯と比べられない」と出る。いまの期間に記録が無いきょうだいではボタンが出ない
  const setAni = async (sex, date) => {
    await page.evaluate(([sex, date]) => {
      const s = JSON.parse(localStorage.getItem("kids-growth-log:v1"));
      s.children[0].sex = sex;
      s.records = [...s.records.filter((r) => r.childId === "oto"), { id: "x", childId: "ani", date, height: 66 }];
      localStorage.setItem("kids-growth-log:v1", JSON.stringify(s));
    }, [sex, date]);
    await go("/?child=oto");
    await home();
    await clickByText("0〜1歳");
    await sleep(300);
  };
  await setAni("female", "2020-07-01");
  await page.click("[data-testid=overlay]");
  await sleep(300);
  const sexNote = (await bodyText()).includes("テスト兄の線は帯と比べられません");
  await setAni("male", "2022-06-01"); // 2歳5か月
  const hidden = (await page.$("[data-testid=overlay]")) === null;
  await clickByText("全部");
  await sleep(300);
  const shownAll = (await page.$("[data-testid=overlay]")) !== null;
  check("T25b", "性別が違えば帯と比べられないと出る。いまの期間に記録が無いきょうだいではボタンが出ない", sexNote && hidden && shownAll, JSON.stringify([sexNote, hidden, shownAll]));

  // T24 期間の切り替えと、最後に見ていた子
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("kids-growth-log:v1"));
    s.children = [
      { id: "old", name: "テスト大", sex: "male", birth: "2022-01-01" },
      { id: "young", name: "テスト小", sex: "male", birth: new Date().toISOString().slice(0, 10) },
    ];
    s.records = [["2022-07-01", 67], ["2022-12-01", 73], ["2023-07-01", 80], ["2025-03-01", 95]].map(([date, height], i) => ({ id: `h${i}`, childId: "old", date, height }));
    localStorage.setItem("kids-growth-log:v1", JSON.stringify(s));
  });
  await go("/?child=old");
  await home();
  const dots = () => page.$$eval("[data-testid=growth-chart] circle[data-record]", (e) => e.length);
  const pressed = () => page.$eval('[aria-label="グラフの期間"] [aria-pressed=true]', (e) => e.innerText.trim());
  const span = [[await pressed(), await dots()]];
  for (const t of ["0〜1歳", "0〜3歳"]) {
    await clickByText(t);
    await sleep(400);
    span.push([await pressed(), await dots()]);
  }
  await clickByText("テスト大の記録をつける");
  await saveHeight("2025-06-01", "98");
  span.push([await pressed(), await dots(), await page.$$eval('circle[data-record][r="7"]', (e) => e.length)]);
  check("T24a", "期間を切り替えると、その期間の点だけになる。期間の外の記録を保存した直後は全部に戻って点が見える", JSON.stringify(span) === JSON.stringify([["全部", 4], ["0〜1歳", 2], ["0〜3歳", 3], ["全部", 5, 1]]), JSON.stringify(span));

  await clickByText("テスト小");
  await sleep(300);
  const noRange = (await page.$('[aria-label="グラフの期間"]')) === null;
  await go("/"); // 開き直す
  await page.waitForSelector("[data-testid=latest]", { visible: true });
  const chosen = await page.$eval("[role=tablist][aria-label=子ども] [aria-selected=true]", (e) => e.innerText.trim());
  await page.click('nav a[href="/record"]');
  await page.waitForSelector("#record-height", { visible: true });
  const chosenRecord = await page.$eval("form [aria-pressed=true]", (e) => e.innerText.trim());
  // 入れている途中で「最後に見ていた子」が変わっても（別のタブなど）、選んだ子は入れ替わらない
  await page.type("#record-height", "5");
  await page.evaluate(() => localStorage.setItem("kids-growth-log:last-child", "old"));
  await page.type("#record-height", "0");
  const midway = await page.$eval("form [aria-pressed=true]", (e) => e.innerText.trim());
  // ホームで別の子に切り替えてから記録の画面に戻ると、切り替えた子になる
  await page.click('nav a[href="/"]');
  await page.waitForSelector("[data-testid=latest]", { visible: true });
  await clickByText("テスト大");
  await sleep(300);
  await page.click('nav a[href="/record"]');
  await page.waitForSelector("#record-height", { visible: true });
  await sleep(200);
  const switched = await page.$eval("form [aria-pressed=true]", (e) => e.innerText.trim());
  check("T24c", "入力の途中で子が入れ替わらない。ホームで切り替えたら、記録の画面も切り替わる", midway === "テスト小" && switched === "テスト大", JSON.stringify([midway, switched]));
  check("T24b", "開き直しても最後に見ていた子が出て、記録の画面も同じ子。1歳までの子に期間のボタンは出ない", noRange && chosen === "テスト小" && chosenRecord === "テスト小", JSON.stringify([noRange, chosen, chosenRecord]));
  await page.evaluate((d) => localStorage.setItem("kids-growth-log:v1", d), keep22);
  await go("/backup");
  await page.waitForSelector("[data-testid=import-input]");

  // T10 形の違うファイルは読み込まず、今の記録は変わらない
  const memo = path.join(tmp, "memo.csv");
  fs.writeFileSync(memo, "これはただのメモです\n買い物：牛乳\n");
  await (await page.$("[data-testid=import-input]")).uploadFile(memo);
  await page.waitForSelector("[role=alert]");
  const err = await page.$eval("[role=alert]", (e) => e.innerText);
  const afterMemo = await stored();
  check("T10", "読めないファイルは知らせて、記録は変えない", err.includes("このアプリで書き出した CSV を選んでください") && afterMemo.records.length === before.records.length, err.split("\n")[0]);

  // 横にはみ出さない（iPhone の幅 390px）
  const overflow = [];
  for (const p of ["/", "/record", "/children", "/backup"]) {
    await go(p);
    await sleep(200);
    if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)) overflow.push(p);
  }
  check("見た目", "4つの画面が横にはみ出さない", overflow.length === 0, overflow.join(" "));

  // T11 圏外：一度開いたあと、サーバーを止めても開けて記録できる（手元だけ）
  if (REMOTE) throw new Error("SKIP_T11");
  await go("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await sleep(3000); // Service Worker が4つのページを保存し終わるのを待つ
  stopServer();
  await sleep(500);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector("[data-testid=latest]", { timeout: 15000 });
  await page.click('nav a[href="/record"]');
  await page.waitForSelector("#record-date-y", { timeout: 15000 });
  await clickByText("テスト次郎");
  await fillRecord("2025-03-01", "", "4.2");
  await clickByText("保存する");
  await page.waitForSelector("[data-testid=latest]", { timeout: 15000 });
  await sleep(300);
  const offline = await latest();
  check("T11", "圏外でも開いて記録できる", offline.text.includes("4.2") || (await stored()).records.some((r) => r.weight === 4.2), offline.text.split("\n")[0]);

  check("エラー", "画面でエラーが出ていない", pageErrors.length === 0, pageErrors.join(" / "));
} catch (e) {
  if (e?.message === "SKIP_T11") {
    console.log("（T11 圏外は公開 URL では試さない）");
    check("エラー", "画面でエラーが出ていない", pageErrors.length === 0, pageErrors.join(" / "));
  } else {
  console.error("テストが途中で止まりました：", e);
  check("途中", "最後まで流れた", false, String(e?.message ?? e));
  }
} finally {
  await browser.close();
  stopServer();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length}件中 ${results.length - failed.length}件 成功`);
process.exit(failed.length === 0 ? 0 : 1);
