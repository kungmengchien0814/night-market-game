// 夜市搶攤：存一份在裝置裡，沒網路也能玩。
// 頁面每次都先問網路，連得上一定是最新版；引擎和字型的網址有版本，存過就直接用。
const BOX = 'yeshi-v1', CDN = 'https://cdn.jsdelivr.net/npm/three@0.184.0/build/';
const CORE = ['./', 'manifest.json', 'icon.png', 'icon192.png', CDN + 'three.module.min.js', CDN + 'three.core.min.js'];
const here = u => u.startsWith(self.registration.scope), fixed = u => /^https:\/\/(cdn\.jsdelivr\.net|unpkg\.com)\//.test(u) || here(u) && u.includes('?v=');

self.addEventListener('install', e => e.waitUntil(caches.open(BOX).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
// 只清這個遊戲自己的舊資料，同一個網域的其他網頁不會被動到
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(L => Promise.all(L.filter(k => k.startsWith('yeshi-') && k !== BOX).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// 頁面會把這次載入的檔案清單傳過來：還沒存的補存（第一次打開時，字型在這個程式啟動前就載好了），換過版本的舊字型刪掉
self.addEventListener('message', e => {
  if (!Array.isArray(e.data)) return; const used = e.data.filter(u => typeof u === 'string' && fixed(u));
  e.waitUntil(caches.open(BOX).then(async c => { for (const u of used) if (!await c.match(u)) await c.add(u).catch(() => {}); if (used.some(here)) for (const r of await c.keys()) if (here(r.url) && r.url.includes('?v=') && !used.includes(r.url)) await c.delete(r); }));
});

const save = async (key, res) => { if (res.ok) await (await caches.open(BOX)).put(key, res.clone()); return res; };
const find = key => caches.open(BOX).then(c => c.match(key));
// 先問網路；連不上或等超過 4 秒，就用存的那份
async function fresh(req) {
  const page = req.mode === 'navigate', key = page ? self.registration.scope : req, net = fetch(page ? req.url : req, { cache: 'no-cache' }).then(res => save(key, res));
  net.catch(() => {}); try { return await Promise.race([net, new Promise((_, no) => setTimeout(no, 4000))]); } catch { return await find(key) || net; }
}
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || r.headers.has('range')) return;
  if (fixed(r.url)) e.respondWith(find(r.url).then(hit => hit || fetch(r).then(res => save(r.url, res)))); else if (here(r.url)) e.respondWith(fresh(r));
});
