"use client";

// バックアップ（F-07・F-08・F-09）
// 書き出す：押したその場で CSV を作り、スマホは共有の画面（「"ファイル"に保存」）、パソコンはダウンロード
// 読み込む：このアプリで書き出した CSV を選ぶ。1行でもおかしければ何も変えない

import { useRef, useState } from "react";
import { useAppData } from "@/components/use-app-data";
import { BTN_PRIMARY, CARD } from "@/components/ui";
import { daysBetween, todayYmd } from "@/lib/age";
import { mergeRows, parseCsv, toCsv } from "@/lib/csv";
import { getData, newId, setData } from "@/lib/storage";

type Message = { kind: "ok" | "error"; lines: string[] } | null;

/** スマホ・タブレットか（指で触れる部分がある端末だけ共有の画面を使う） */
function isTouchDevice(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(any-pointer: coarse)").matches;
}

export function BackupView() {
  const { data, saveError } = useAppData();
  const [today] = useState(() => todayYmd());
  const [message, setMessage] = useState<Message>(null);
  const [shareFailed, setShareFailed] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const recordCount = data.records.length;
  const days = data.lastExportAt ? daysBetween(data.lastExportAt, today) : null;

  function makeFile(): File {
    const name = `成長記録_${todayYmd()}.csv`;
    return new File([toCsv(getData())], name, { type: "text/csv" });
  }

  function markExported() {
    const day = todayYmd();
    setData({ ...getData(), lastExportAt: day });
    setMessage({ kind: "ok", lines: ["書き出しました。「ファイル」アプリ（iCloud Drive）などに保存したか確かめてください"] });
  }

  function download(file: File) {
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setShareFailed(false);
    markExported();
  }

  // 共有の画面は「押したその場」でしか開けないので、await より前に呼ぶ
  function exportCsv() {
    setMessage(null);
    const file = makeFile();
    if (isTouchDevice() && navigator.canShare?.({ files: [file] })) {
      navigator
        .share({ files: [file], title: file.name })
        .then(() => {
          setShareFailed(false);
          markExported();
        })
        .catch((e: unknown) => {
          if (e instanceof DOMException && e.name === "AbortError") return; // 自分で閉じた
          setShareFailed(true);
        });
      return;
    }
    download(file);
  }

  async function importCsv(file: File) {
    setMessage(null);
    let text: string;
    try {
      text = await file.text();
    } catch {
      setMessage({ kind: "error", lines: ["ファイルを開けませんでした → もう一度選んでください"] });
      return;
    }
    const parsed = parseCsv(text);
    if (!parsed.ok) {
      setMessage({ kind: "error", lines: [...parsed.errors.slice(0, 5), ...(parsed.errors.length > 5 ? [`ほか ${parsed.errors.length - 5} か所`] : []), "今の記録は変えていません"] });
      return;
    }
    const before = getData();
    const { data: next, added, replaced } = mergeRows(before, parsed.rows, newId);
    const newChildren = next.children.length - before.children.length;
    if (!setData(next)) return;
    setMessage({
      kind: "ok",
      lines: [
        `読み込みました：新しい記録 ${added}件・置き換え ${replaced}件${newChildren > 0 ? `・新しく登録した子ども ${newChildren}人` : ""}`,
      ],
    });
  }

  return (
    <div className="space-y-4">
      <section className={`space-y-3 ${CARD}`}>
        <h2 className="text-base font-bold text-amber-900">📤 書き出す</h2>
        <p className="text-sm text-slate-600">
          全員分の記録（{data.children.length}人・{recordCount}件）を1つの CSV ファイルにします。Numbers や Excel でも開けます。
        </p>
        <p data-testid="last-export" className={`text-sm ${days === null || days > 30 ? "font-bold text-amber-800" : "text-slate-600"}`}>
          最後に書き出した日：{days === null ? "まだありません" : days === 0 ? "今日" : `${data.lastExportAt}（${days}日前）`}
        </p>
        <button onClick={exportCsv} disabled={data.children.length === 0} className={BTN_PRIMARY}>
          書き出す
        </button>
        {shareFailed && (
          <div className="space-y-2 rounded-2xl border-2 border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            <p>共有の画面を開けませんでした → 下のボタンでダウンロードしてください</p>
            <button onClick={() => download(makeFile())} className="h-11 w-full rounded-xl border-2 border-amber-400 bg-white font-bold">
              ダウンロードする
            </button>
          </div>
        )}
      </section>

      <section className={`space-y-3 ${CARD}`}>
        <h2 className="text-base font-bold text-amber-900">📥 読み込む</h2>
        <p className="text-sm text-slate-600">
          このアプリで書き出した CSV を選びます。今の記録は消えません。同じ子・同じ日の記録は、ファイルの値で置き換えます。
        </p>
        <input
          ref={fileInput}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          data-testid="import-input"
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            e.currentTarget.value = ""; // 同じファイルをもう一度選べるように
            if (file) void importCsv(file);
          }}
        />
        <button onClick={() => fileInput.current?.click()} className="h-12 w-full rounded-2xl border-2 border-b-4 border-pink-400 bg-white text-base font-bold text-pink-600 transition active:translate-y-0.5 active:border-b-2">
          ファイルを選んで読み込む
        </button>
      </section>

      {message && (
        <div role={message.kind === "error" ? "alert" : "status"} className={`rounded-2xl border-2 p-4 text-sm ${message.kind === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-900"}`}>
          {message.lines.map((l) => (
            <p key={l}>{l}</p>
          ))}
        </div>
      )}
      {saveError && <p className="text-sm text-red-600">{saveError}</p>}
    </div>
  );
}
