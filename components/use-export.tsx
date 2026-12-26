"use client";

// CSV の書き出し（F-07）。バックアップの画面と、保存した直後のホーム（F-16）の両方で使う
// 押したその場で CSV を作り、スマホは共有の画面（「"ファイル"に保存」）、パソコンはダウンロード

import { useState } from "react";
import { NOTE_WARN } from "@/components/ui";
import { todayYmd } from "@/lib/age";
import { toCsv } from "@/lib/csv";
import { getData, setData } from "@/lib/storage";

/** スマホ・タブレットか（指で触れる部分がある端末だけ共有の画面を使う） */
function isTouchDevice(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(any-pointer: coarse)").matches;
}

function makeFile(): File {
  return new File([toCsv(getData())], `成長記録_${todayYmd()}.csv`, { type: "text/csv" });
}

/** onDone は書き出せたときに呼ぶ（共有の画面を自分で閉じたときは呼ばない） */
export function useExport(onDone: () => void) {
  const [shareFailed, setShareFailed] = useState(false);

  function done() {
    setShareFailed(false);
    setData({ ...getData(), lastExportAt: todayYmd() });
    onDone();
  }

  function download() {
    const file = makeFile();
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    done();
  }

  // 共有の画面は「押したその場」でしか開けないので、await より前に呼ぶ
  function exportCsv() {
    const file = makeFile();
    if (!isTouchDevice() || !navigator.canShare?.({ files: [file] })) {
      download();
      return;
    }
    navigator
      .share({ files: [file], title: file.name })
      .then(done)
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === "AbortError") return; // 自分で閉じた
        setShareFailed(true);
      });
  }

  return { exportCsv, download, shareFailed };
}

/** 共有の画面を開けなかったときの、代わりのボタン */
export function ShareFailedNote({ onDownload }: { onDownload: () => void }) {
  return (
    <div className={`space-y-2 p-3 text-sm ${NOTE_WARN}`}>
      <p>共有の画面を開けませんでした → 下のボタンでダウンロードしてください</p>
      <button type="button" onClick={onDownload} className="h-11 w-full rounded-full border-2 border-[#e9d08c] bg-white font-bold">
        ダウンロードする
      </button>
    </div>
  );
}
