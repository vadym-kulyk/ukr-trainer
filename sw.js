/* Робота без інтернету й установлення на телефон.
   Номер версії тут не потрібен: перелік файлів програми беремо з самої index.html, тож сторінка в пам’яті
   завжди має саме свої скрипти. Адмін-панель, сторінку для батьків і запити до таблиці не чіпаємо. */
"use strict";
const SHELL = "dl-shell", DATA = "dl-data", FONTS = "dl-fonts";
const ROOT = new URL("./", self.location).href;
const STATIC = ["manifest.webmanifest", "icons/icon-192.png"];

const okPut = async (cache, key, res) => { if (res && res.ok) await cache.put(key, res.clone()); return res; };

/* Спершу скрипти, і лише потім сторінку: перерване завантаження не зламає попередню версію. */
async function saveShell(res) {
  const c = await caches.open(SHELL), html = await res.clone().text();
  const urls = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => new URL(m[1], ROOT).href);
  if (!urls.length) throw new Error("not the site page");
  await Promise.all(urls.map(async u => {
    if (u.includes("?v=") && await c.match(u)) return;
    const r = await fetch(u, { cache: "no-cache" }); if (!r.ok) throw new Error(u);
    await c.put(u, r);
  }));
  await c.put(ROOT, res);
  const keep = new Set(urls.concat(ROOT, STATIC.map(x => ROOT + x)));
  for (const k of await c.keys()) if (!keep.has(k.url)) await c.delete(k);
}
async function saveFonts() {
  const html = await (await (await caches.open(SHELL)).match(ROOT)).text();
  const m = html.match(/href="(https:\/\/fonts\.googleapis\.com\/css2[^"]+)"/); if (!m) return;
  const c = await caches.open(FONTS), css = m[1].replace(/&amp;/g, "&"), r = await fetch(css); if (!r.ok) return;
  await c.put(css, r.clone());
  const parts = (await r.text()).split("/*").filter(p => /^ (cyrillic|latin) \*\//.test(p));
  const urls = new Set(parts.flatMap(p => [...p.matchAll(/url\((https:[^)]+)\)/g)].map(x => x[1])));
  await Promise.all([...urls].map(async u => { if (!(await c.match(u))) await okPut(c, u, await fetch(u)); }));
}

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const r = await fetch(ROOT, { cache: "no-cache" }); if (!r.ok) throw new Error("index");
    await saveShell(r);
    const c = await caches.open(SHELL);
    await Promise.all(STATIC.map(async x => okPut(c, ROOT + x, await fetch(ROOT + x))));
    await saveFonts().catch(() => {});
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("timeout")), ms))]);

/* Мережа має перевагу, щоб виправлення в завданнях доходили одразу; без неї або на дуже повільній — збережене. */
async function netFirst(e, cacheName, key, save) {
  const cache = await caches.open(cacheName);
  const net = fetch(e.request).then(async r => { if (r.ok) { const copy = r.clone(); e.waitUntil(save(cache, copy).catch(() => {})); } return r; });
  net.catch(() => {});
  const old = await cache.match(key);
  if (!old) return net;
  try { const r = await within(net, 4000); return r.ok ? r : old; } catch (x) { return old; }
}
async function cacheFirst(req, cacheName, key) {
  const c = await caches.open(cacheName), old = await c.match(key);
  return old || okPut(c, key, await fetch(req));
}

self.addEventListener("fetch", e => {
  const q = e.request; if (q.method !== "GET") return;
  const u = new URL(q.url);
  if (u.host === "fonts.googleapis.com" || u.host === "fonts.gstatic.com") { e.respondWith(font(q)); return; }
  if (!q.url.startsWith(ROOT)) return;
  const path = u.origin + u.pathname, rel = path.slice(ROOT.length);
  if (q.mode === "navigate") {
    if (rel === "" || rel === "index.html") e.respondWith(netFirst(e, SHELL, ROOT, (c, r) => saveShell(r)));
    return;
  }
  if (/^(zno|nmt|theory)\/.+\.(json|html)$/.test(rel)) { e.respondWith(netFirst(e, DATA, path, (c, r) => c.put(path, r))); return; }
  if (/^(zno|nmt)\/img\/|^img\//.test(rel)) { e.respondWith(cacheFirst(q, DATA, path)); return; }
  if (/^icons\/|\.webmanifest$/.test(rel)) { e.respondWith(cacheFirst(q, SHELL, path)); return; }
  if (rel === "config.js") { e.respondWith(netFirst(e, SHELL, path, (c, r) => c.put(path, r))); return; }
  if (/\.js$/.test(rel) && u.search.startsWith("?v=")) e.respondWith(caches.open(SHELL).then(c => c.match(q.url)).then(r => r || fetch(q)));
});
/* Адреси файлів шрифтів незмінні; перелік шрифтів беремо зі сховища без звернення до мережі. */
async function font(q) {
  const c = await caches.open(FONTS), old = await c.match(q.url); if (old) return old;
  const r = await fetch(q); if (r.ok) c.put(q.url, r.clone()).catch(() => {}); return r;
}

/* Нагадування на Android: телефон сам вирішує, коли розбудити цей код. Показуємо не частіше ніж раз на день, з 9 до 21 години й лише якщо сьогодні ще не займалися. */
const dayNum = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); };
async function remind() {
  const c = await caches.open("dl-state"), r = await c.match(ROOT + "__state"); if (!r) return;
  const st = await r.json(), d0 = dayNum(), h = new Date().getHours();
  const shown = await c.match(ROOT + "__shown"), last = shown ? +(await shown.text()) : 0;
  if (h < 9 || h >= 21 || st.last === d0 || last === d0) return;
  const n = Object.keys(st.rep || {}).reduce((a, k) => a + (+k <= d0 ? st.rep[k] : 0), 0);
  await c.put(ROOT + "__shown", new Response(String(d0)));
  await self.registration.showNotification("Час для української", { body: n ? "Помилок на повторення: " + n + "." : "Щоденна розминка: 10 завдань.", icon: "icons/icon-192.png", tag: "dl-remind", lang: "uk" });
}
self.addEventListener("periodicsync", e => { if (e.tag === "dl-remind") e.waitUntil(remind()); });
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(l => { const w = l.find(x => x.url.startsWith(ROOT)); return w ? w.focus() : self.clients.openWindow(ROOT); }));
});
