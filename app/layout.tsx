import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BottomNav } from "@/components/bottom-nav";
import { RegisterSW } from "@/components/register-sw";

export const metadata: Metadata = {
  title: "成長きろく",
  description: "子どもの身長・体重を記録して、成長曲線と比べる（記録はこの端末の中だけ）",
  appleWebApp: { capable: true, title: "成長きろく", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#0284c7",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="min-h-full bg-slate-50 text-slate-900">
        <div className="mx-auto max-w-md px-4 pb-28 pt-4" style={{ paddingTop: "max(1rem, env(safe-area-inset-top))" }}>
          {children}
        </div>
        <BottomNav />
        <RegisterSW />
      </body>
    </html>
  );
}
