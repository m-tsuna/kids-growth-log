import { Suspense } from "react";
import { RecordForm } from "./record-form";

export default function RecordPage() {
  return (
    <main>
      <h1 className="mb-4 text-xl font-bold">記録する</h1>
      <Suspense fallback={<p className="text-slate-500">読み込み中…</p>}>
        <RecordForm />
      </Suspense>
    </main>
  );
}
