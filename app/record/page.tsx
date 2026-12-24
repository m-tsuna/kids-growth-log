import { Suspense } from "react";
import { PageTitle } from "@/components/page-title";
import { RecordForm } from "./record-form";

export default function RecordPage() {
  return (
    <main>
      <PageTitle text="記録する" icon="✏️" />
      <Suspense fallback={<p className="text-amber-800">読み込み中…</p>}>
        <RecordForm />
      </Suspense>
    </main>
  );
}
