import type { Metadata, Viewport } from "next";
import { Zen_Maru_Gothic } from "next/font/google";
import "./globals.css";
import { BottomNav } from "@/components/bottom-nav";
import { RegisterSW } from "@/components/register-sw";

// 丸い字体（日本語の文字は、使う分だけ読み込まれる）
const maru = Zen_Maru_Gothic({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-maru", display: "swap" });

export const metadata: Metadata = {
  title: "成長きろく",
  description: "子どもの身長・体重を記録して、成長曲線と比べる（記録はこの端末の中だけ）",
  appleWebApp: { capable: true, title: "成長きろく", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#fff8e7",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className={`${maru.variable} h-full antialiased`}>
      <body className="min-h-full text-slate-800">
        <div className="mx-auto max-w-md px-4 pb-28 pt-4" style={{ paddingTop: "max(1rem, env(safe-area-inset-top))" }}>
          {children}
        </div>
        <BottomNav />
        <RegisterSW />
      </body>
    </html>
  );
}
