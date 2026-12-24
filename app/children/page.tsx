import { Suspense } from "react";
import { PageTitle } from "@/components/page-title";
import { ChildrenForm } from "./children-form";

export default function ChildrenPage() {
  return (
    <main>
      <PageTitle text="子どもの登録" icon="🧸" />
      <Suspense fallback={<p className="text-amber-800">読み込み中…</p>}>
        <ChildrenForm />
      </Suspense>
    </main>
  );
}
