// 歸航記的離線快取。這個檔是建置的時候產生的，不要手改；來源是 app/tools/sw.template.js。
// 做法：安裝的時候把整個遊戲抓下來存好，之後一律先用存好的那一份，所以沒有網路也能玩。
// voyage/（島上的影片、配樂、3D 模型和大圖，約 70 MB）不在安裝時抓：玩家按下開船，畫面才請這裡在背景備齊整座島。
// 只是點進來看看的人不必下載整座島；開過船的人照樣可以整島離線玩。這一份另外存，換版時只補內容變了的檔。
// 換版：內容一變，BUILD 就會變，瀏覽器會在背景把新版抓好、放著等；玩家在大廳按了「更新」才換上。
const BUILD = '__BUILD__';
const CACHE = 'mist-guild-' + BUILD;
const CORE = __CORE__;     // 少一個就不算裝好
const EXTRA = __EXTRA__;   // 字體：抓不到就先用裝置上的字，之後用到再補
const VOYAGE = __VOYAGE__; // [檔名, 內容指紋]：開船時才備齊
const VOYAGE_CACHE = 'mist-guild-voyage';
const API = new URL('api/', self.registration.scope).pathname;   // 後端的網址：不存、不攔，每次都直接連出去
const SOCIAL = new URL('social/', self.registration.scope).pathname;   // 發到 Threads 用的圖：不是遊戲的一部分，也不存
const fresh = (u) => new Request(u, { cache: 'reload' });
// The browser may send Origin only on the module/style request. A server
// with Vary: Origin then misses the very same cached file on an offline start.
// Use the original installation keys strictly for the static manifest.
const bundled = new Map([...CORE, ...EXTRA].map((file) => [new URL(file, self.registration.scope).pathname, file]));
// 存的時候用「檔名?v=指紋」當鑰匙：同一個檔內容沒變，換版也不必重抓。
const voyage = new Map(VOYAGE.map(([file, v]) => [new URL(file, self.registration.scope).pathname, new URL(file + '?v=' + v, self.registration.scope).href]));
let warming = null;
function warmVoyage() {
  warming ??= caches.open(VOYAGE_CACHE).then(async (c) => {
    const have = new Set((await c.keys()).map((r) => r.url));
    const todo = [...voyage.values()].filter((k) => !have.has(k));
    let next = 0;
    const lane = async () => {
      while (next < todo.length) {
        const key = todo[next++];
        try { const res = await fetch(fresh(key)); if (res.status === 200) await c.put(key, res); } catch { /* 沒抓到的下次開船再補 */ }
      }
    };
    await Promise.all([lane(), lane(), lane()]);
  }).finally(() => { warming = null; });
  return warming;
}

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    await c.addAll(CORE.map(fresh));
    await Promise.all(EXTRA.map((u) => c.add(fresh(u)).catch(() => {})));
  }));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('mist-guild-') && k !== CACHE && k !== VOYAGE_CACHE).map((k) => caches.delete(k))))
    // 島上的檔只留這一版還用得到的
    .then(() => caches.open(VOYAGE_CACHE)).then(async (c) => {
      const keep = new Set(voyage.values());
      await Promise.all((await c.keys()).filter((r) => !keep.has(r.url)).map((r) => c.delete(r)));
    })
    .then(() => self.clients.claim()));
});

self.addEventListener('message', (e) => {
  if (e.data === 'skip-waiting') self.skipWaiting();
  if (e.data === 'warm-voyage') e.waitUntil(warmVoyage().then(() => e.source?.postMessage('voyage-ready')));
});

// Honour a single byte range on same-origin, bundled movie/audio files.
// The browser can seek directly to the stair climb even with no connection.
async function mediaRange(hit, range) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(range.trim());
  if (!match || (!match[1] && !match[2])) return hit;
  const bytes = await hit.blob();
  const size = bytes.size;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (start > end || start >= size) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
  return new Response(bytes.slice(start, end + 1, bytes.type), {
    status: 206, headers: {
      'Content-Type': bytes.type, 'Content-Length': String(end + 1 - start), 'Accept-Ranges': 'bytes',
      'Content-Range': 'bytes ' + start + '-' + end + '/' + size
    }
  });
}

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith(API) || url.pathname.startsWith(SOCIAL)) return;
  const key = voyage.get(url.pathname);
  if (key) {
    e.respondWith(caches.open(VOYAGE_CACHE).then(async (c) => {
      const hit = await c.match(key);
      if (hit) {
        const range = req.headers.get('range');
        return range && /\.(?:mp3|mp4)$/.test(url.pathname) ? mediaRange(hit, range) : hit;
      }
      const res = await fetch(req);
      // 影片走的是分段請求（206），不存；整檔留給開船時的備齊
      if (res.status === 200 && res.type === 'basic') c.put(key, res.clone()).catch(() => {});
      return res;
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = (await c.match(bundled.get(url.pathname) || req, { ignoreSearch: true })) || (req.mode === 'navigate' ? await c.match('./') : undefined);
    if (hit) {
      const range = req.headers.get('range');
      if (range && hit.status === 200 && bundled.has(url.pathname) && /\.(?:mp3|mp4)$/.test(url.pathname)) return mediaRange(hit, range);
      return hit;
    }
    const res = await fetch(req);
    if (res.status === 200 && res.type === 'basic') c.put(req, res.clone()).catch(() => {});
    return res;
  }));
});
