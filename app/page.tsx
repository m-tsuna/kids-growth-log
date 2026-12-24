import { Suspense } from "react";
import { PageTitle } from "@/components/page-title";
import { Scenery } from "@/components/scenery";
import { HomeView } from "./home-view";

export default function Home() {
  return (
    <main>
      <Scenery />
      <PageTitle text="成長きろく" />
      <Suspense fallback={<p className="text-sub">読み込み中…</p>}>
        <HomeView />
      </Suspense>
    </main>
  );
}
