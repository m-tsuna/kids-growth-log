import type { MetadataRoute } from "next";

// ホーム画面に追加したときの名前・アイコン・開き方（F-10）
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "成長きろく",
    short_name: "成長きろく",
    description: "子どもの身長・体重を記録して、成長曲線と比べる（記録はこの端末の中だけ）",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f2e9",
    theme_color: "#f6f2e9",
    lang: "ja",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
