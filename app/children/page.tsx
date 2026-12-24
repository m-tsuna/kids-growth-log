import { Suspense } from "react";
import { ChildrenForm } from "./children-form";

export default function ChildrenPage() {
  return (
    <main>
      <h1 className="mb-4 text-xl font-bold">子どもの登録</h1>
      <Suspense fallback={<p className="text-slate-500">読み込み中…</p>}>
        <ChildrenForm />
      </Suspense>
    </main>
  );
}
