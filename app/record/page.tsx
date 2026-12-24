import { Suspense } from "react";
import { PageTitle } from "@/components/page-title";
import { RecordForm } from "./record-form";

export default function RecordPage() {
  return (
    <main>
      <PageTitle text="記録する" />
      <Suspense fallback={<p className="text-sub">読み込み中…</p>}>
        <RecordForm />
      </Suspense>
    </main>
  );
}
