/* Додаток на телефоні: установлення, завантаження завдань для роботи без інтернету. */
(function () {
  "use strict";
  window.MGApp = function (host) {
    const KEY = "mg-app-v1", $ = host.$;
    let mem = {}; try { mem = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { mem = {}; }
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} };
    const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const phone = matchMedia("(pointer: coarse)").matches, can = "serviceWorker" in navigator && window.isSecureContext;
    let ask = null, busy = false;

    if (can) window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").then(() => navigator.serviceWorker.ready).then(() => { if (!mem.th) pull(theory(), () => {}).then(bad => { if (!bad) { mem.th = 1; save(); } }); }).catch(() => {});
    });
    window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); ask = e; paint(); });
    window.addEventListener("appinstalled", () => { ask = null; paint(); host.toast("Додаток установлено"); });

    const theory = () => window.TOPICS.map(t => "theory/" + t.id + ".html?v=" + host.ver);
    /* Файли зберігає sw.js, щойно сторінка їх запитує. */
    const ready = () => navigator.serviceWorker.controller ? Promise.resolve() : new Promise(r => { navigator.serviceWorker.addEventListener("controllerchange", r, { once: true }); setTimeout(r, 8000); });
    async function pull(urls, tick, texts) {
      await ready();
      let i = 0, done = 0, bad = navigator.serviceWorker.controller ? 0 : 1;
      if (bad) return 1;
      const work = async () => { while (i < urls.length) { const u = urls[i++]; try { const r = await fetch(u); if (!r.ok) throw 0; const x = await r.text(); if (texts) texts.push(x); } catch (e) { bad++; } tick(++done, urls.length); } };
      await Promise.all([1, 2, 3, 4, 5, 6].map(work));
      return bad;
    }
    async function downloadAll() {
      if (busy) return; busy = true; let bad = 0;
      try {
        const [z, n] = await Promise.all(["zno/index.json?o=4", "nmt/index.json?o=5"].map(u => fetch(u).then(r => r.json())));
        const docs = theory().concat(z.topics.map(t => "zno/t/" + t.id + ".json?o=4"), z.topics.map(t => t.theory).filter(Boolean), n.tests.map(t => "nmt/t/" + t.id + ".json?o=4"));
        const texts = [];
        paint("0%");
        bad += await pull(docs, (a, b) => paint(Math.round(a / b * 70) + "%"), texts);
        const imgs = [...new Set(texts.flatMap(x => x.match(/(?:zno|nmt)\/img\/[\w.-]+\.(?:png|jpg)/g) || []))];
        bad += await pull(imgs, (a, b) => paint(70 + Math.round(a / b * 30) + "%"));
        if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      } catch (e) { bad = 1; }
      busy = false;
      if (!bad) { mem.all = Date.now(); save(); host.toast("Готово: усі завдання доступні без інтернету"); }
      else host.toast("Завантажено не все. Перевірте інтернет і спробуйте ще раз.");
      paint();
    }
    function install() {
      if (ask) { const a = ask; ask = null; a.prompt(); a.userChoice.then(() => paint()); return; }
      host.sheet("Дослівно на телефоні", ios
        ? `<ol class="ins"><li>У Safari натисніть «Поділитися» <span aria-hidden="true">(квадрат зі стрілкою вгору)</span>.</li><li>Оберіть «На початковий екран».</li><li>Натисніть «Додати».</li></ol><p>Відкрийте додаток з нової іконки й увійдіть з тими самими ім’ям, класом і PIN-кодом: прогрес з’явиться з профілю.</p>`
        : `<ol class="ins"><li>Відкрийте меню браузера (три крапки).</li><li>Оберіть «Установити додаток» або «Додати на головний екран».</li><li>Підтвердьте встановлення.</li></ol>`);
    }
    /* ── Нагадування ──
       Без сервера є три способи: число на іконці, сповіщення на Android (браузер сам обирає час) і щоденна подія в календарі телефона. */
    const dnum = t => { const d = new Date(t); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); };
    const STATE = new URL("__state", location.href.split(/[?#]/)[0].replace(/[^/]*$/, "")).href;
    let noted = "";
    /* Що показати в сповіщенні: лише кількості за днями, без імені та класу. */
    function note() {
      if (!can || !window.caches) return;
      const st = host.loggedIn() ? { rep: host.repDays(), last: host.studied() ? dnum(Date.now()) : 0 } : null, txt = JSON.stringify(st);
      const d0 = dnum(Date.now()), n = st ? Object.keys(st.rep).reduce((a, k) => a + (+k <= d0 ? st.rep[k] : 0), 0) : 0;
      if (navigator.setAppBadge) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
      if (txt === noted) return; noted = txt;
      caches.open("dl-state").then(c => st ? c.put(STATE, new Response(txt)) : c.delete(STATE)).catch(() => {});
    }
    const canNotify = () => can && "Notification" in window && "PeriodicSyncManager" in window;
    async function notifyOn() {
      try {
        if (await Notification.requestPermission() !== "granted") { host.toast("Сповіщення не дозволено в налаштуваннях телефона"); return; }
        const reg = await navigator.serviceWorker.ready;
        await reg.periodicSync.register("dl-remind", { minInterval: 12 * 3600000 });
        mem.rem = 1; save(); host.toast("Сповіщення ввімкнено");
      } catch (e) { host.toast("Спершу встановіть додаток на екран телефона й відкрийте його з іконки"); }
      reminders();
    }
    async function notifyOff() {
      try { const reg = await navigator.serviceWorker.ready; await reg.periodicSync.unregister("dl-remind"); } catch (e) {}
      mem.rem = 0; save(); host.toast("Сповіщення вимкнено"); reminders();
    }
    function reminders() {
      const hours = [15, 16, 17, 18, 19, 20, 21];
      host.sheet("Нагадування", `<h3>Щодня в календарі</h3><p>Оберіть час і додайте подію до календаря телефона. Нагадування приходитиме, навіть якщо додаток закрито.</p>
        <div class="rem-h">${hours.map(x => `<a class="btn small" href="reminders/${x}.ics" target="_blank" rel="noopener">${x}:00</a>`).join("")}</div>
        <p class="hint">Щоб вимкнути, видаліть подію «Дослівно» з календаря.</p>`
        + (canNotify() ? `<h3>Сповіщення додатка</h3><p>Нагадає, якщо сьогодні ще не було занять. Час обирає телефон, тож сповіщення може прийти не щодня.</p>
        <button class="btn ${mem.rem ? "" : "primary"}" type="button" data-app="${mem.rem ? "rem-off" : "rem-on"}">${mem.rem ? "Вимкнути сповіщення" : "Увімкнути сповіщення"}</button>` : ""));
    }
    function paint(p) {
      const i = $("#dr-install"), o = $("#dr-offline"); if (!i || !o) return;
      i.hidden = !can || standalone() || !(ask || phone);
      o.hidden = !can; o.disabled = busy;
      if (busy && !p) return;
      o.lastElementChild.textContent = busy ? "Завантажую: " + p : mem.all ? "Оновити завдання для роботи без інтернету" : "Завантажити для роботи без інтернету";
      const c = $("#app-card"); if (c && i.hidden) c.remove();
    }
    const cardHtml = () => !can || !phone || standalone() || mem.no || !host.loggedIn() ? "" : `<aside class="app-card" id="app-card"><p><b>Додайте «Дослівно» на екран телефона.</b> Відкриватиметься як додаток і працюватиме без інтернету.</p><div><button class="btn small primary" type="button" data-app="install">Як додати</button><button class="btn small ghost" type="button" data-app="no">Не зараз</button></div></aside>`;
    document.addEventListener("click", e => {
      const b = e.target.closest("[data-app]"); if (!b) return;
      if (b.dataset.app === "install") install();
      else if (b.dataset.app === "rem-on") notifyOn();
      else if (b.dataset.app === "rem-off") notifyOff();
      else if (b.dataset.app === "no") { mem.no = 1; save(); const c = $("#app-card"); if (c) c.remove(); }
    });
    paint();
    return { cardHtml, install, downloadAll, standalone, note, reminders };
  };
})();
