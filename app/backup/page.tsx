import { Suspense } from "react";
import { BackupView } from "./backup-view";

export default function BackupPage() {
  return (
    <main>
      <h1 className="mb-4 text-xl font-bold">バックアップ</h1>
      <Suspense fallback={<p className="text-slate-500">読み込み中…</p>}>
        <BackupView />
      </Suspense>
      <section className="mt-6 space-y-3 rounded-xl border border-slate-200 bg-white p-4 text-sm leading-relaxed shadow-sm">
        <h2 className="text-base font-bold">ホーム画面に追加して使う（iPhone）</h2>
        <ol className="list-decimal space-y-1 pl-5">
          <li>Safari でこのページを開く</li>
          <li>画面の下の共有ボタン（四角から上向きの矢印）を押す</li>
          <li>「ホーム画面に追加」を選ぶ</li>
        </ol>
        <p className="text-slate-600">
          記録はこの端末の中にだけ保存され、インターネットには送られません。Safari のまま使うと、しばらく開かないうちに記録が消えることがあります。ホーム画面に追加したアイコンから開いてください。
        </p>
        <p className="text-slate-600">それでも機種変更などで消えることがあるので、ときどき「書き出す」でファイルに残してください。</p>
      </section>
      <p className="mt-6 text-xs leading-relaxed text-slate-500">
        成長曲線は目安であり、診断ではありません。気になるときは健診や小児科で相談してください。
        <br />
        成長曲線の数値：こども家庭庁「令和5年乳幼児身体発育調査」
      </p>
    </main>
  );
}
