import { Suspense } from "react";
import { PageTitle } from "@/components/page-title";
import { HomeView } from "./home-view";

export default function Home() {
  return (
    <main>
      <PageTitle text="成長きろく" icon="🌱" />
      <Suspense fallback={<p className="text-amber-800">読み込み中…</p>}>
        <HomeView />
      </Suspense>
    </main>
  );
}
