import { Suspense } from "react";
import { HomeView } from "./home-view";

export default function Home() {
  return (
    <main>
      <h1 className="mb-3 text-xl font-bold">成長きろく</h1>
      <Suspense fallback={<p className="text-slate-500">読み込み中…</p>}>
        <HomeView />
      </Suspense>
    </main>
  );
}
