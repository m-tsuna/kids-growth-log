// Service Worker（ブラウザの裏で動く小さなプログラム）
// 画面の部品（4つのページの HTML・JS・CSS・アイコン）を端末に保存し、圏外でも開けるようにする。
// 記録そのものは画面の JS が localStorage に置くので、ここでは扱わない。
//
// 決まり：
// - ページは「まず通信 → 3秒つながらない・圏外なら保存したもの」。つながるときはいつも最新の画面
// - /_next/static/ の部品は名前に版の印が入っていて中身が変わらないので「保存したものを先に」
// - 仕組みを変えたら CACHE_NAME の数字を上げる（古い保存は activate で消える）
// 土台：7-3① ToDo の sw.js（最初の読み込みの部品を画面から受け取る形）

const CACHE_NAME = "growth-shell-v2";
const PAGES = ["/", "/record", "/children", "/backup"];
const NETWORK_TIMEOUT_MS = 3000;

// 新しい版が入るとき、4つのページを自分の保存場所に入れ直してから使い始める
// （古い版が保存した分は activate で消えるので、ここで入れておかないと次の圏外で開けない）
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      for (const p of PAGES) {
        try {
          await cachePage(cache, p);
        } catch {
          // 1つ失敗しても続ける（画面から部品の一覧が届いたときにも保存する）
        }
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n)));
      await self.clients.claim();
    })(),
  );
});

// 保存してよい返事か（自分のサイト・成功・転送されていない）
function cacheable(res) {
  return res && res.ok && !res.redirected && res.type === "basic";
}

// 1つのページの HTML と、その中の /_next/static/ の部品を保存する
async function cachePage(cache, path) {
  const res = await fetch(path, { credentials: "same-origin" });
  if (!cacheable(res)) return;
  const html = await res.clone().text();
  await cache.put(path, res);
  const assets = new Set(html.match(/\/_next\/static\/[^"'\s)\\]+/g) || []);
  for (const a of assets) {
    if (await cache.match(a)) continue;
    try {
      const r = await fetch(a);
      if (cacheable(r)) await cache.put(a, r);
    } catch {
      // 1つ失敗しても続ける
    }
  }
}

// 画面から「いま読み込んだ部品の一覧」が届いたら、それと4つのページをまとめて保存する
// （最初に開いたときは Service Worker がまだ動いておらず、部品を保存できないため）
self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || data.type !== "cache-urls" || !Array.isArray(data.urls)) return;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      for (const url of data.urls) {
        try {
          const u = new URL(url, self.location.origin);
          if (u.origin !== self.location.origin || !u.pathname.startsWith("/_next/static/")) continue;
          if (await cache.match(u.pathname)) continue;
          const res = await fetch(u.href);
          if (cacheable(res)) await cache.put(u.pathname, res);
        } catch {
          // 1つ失敗しても続ける
        }
      }
      for (const p of PAGES) {
        try {
          await cachePage(cache, p);
        } catch {
          // 圏外など。次の機会に保存する
        }
      }
    })(),
  );
});

function withTimeout(promise, ms) {
  return Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms))]);
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // ページを開く・読み直す（?child= などは外して、ページごとに1つ保存する）
  if (req.mode === "navigate") {
    if (!PAGES.includes(url.pathname)) return;
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
          const res = await withTimeout(fetch(req), NETWORK_TIMEOUT_MS);
          if (cacheable(res)) await cache.put(url.pathname, res.clone());
          return res;
        } catch {
          const cached = await cache.match(url.pathname);
          if (cached) return cached;
          return fetch(req); // 保存が無ければ、ふつうに取りに行く（圏外ならブラウザのエラー画面）
        }
      })(),
    );
    return;
  }

  // 版の印つきの部品・アイコン：保存したものを先に。無ければ取りに行って保存
  if (url.pathname.startsWith("/_next/static/") || /^\/(icon|apple-icon)/.test(url.pathname) || url.pathname === "/manifest.webmanifest") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(url.pathname);
        if (cached) return cached;
        const res = await fetch(req);
        if (cacheable(res)) await cache.put(url.pathname, res.clone());
        return res;
      })(),
    );
  }
});
