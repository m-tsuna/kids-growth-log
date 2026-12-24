import { Suspense } from "react";
import { PageTitle } from "@/components/page-title";
import { ChildrenForm } from "./children-form";

export default function ChildrenPage() {
  return (
    <main>
      <PageTitle text="子どもの登録" />
      <Suspense fallback={<p className="text-sub">読み込み中…</p>}>
        <ChildrenForm />
      </Suspense>
    </main>
  );
}
