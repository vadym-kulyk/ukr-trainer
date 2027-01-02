/* Дошка вчителя: тема чи завдання на своєму екрані (проєктор, Zoom, Teams). Показ і паузу на пристроях учнів вимкнено
   (config.js → classShow: true поверне їх, але тоді сайт кожного учня питає сервер раз на кілька секунд). Поверх тексту можна підкреслювати (як члени речення), виділяти маркером,
   обводити, закреслювати й малювати пером.
   Сторінка вчителя — сайт тренажера з адресою #show (потрібен вхід в адмін-панель на цьому ж пристрої, щоб керувати учнями).
   Стан уроку — у скрипті таблиці: учитель надсилає admin_class_set, учні раз на кілька секунд питають class_state.
   Позначки в тексті прив’язані до символів, тож на будь-якому екрані стоять там само; малюнки пером — до координат сторінки показу. */
(function () {
  "use strict";

  window.MGShow = function (host) {
    const { esc, T, S, E } = host;
    const API = host.apiUrl;
    /* Показ слайда й пауза на пристроях учнів. Вимкнено (config.js → classShow): сайт учня не питає сервер про стан уроку,
       а дошка вчителя працює лише на його екрані (показ — через Zoom, Teams чи проєктор). */
    const LIVE = !!(window.MG_CONFIG && window.MG_CONFIG.classShow);
    const ALS = "mg-admin-session-v1", CLS_LS = "mg-show-classes", LS = "mg-show-v1";
    const ZTYPE = { single: "Оберіть одну відповідь", multiple: "Оберіть кілька відповідей", matching: "Установіть відповідність" };
    /* Інструменти: k — клас позначки в тексті; pen/mkr/box — малювання (рамки в тексті, поставлені до v103, показуємо й далі). */
    const TOOLS = [
      ["u-sub", "Підмет", "одна риса"], ["u-pred", "Присудок", "дві риси"], ["u-attr", "Означення", "хвиляста"],
      ["u-obj", "Додаток", "пунктир"], ["u-adv", "Обставина", "риска з крапкою"],
      ["hl", "Маркер", "виділити текст"], ["box", "Обвести", "рамка навколо будь-якого місця"], ["st", "Закреслити", "показати помилку"],
      ["pen", "Перо", "малювати від руки"], ["mkr", "Фломастер", "широка прозора лінія"], ["erase", "Гумка", "торкніться позначки, щоб прибрати"]
    ];
    const COLORS = [["#e5484d", "червоний"], ["#2433d6", "синій"], ["#1e9e5a", "зелений"], ["#f5b800", "жовтий"], ["#8b3a9e", "фіолетовий"]];

    /* ───── Спільне: зміст слайда ───── */
    const zIdx = { d: null, p: null }, zTasks = {}, zTheory = {};
    function zIndex(cb) {
      if (zIdx.d) return zIdx.d;
      if (!zIdx.p) zIdx.p = fetch("zno/index.json?o=4").then(r => r.json()).then(d => { zIdx.d = d; cb && cb(); }).catch(() => { zIdx.p = null; });
      return null;
    }
    function zData(id, cb) {
      if (zTasks[id] && zTasks[id] !== "loading") return zTasks[id];
      if (!zTasks[id]) { zTasks[id] = "loading"; fetch("zno/t/" + id + ".json?o=4").then(r => r.json()).then(d => { zTasks[id] = d; cb && cb(); }).catch(() => { zTasks[id] = "error"; cb && cb(); }); }
      return zTasks[id] === "error" ? "error" : null;
    }
    /* Симуляції НМТ: завдання з nmt/t/<id>.json, текст уже в HTML. */
    const nIdx = { d: null, p: null }, nTasks = {};
    function nIndex(cb) {
      if (nIdx.d) return nIdx.d;
      if (!nIdx.p) nIdx.p = fetch("nmt/index.json?o=6").then(r => r.json()).then(d => { nIdx.d = d; cb && cb(); }).catch(() => { nIdx.p = null; });
      return null;
    }
    function nData(id, cb) {
      if (nTasks[id] && nTasks[id] !== "loading") return nTasks[id];
      if (!nTasks[id]) { nTasks[id] = "loading"; fetch("nmt/t/" + id + ".json?o=6").then(r => r.json()).then(d => { nTasks[id] = d; cb && cb(); }).catch(() => { nTasks[id] = "error"; cb && cb(); }); }
      return nTasks[id] === "error" ? "error" : null;
    }
    function zTheoryOf(id, cb) {
      if (zTheory[id] && zTheory[id] !== "loading") return zTheory[id];
      if (!zTheory[id]) { zTheory[id] = "loading"; host.Z.theoryFor(id).then(x => { zTheory[id] = x; cb && cb(); }).catch(() => { zTheory[id] = { title: "", html: '<p class="empty">Не вдалося завантажити теорію.</p>' }; cb && cb(); }); }
      return null;
    }
    const secTitle = id => (S.find(x => x.id === id) || {}).title || "";
    /* Правильна відповідь тренажерного завдання у форматі відповіді учня — щоб показати її так, як після перевірки. */
    function rightResp(task) {
      if (task.t === "one" || task.t === "multi") return task.a;
      if (task.t === "sort") return task.items.map(it => it.c);
      if (task.t === "match") return task.left.map((_, k) => task.right.findIndex(r => r.li === k));
      if (task.t === "order") return task.items.map((_, k) => k);
      return undefined;
    }
    const isTask = s => s.view === "task" || s.view === "extra";
    const extraOf = id => window.EXTRA && EXTRA[id] ? EXTRA[id].tasks : null;
    /* Завдання слайда: null — ще не завантажене. */
    function taskOf(s) {
      if (s.src === "t") { const x = s.view === "extra" ? (extraOf(s.id) || [])[s.n] : host.tasksOf(s.id)[s.n]; return x ? Object.assign({}, x, { n: s.n }) : null; }
      const d = s.src === "n" ? nTasks[s.id] : zTasks[s.id]; return d && d.tasks ? d.tasks[s.n] || null : null;
    }
    const newPend = (s, task) => s.src === "t" ? host.trainerNewPend(task, s.id) : host.Z.newPend(task);
    /* Відповідь, яку клас вибрав разом з учителем (лише на екрані, нікуди не зберігаємо): null — вибрано не все. */
    function chosen(s, task, p) {
      if (!p) return null;
      if (s.src === "t") { if (!host.trainerReady(task, p)) return null; const r = host.trainerResp(task, p); return { r, ok: E.check(task, r) }; }
      if (!host.Z.readyOf(task, p)) return null; const r = host.Z.respOf(task, p); return { r, ok: host.Z.check(task, r) };
    }
    const verdict = c => c ? `<span class="verdict">${c.ok ? "Правильно!" : "Помилка"}</span>` : "";
    function countOf(s) {
      if (s.src === "t") return s.view === "extra" ? (extraOf(s.id) || []).length : E.TOTAL;
      const d = s.src === "n" ? nTasks[s.id] : zTasks[s.id]; return d && d.tasks ? d.tasks.length : 0; // завантажує docHtml
    }
    function titleOf(s) {
      if (s.src === "t") { const t = T.find(x => x.id === s.id); return t ? t.title : ""; }
      if (s.src === "n") { const ix = nIndex(), t = ix && ix.tests.find(x => x.id === s.id); return t ? "НМТ: " + t.title : "Симуляція НМТ"; }
      const ix = zIdx.d, t = ix && ix.topics.find(x => x.id === s.id); return t ? "ЗНО: " + t.title : "Тема ЗНО";
    }
    /* Повертає { html, ok }: ok = зміст повністю завантажено (лише тоді накладаємо позначки). */
    function docHtml(s, cb, p) {
      if (s.src === "t") {
        const t = T.find(x => x.id === s.id); if (!t) return { html: '<p class="empty">Тему не знайдено.</p>', ok: true };
        if (!isTask(s)) {
          const th = host.theoryCached(t.id);
          if (th == null) host.loadTheory(t.id).then(() => cb && cb());
          if (th != null && s.part != null) { const ps = host.theoryParts(th), i = Math.min(s.part, ps.length - 1); if (ps[i]) return { ok: true, html: `<article class="theory">${host.partCard(ps[i], i, ps.length)}</article>` }; }
          return { ok: th != null, html: `<article class="theory"><header class="t-cover"><div><span class="t-sec">${esc(t.sec)} ${esc(secTitle(t.sec))}</span><h2>${esc(t.title)}</h2></div></header>
            <div class="tbody">${th == null ? '<p class="empty">Завантажую теорію…</p>' : th}</div></article>` };
        }
        const task = taskOf(s); if (!task) return { html: '<p class="empty">Завдання не знайдено.</p>', ok: true };
        let h = `<article class="task"><div class="task-head"><span class="mono">Завдання ${s.n + 1} / ${countOf(s)}</span><span class="kind">${esc(host.typeName(task.t) || "")}</span></div>
          <h3 class="task-q">${task.q}</h3>${task.big ? `<div class="big">${task.big}</div>` : ""}`;
        const c = s.rev ? chosen(s, task, p) : null;
        /* Вибір класу лишаємо видимим; пари й порядок показуємо вже правильними. */
        const resp = c && task.t !== "match" && task.t !== "order" ? c.r : rightResp(task);
        h += host.trainerBody(task, !!s.rev, s.rev ? resp : undefined, p || newPend(s, task));
        if (s.rev) h += `<div class="fb ${c && !c.ok ? "bad" : "good"}">${verdict(c) || '<span class="verdict">Відповідь</span>'}${c && c.ok ? "" : host.correctHtml(task)}${task.note ? `<span>${task.note}</span>` : ""}</div>`;
        return { html: h + "</article>", ok: true };
      }
      if (s.src === "n") {
        const d = nData(s.id, cb);
        if (d === "error") return { html: '<p class="empty">Не вдалося завантажити завдання.</p>', ok: true };
        if (!d) return { html: '<p class="empty">Завантажую завдання…</p>', ok: false };
        const task = d.tasks[s.n]; if (!task) return { html: '<p class="empty">Завдання не знайдено.</p>', ok: true };
        const c = s.rev ? chosen(s, task, p) : null, v = host.Z.taskView(task, !!s.rev, s.rev ? (c ? c.r : task.a) : undefined, p || newPend(s, task), true);
        let h = `<article class="task zt"><div class="task-head"><span class="mono">Завдання ${s.n + 1} / ${d.tasks.length}</span><span class="kind">${ZTYPE[task.type] || ""}</span></div><div class="zq">${v.q}</div>${v.body}`;
        if (s.rev) h += `<div class="fb ${c && !c.ok ? "bad" : "good"}">${verdict(c)}<span class="verdict">Правильна відповідь: ${esc(host.Z.answerText(task))}</span></div>${task.ex ? `<div class="sd-ex">${task.ex}</div>` : ""}`;
        return { html: h + "</article>", ok: true };
      }
      if (!isTask(s)) {
        const x = zTheoryOf(s.id, cb);
        if (!x) return { html: '<p class="empty">Завантажую теорію…</p>', ok: false };
        if (s.part != null) { const ps = host.mergeParts(x.srcs || []), i = Math.min(s.part, ps.length - 1); if (ps[i]) return { ok: true, html: `<article class="theory">${host.partCard(ps[i], i, ps.length)}</article>` }; }
        return { ok: true, html: `<article class="theory"><h2>${esc(x.title || titleOf(s))}</h2>${x.html}</article>` };
      }
      const d = zData(s.id, cb);
      if (d === "error") return { html: '<p class="empty">Не вдалося завантажити завдання.</p>', ok: true };
      if (!d) return { html: '<p class="empty">Завантажую завдання…</p>', ok: false };
      const task = d.tasks[s.n]; if (!task) return { html: '<p class="empty">Завдання не знайдено.</p>', ok: true };
      const c = s.rev ? chosen(s, task, p) : null, v = host.Z.taskView(task, !!s.rev, s.rev ? (c ? c.r : task.a) : undefined, p || newPend(s, task));
      let h = `<article class="task zt"><div class="task-head"><span class="mono">Завдання ${s.n + 1} / ${d.tasks.length}</span><span class="kind">${ZTYPE[task.type] || ""}</span></div><div class="zq">${v.q}</div>${v.body}`;
      if (s.rev) h += `<div class="fb ${c && !c.ok ? "bad" : "good"}">${verdict(c)}<span class="verdict">Правильна відповідь: ${esc(host.Z.answerText(task))}</span></div>${task.ex ? `<div class="sd-ex">${host.Z.md(task.ex)}</div>` : ""}`;
      return { html: h + "</article>", ok: true };
    }

    /* Слайд лише для показу: кнопки варіантів стають звичайними блоками (у кнопках текст не виділиш),
       згорнуті частини теорії розгортаємо — однаково у вчителя й учнів, тож позначки стоять на тих самих словах. */
    function freeze(root) {
      root.querySelectorAll("button").forEach(b => { const d = document.createElement("div"); d.className = (b.className + " sd-btn").trim(); d.innerHTML = b.innerHTML; if (!b.disabled) Object.assign(d.dataset, b.dataset, { pick: "" }); b.replaceWith(d); });
      root.querySelectorAll("details").forEach(d => { d.open = true; });
      root.querySelectorAll("input, textarea, select").forEach(el => { el.disabled = true; el.tabIndex = -1; });
    }
    /* ───── Позначки в тексті: зміщення символів від початку слайда ───── */
    /* Галочки біля варіантів з’являються лише з відповіддю, тож у відлік символів не входять: позначки не зсуваються. */
    const TICK = ".opt .tag, .opt .box-ic";
    function textPos(root, node, off) { const r = document.createRange(); r.setStart(root, 0); r.setEnd(node, off); const c = r.cloneContents(); c.querySelectorAll(TICK).forEach(x => x.remove()); return c.textContent.length; }
    const BLOCK = "p,div,ul,ol,li,table,thead,tbody,tr,td,th,h1,h2,h3,h4,h5,section,article,header,br,details,summary,figure";
    function markEl(m, i) { const w = document.createElement("span"); w.className = "mk mk-" + m.k; w.dataset.mi = i; w.style.setProperty("--mc", m.c); return w; }
    /* «Складіть речення»: частини переставляють, тож позначки нижче питання показуємо, лише доки нічого не зрушено. */
    function limOf(root) { const o = root.querySelector(".order-line"); return o && !o.querySelector(".ph") ? textPos(root, o, 0) : Infinity; }
    function applyMarks(root, marks, from) {
      const lim = limOf(root);
      marks.forEach((m, i) => {
        if (i < (from || 0) || m.e > lim) return;
        const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, n => n.parentNode.closest(TICK) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT), segs = [];
        let pos = 0, r0 = null, r1 = null;
        for (let n = tw.nextNode(); n; n = tw.nextNode()) {
          const L = n.data.length, a = Math.max(m.s, pos), b = Math.min(m.e, pos + L);
          if (a < b) { if (!r0) r0 = [n, a - pos]; r1 = [n, b - pos]; if (n.data.trim()) segs.push([n, a - pos, b - pos]); }
          pos += L; if (pos >= m.e) break;
        }
        if (!r0) return;
        /* Цілим шматком, якщо позначка не перетинає меж абзаців (тоді рамка й лінія суцільні навіть через наголошену літеру). */
        try {
          const r = document.createRange(); r.setStart(r0[0], r0[1]); r.setEnd(r1[0], r1[1]);
          if (!r.cloneContents().querySelector(BLOCK)) { r.surroundContents(markEl(m, i)); return; }
        } catch (e) {}
        segs.forEach(([n, a, b]) => {
          let t = n; if (a > 0) t = t.splitText(a); if (b - a < t.data.length) t.splitText(b - a);
          const w = markEl(m, i); t.parentNode.insertBefore(w, t); w.appendChild(t);
        });
      });
    }
    /* Малюнки: точки в тисячних частках ширини слайда. Кожна лінія — окремий контур SVG: полотно canvas заввишки з усю теорію
       доводилося перемальовувати цілком на кожен рух миші, і малювання відставало на секунди. */
    const NS = "http://www.w3.org/2000/svg";
    const pathD = p => { let d = "M" + p[0] + " " + p[1]; if (p.length === 2) d += "l.1 0"; for (let i = 2; i < p.length; i += 2) d += "L" + p[i] + " " + p[i + 1]; return d; };
    /* Рамка «Обвести»: два протилежні кути. */
    const boxOf = p => [Math.min(p[0], p[2]), Math.min(p[1], p[3]), Math.max(p[0], p[2]), Math.max(p[1], p[3])];
    function boxD(p) {
      const [x, y, X, Y] = boxOf(p), q = Math.min(12, (X - x) / 2, (Y - y) / 2);
      return `M${x + q} ${y}H${X - q}Q${X} ${y} ${X} ${y + q}V${Y - q}Q${X} ${Y} ${X - q} ${Y}H${x + q}Q${x} ${Y} ${x} ${Y - q}V${y + q}Q${x} ${y} ${x + q} ${y}Z`;
    }
    const inkD = st => st.k === "box" ? boxD(st.p) : pathD(st.p);
    function inkPath(svg, st) {
      const el = document.createElementNS(NS, "path"), k = svg.parentNode.offsetWidth / 1000;
      el.setAttribute("stroke", st.c); el.setAttribute("stroke-width", Math.max(1 / k, st.w)); if (st.k === "mkr") el.setAttribute("opacity", ".35");
      el.setAttribute("d", inkD(st)); svg.firstElementChild.appendChild(el); return el;
    }
    function drawInk(svg, wrap, strokes) {
      const g = document.createElementNS(NS, "g"); g.setAttribute("transform", "scale(" + wrap.offsetWidth / 1000 + ")");
      svg.replaceChildren(g);
      strokes.forEach(st => { if (st.p && st.p.length >= 2) inkPath(svg, st); });
    }

    /* ═════════ Сторінка вчителя ═════════ */
    let sh = { src: "t", id: T[0].id, view: "theory", n: 0, rev: false, tool: "u-sub", color: COLORS[0][0], to: "all", msg: "", notes: {}, mode: "off" };
    try { const x = JSON.parse(localStorage.getItem(LS) || "null"); if (x) sh = Object.assign(sh, x); } catch (e) {}
    if (sh.src === "n") sh.view = "task";
    const HERE = "mg-show-here"; // нова вкладка починає зі списку тем, а оновлена сторінка лишається на місці
    const stay = () => { try { const x = sessionStorage.getItem(HERE); sessionStorage.setItem(HERE, "1"); return !!x; } catch (e) { return true; } };
    let listY = 0, mapOn = false, ans = { key: "", p: null };
    sh.tb = false; // інструменти дошки сховано, доки вчитель не натисне кнопку
    if (!LIVE) sh.mode = "off";
    const DRAWS = t => t === "pen" || t === "mkr" || t === "box";
    const tool = () => sh.tb ? sh.tool : ""; // сховані інструменти нічого не позначають
    /* Адмін-панель просить відкрити конкретне завдання (кнопка «Показати на уроці»): ключ mg-show-jump. */
    function takeJump() {
      let j = null; try { j = JSON.parse(localStorage.getItem("mg-show-jump") || "null"); localStorage.removeItem("mg-show-jump"); } catch (e) {}
      if (!j || !j.src || !j.id || Date.now() - (j.t || 0) > 600000) return false;
      Object.assign(sh, { src: j.src, id: j.id, n: Number(j.n) || 0, view: "task", rev: false, list: false });
      stay();
      return true;
    }
    if (takeJump()) { try { localStorage.setItem(LS, JSON.stringify(sh)); } catch (e) {} }
    window.addEventListener("storage", e => { if (e.key === "mg-show-jump" && e.newValue && takeJump()) go({}); });
    let synced = false, sending = false, again = false, pushTimer = null, lastErr = "", liveStroke = null, mounted = null;
    const save = () => { try { const keys = Object.keys(sh.notes); if (keys.length > 40) keys.slice(0, keys.length - 40).forEach(k => delete sh.notes[k]); localStorage.setItem(LS, JSON.stringify(sh)); } catch (e) {} };
    const slideKey = s => s.src + ":" + s.id + ":" + s.view + (isTask(s) ? ":" + s.n : partOf(s) != null ? ":p" + partOf(s) : "");
    const partOf = s => s.all ? null : s.part || 0;
    function pendOf() { // що вибрав клас у цьому завданні
      if (!isTask(sh)) return null;
      const k = slideKey(sh), t = taskOf(sh); if (!t) return null;
      if (ans.key !== k) ans = { key: k, p: newPend(sh, t) };
      return ans.p;
    }
    const notes = () => sh.notes[slideKey(sh)] || (sh.notes[slideKey(sh)] = { mk: [], ink: [] });
    function admin() { try { const a = JSON.parse(localStorage.getItem(ALS) || "null"); return a && a.aexp > Date.now() ? a : null; } catch (e) { return null; } }
    function classes() { try { const c = JSON.parse(localStorage.getItem(CLS_LS) || "[]"); return Array.isArray(c) ? c : []; } catch (e) { return []; } }

    async function call(body) {
      const a = admin(); if (!a || !API) return null;
      try {
        const r = await fetch(API, { method: "POST", credentials: "omit", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign(body, window.MGAuth ? { jwt: await window.MGAuth.token() } : { atoken: a.atoken, aexp: a.aexp })) });
        return JSON.parse(await r.text());
      } catch (e) { return null; }
    }
    function payload() {
      const st = { mode: sh.mode, to: sh.to || "all", msg: sh.msg || "" };
      if (sh.mode === "show") {
        const wrap = document.getElementById("sd-wrap");
        st.show = { src: sh.src, id: sh.id, view: sh.view, n: sh.n, rev: sh.rev, w: wrap ? wrap.offsetWidth : 860, fy: scrollFrac() };
        const nt = notes(); st.mk = nt.mk; st.ink = nt.ink;
      }
      return st;
    }
    async function push() {
      clearTimeout(pushTimer); pushTimer = null;
      if (!LIVE || !admin() || !API) return;
      if (sending) { again = true; return; }
      sending = true;
      const d = await call({ action: "admin_class_set", st: payload() });
      sending = false;
      lastErr = !d ? "Немає зв’язку з сервером — повторюю…" : d.ok ? "" : d.error === "admin_auth" ? "Сесія адмін-панелі завершилась — увійдіть знову." : d.error === "too_big" ? "Забагато позначок на слайді — очистіть частину." : d.error === "unknown" || d.error === "auth" ? "Оновіть Code.gs у таблиці (потрібна версія 19)." : "Помилка: " + d.error;
      if (!d) setTimeout(() => { if (sh.mode !== "off") push(); }, 4000);
      statusPaint();
      if (again) { again = false; push(); }
    }
    const pushSoon = ms => { if (sh.mode === "off" && !pushTimer) return; clearTimeout(pushTimer); pushTimer = setTimeout(push, ms == null ? 350 : ms); };
    async function syncMode() {
      if (!LIVE || synced || !admin() || !API) return; synced = true;
      const d = await call({ action: "admin_class_get" });
      if (d && d.ok && d.st) { sh.mode = d.st.mode || "off"; if (d.st.to) sh.to = d.st.to; if (d.st.msg != null) sh.msg = d.st.msg; save(); if (host.ui.view === "show") render(); }
    }
    function scrollFrac() {
      const doc = document.getElementById("sd-wrap"), top = document.querySelector(".topbar");
      if (!doc) return 0;
      const r = doc.getBoundingClientRect(), off = (top && getComputedStyle(top).position === "sticky" ? top.offsetHeight : 0) - r.top;
      return Math.max(0, Math.min(1, off / Math.max(1, r.height)));
    }

    /* Список тем: ті самі картки й розділи, що й в учня, тільки без прогресу. */
    function listHtml() {
      const src = sh.src, card = (s, id, t, gl, kw) => `<article class="card topic sh-card" data-k="${esc(kw || "")}">${gl}<h3>${esc(t)}</h3><div class="acts">${s === "n" ? "" : `<button type="button" class="btn small" data-sh="open" data-v="theory" data-id="${id}">Теорія</button>`}<button type="button" class="btn small" data-sh="open" data-v="task" data-id="${id}">Завдання</button></div></article>`;
      let h = `<div class="topbar"><div class="wrap"><div class="tb-row"><button type="button" class="btn small ghost" data-sh="exit">← На сайт</button><span class="tb-title">Дошка для класу</span></div>
        <div class="tabs three" role="tablist">${[["t", "Тренажер"], ["z", "ЗНО"], ["n", "НМТ"]].map(([k, l]) => `<button type="button" class="tab" role="tab" aria-selected="${src === k}" data-sh="src" data-v="${k}">${l}</button>`).join("")}</div></div></div><main class="wrap sh-list">`;
      const sec = (id, title, n, body) => host.secOpen("b" + src + id, `<span class="mono">${esc(id)}</span><h2>${esc(title)}</h2><span class="sec-p">тем: ${n}</span>`, body, false);
      const cards = b => `<div class="cards">${b}</div>`;
      if (src === "t") {
        h += host.searchHtml();
        S.forEach(x => {
          const list = T.filter(t => t.sec === x.id), subs = new Map(); let b = "";
          list.forEach(t => { const c = card("t", t.id, t.title, host.glyphHtml(t), (t.sub || "") + " " + host.topicWords(t.id)); if (t.sub) subs.set(t.sub, (subs.get(t.sub) || "") + c); else b += c; });
          b = b ? cards(b) : ""; subs.forEach((c, name) => { b += `<details class="subsec" data-ds="bs${esc(x.id + name)}" ${host.uiGet("bs" + x.id + name) === false ? "" : "open"}><summary><h3>${esc(name)}</h3></summary>${cards(c)}</details>`; });
          if (list.length) h += sec(x.id, x.title, list.length, b);
        });
      } else if (src === "z") {
        const ix = zIndex(() => { if (sh.list) render(); });
        if (!ix) h += '<p class="empty">Завантажую теми ЗНО…</p>';
        else { h += host.searchHtml(); ix.sections.forEach(x => { const list = ix.topics.filter(t => t.sec === x.id); if (list.length) h += sec(x.id, x.title, list.length, cards(list.map(t => card("z", t.id, t.title, "", "")).join(""))); }); }
      } else {
        const ix = nIndex(() => { if (sh.list) render(); });
        h += ix ? cards(ix.tests.map(t => card("n", t.id, t.title, "", "")).join("")) : '<p class="empty">Завантажую тести НМТ…</p>';
      }
      return h + "</main>";
    }
    /* Дошка: кнопка-олівець збоку відкриває інструменти. Лінії намальовано так, як підкреслюють члени речення. */
    const wave = "M2 6q3-5 6 0t6 0 6 0 6 0 6 0 6 0 6 0";
    const LINES = { "u-sub": '<path d="M2 6H46"/>', "u-pred": '<path d="M2 3.5H46M2 8.5H46"/>', "u-attr": `<path d="${wave}"/>`, "u-obj": '<path d="M2 6H46" stroke-dasharray="7 4.6"/>', "u-adv": '<path d="M2 6H46" stroke-dasharray="9 4 2 4"/>' };
    const ICONS = {
      hl: '<path d="M4 20h16"/><path d="M8 16l-2-2 9-10 4 4-10 9z"/>', box: '<rect x="3" y="6" width="18" height="12" rx="5"/>', st: '<path d="M3 12h18"/><path d="M8 7c1-3 8-3 8 1M8 16c0 4 8 4 8 0"/>',
      pen: '<path d="M4 20l1-5L16 4l4 4L9 19z"/>', mkr: '<path d="M9 14V8l6-4v10M7 14h10v6H7z"/>', erase: '<path d="M9 20h11M4 14l9-10 7 6-9 10H8z"/>',
      undo: '<path d="M9 5L4 10l5 5"/><path d="M4 10h10a5 5 0 0 1 0 10h-3"/>', clear: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>'
    };
    const ico = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;
    function boardHtml() {
      if (!sh.tb) return `<button type="button" class="bd-open" data-sh="board" aria-expanded="false" aria-label="Відкрити інструменти дошки" title="Підкреслювати й малювати">${ico("pen")}</button>`;
      const tb = (k, l, hint, body, cls) => `<button type="button" class="${cls}" data-sh="tool" data-t="${k}" aria-pressed="${sh.tool === k}" aria-label="${esc(l)}" title="${esc(l + " — " + hint)}">${body}</button>`;
      const hint = sh.tool === "pen" || sh.tool === "mkr" ? "Малюйте просто на слайді." : sh.tool === "box" ? "Протягніть рамку навколо потрібного місця." : sh.tool === "erase" ? "Торкніться позначки, щоб прибрати." : "Виділіть слово на слайді.";
      return `<aside class="bd" role="toolbar" aria-label="Інструменти дошки" style="--mc:${sh.color}">
        <button type="button" class="bd-x" data-sh="board" aria-expanded="true" title="Сховати інструменти">Сховати ${ico("x")}</button>
        <div class="bd-lines">${TOOLS.filter(t => LINES[t[0]]).map(([k, l, h]) => tb(k, l, h, `<svg viewBox="0 0 48 12" aria-hidden="true">${LINES[k]}</svg><span>${l}</span>`, "bd-l")).join("")}</div>
        <div class="bd-g">${TOOLS.filter(t => !LINES[t[0]]).map(([k, l, h]) => tb(k, l, h, ico(k), "bd-i")).join("")}</div>
        <div class="bd-cols" role="group" aria-label="Колір">${COLORS.map(([c, n]) => `<button type="button" class="bd-c" data-sh="color" data-c="${c}" style="background:${c}" aria-pressed="${sh.color === c}" aria-label="${n}" title="${n}"></button>`).join("")}</div>
        <div class="bd-g two"><button type="button" class="bd-i" data-sh="undo" aria-label="Прибрати останню позначку" title="Прибрати останню позначку">${ico("undo")}</button><button type="button" class="bd-i" data-sh="clear" aria-label="Прибрати всі позначки з цього слайда" title="Прибрати всі позначки з цього слайда">${ico("clear")}</button></div>
        <p class="bd-h">${hint}</p></aside>`;
    }
    function classHtml() {
      const a = admin(), cl = classes();
      if (!API) return '<p class="hint">Таблицю результатів не підключено, тож зупиняти роботу учнів не вийде. Показ на екрані працює.</p>';
      if (!a) return `<p class="hint">Щоб зупиняти роботу учнів і показувати їм слайд, увійдіть в <a href="admin.html" target="_blank" rel="noopener">адмін-панель</a> на цьому пристрої, а потім поверніться сюди. Показ на власному екрані працює й без входу.</p>`;
      const toOpts = [["all", "Усім учням"]].concat(cl.map(c => ["class:" + c, "Клас " + c]));
      if (!toOpts.some(o => o[0] === sh.to)) toOpts.push([sh.to, sh.to.startsWith("class:") ? "Клас " + sh.to.slice(6) : "Вибрані учні"]);
      return `<div class="sh-row"><label class="sh-lab">Кому <select class="sh-sel sm" id="sh-to">${toOpts.map(([v, l]) => `<option value="${esc(v)}" ${sh.to === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>
        <input class="sh-msg" id="sh-msg" maxlength="300" placeholder="Повідомлення учням (необов’язково)" value="${esc(sh.msg)}"></div>
        <div class="sh-row"><button type="button" class="btn ${sh.mode === "pause" ? "primary" : ""}" data-sh="mode" data-m="pause">⏸ Зупинити роботу</button>
        <button type="button" class="btn ${sh.mode === "show" ? "primary" : ""}" data-sh="mode" data-m="show">Показувати учням</button>
        <button type="button" class="btn" data-sh="mode" data-m="off" ${sh.mode === "off" ? "disabled" : ""}>▶ Відновити роботу</button>
        <span class="sh-status" id="sh-status"></span></div>`;
    }
    function statusPaint() {
      const el = document.getElementById("sh-status"); if (!el) return;
      const who = sh.to === "all" ? "усі учні" : sh.to.startsWith("class:") ? "клас " + sh.to.slice(6) : "вибрані учні";
      el.className = "sh-status" + (lastErr ? " err" : sh.mode !== "off" ? " on" : "");
      el.textContent = lastErr || (sh.mode === "pause" ? "Роботу зупинено: " + who + " бачать екран паузи." : sh.mode === "show" ? "Трансляція: " + who + " бачать цей слайд і ваші позначки." : "Учні працюють як звичайно.");
    }
    const mapHtml = n => `<div class="grid100 sh-map">${Array.from({ length: n }, (_, i) => `<button type="button" class="cell ${i === sh.n ? "cur" : ""}" data-sh="go" data-n="${i}" aria-label="Завдання ${i + 1}">${i + 1}</button>`).join("")}</div>`;
    /* Під карткою: гортання й відповідь, на тому самому місці, де в учня «Зберегти відповідь». */
    function navHtml() {
      const n = countOf(sh);
      return `<div class="task-nav sh-nav"><button type="button" class="btn" data-sh="step" data-d="-1" aria-label="Попереднє завдання" ${sh.n <= 0 ? "disabled" : ""}>←</button>
        <button type="button" class="btn grow ${sh.rev ? "" : "primary"}" data-sh="rev">${sh.rev ? "Сховати відповідь" : "Показати відповідь"}</button>
        <button type="button" class="btn ${sh.rev ? "primary" : ""}" data-sh="step" data-d="1" aria-label="Наступне завдання" ${n && sh.n >= n - 1 ? "disabled" : ""}>${sh.rev ? "Далі →" : "→"}</button></div>
        <div class="sh-row sh-mapbar"><button type="button" class="btn small ghost" data-sh="map" aria-expanded="${mapOn}">${mapOn ? "Сховати карту завдань ▲" : "Карта завдань ▼"}</button><span class="spacer"></span><label class="sh-lab">Завдання № <input class="sh-n" id="sh-n" type="number" inputmode="numeric" min="1" max="${n || 1}" value="${sh.n + 1}"></label></div>${mapOn && n ? mapHtml(n) : ""}`;
    }
    function partsNow() { // null — теорія ще завантажується
      if (sh.src === "t") { const h = host.theoryCached(sh.id); return h == null ? null : host.theoryParts(h); }
      const x = zTheory[sh.id]; return x && x !== "loading" ? host.mergeParts(x.srcs || []) : null;
    }
    function theoryNav() { // { bar, foot }: частини теорії, як в учня
      const ps = partsNow(); if (!ps) return { bar: "", foot: "" };
      const n = ps.length, i = sh.part = Math.min(sh.part || 0, Math.max(0, n - 1));
      const to = '<button type="button" class="btn primary" data-sh="view" data-v="task">До завдань →</button>';
      const bar = n < 2 ? "" : `<div class="tp-bar"><nav class="tp-nav" aria-label="Частини теорії">${ps.map((p, k) => `<button type="button" class="tp-chip" data-sh="part" data-n="${k}"${!sh.all && k === i ? ' aria-current="step"' : ""}><b>${k + 1}</b>${esc(p.title)}</button>`).join("")}</nav><button type="button" class="tp-all" data-sh="all" aria-pressed="${!!sh.all}">${sh.all ? "Частинами" : "Усе одним текстом"}</button></div>`;
      const foot = `<div class="tp-foot">${!sh.all && i > 0 ? `<button type="button" class="btn" data-sh="part" data-n="${i - 1}">← Назад</button>` : "<span></span>"}${!sh.all && i < n - 1 ? `<button type="button" class="btn primary" data-sh="part" data-n="${i + 1}">Далі: ${esc(ps[i + 1].title)} →</button>` : to}</div>`;
      return { bar, foot };
    }
    function pageHtml() {
      if (sh.list) return listHtml();
      const t = sh.src === "t" && T.find(x => x.id === sh.id), ex = t && extraOf(t.id), task = isTask(sh), tab = (v, l, on) => `<button type="button" class="tab" role="tab" aria-selected="${on}" data-sh="view" data-v="${v}">${l}</button>`;
      const slide = `<div class="sd-wrap ${DRAWS(tool()) ? "draw" : ""} ${tool() === "erase" ? "erase" : ""}" id="sd-wrap"><div class="show-doc" id="sd-doc"></div><svg class="sd-ink" id="sd-ink" aria-hidden="true"></svg></div>`;
      const th = task ? null : theoryNav();
      return `<div class="topbar"><div class="wrap"><div class="tb-row"><button type="button" class="btn small ghost" data-sh="list" aria-label="До списку тем">← Теми</button><span class="tb-title">${t ? t.sec + " · " : ""}${esc(titleOf(sh))}</span></div>
        ${sh.src === "n" ? "" : `<div class="tabs${ex ? " three" : ""}" role="tablist">${tab("theory", "Теорія", !task)}${tab("task", "Завдання", sh.view === "task")}${ex ? tab("extra", "Додаткові", sh.view === "extra") : ""}</div>`}
        ${LIVE ? `<div class="sh-class">${classHtml()}</div>` : ""}
      </div></div>${boardHtml()}
      <main class="sh-main${sh.tb ? " bd-on" : ""}">${task ? slide + `<div id="sh-under">${navHtml()}</div>` : th.bar ? `<div class="tp-lay">${th.bar}<div class="tp-main">${slide}${th.foot}</div></div>` : slide + th.foot}</main>`;
    }
    /* Зміст слайда з позначками; tries — дочекатися завантаження теорії чи завдань. */
    function mountDoc() {
      const doc = document.getElementById("sd-doc"), wrap = document.getElementById("sd-wrap"), cv = document.getElementById("sd-ink");
      if (!doc) return;
      const key = slideKey(sh), loaded = () => { if (host.ui.view === "show" && !sh.list && slideKey(sh) === key) render(); };
      const x = docHtml(isTask(sh) ? sh : Object.assign({}, sh, { part: partOf(sh) }), loaded, pendOf());
      doc.innerHTML = x.html; freeze(doc);
      if (x.ok) applyMarks(doc, notes().mk);
      mounted = x.ok ? key : null;
      drawInk(cv, wrap, x.ok ? notes().ink : []);
      picks();
    }
    /* Доки олівець закрито, варіанти можна натискати, як в учня; з олівцем дотик лише пише. */
    function picks() {
      const on = !sh.tb && isTask(sh) && !sh.rev, doc = document.getElementById("sd-doc"); if (!doc) return;
      doc.classList.toggle("pick", on);
      doc.querySelectorAll("[data-pick]").forEach(b => { if (on) { b.tabIndex = 0; b.setAttribute("role", "button"); } else { b.removeAttribute("tabindex"); b.removeAttribute("role"); } });
    }
    function refreshNav() { const u = document.getElementById("sh-under"); if (u) u.innerHTML = navHtml(); }
    function render() {
      const app = host.app;
      if (!stay() || !sh.id) sh.list = true;
      const y = window.scrollY;
      app.innerHTML = pageHtml();
      const t = !sh.list && sh.src === "t" && T.find(x => x.id === sh.id);
      if (t) document.body.dataset.sec = t.sec; else delete document.body.dataset.sec;
      if (sh.list) { host.applyTf(); window.scrollTo(0, y); return; }
      mountDoc(); statusPaint();
      const c = app.querySelector('.tp-nav [aria-current]'), v = c && c.parentNode; if (v) v.scrollLeft = c.offsetLeft - v.offsetLeft - 40;
      window.scrollTo(0, y);
      syncMode();
    }
    /* Вибрали інструмент чи колір — міняємо лише панель, слайд не чіпаємо. */
    function paintBoard() {
      const old = document.querySelector(".bd, .bd-open"), wrap = document.getElementById("sd-wrap");
      if (!old || !wrap) return render();
      const f = document.activeElement, at = old.contains(f) && f.dataset ? (f.dataset.t ? `[data-t="${f.dataset.t}"]` : f.dataset.c ? `[data-c="${f.dataset.c}"]` : "") : "", w = wrap.offsetWidth;
      old.outerHTML = boardHtml();
      wrap.parentNode.classList.toggle("bd-on", !!sh.tb);
      wrap.classList.toggle("draw", DRAWS(tool())); wrap.classList.toggle("erase", tool() === "erase");
      picks();
      if (at) { const b = document.querySelector(".bd " + at); if (b) b.focus({ preventScroll: true }); }
      if (wrap.offsetWidth !== w) drawInk(document.getElementById("sd-ink"), wrap, mounted ? notes().ink : []);
    }
    function go(patch, keepScroll) {
      Object.assign(sh, patch);
      if (sh.src === "n") sh.view = "task"; // у симуляції НМТ є лише завдання
      save(); render();
      if (!keepScroll) window.scrollTo(0, 0);
      if (sh.mode === "show") pushSoon(150);
    }
    function addNote(kind, item) { item.t = Date.now(); notes()[kind].push(item); save();
      /* Додаємо лише нову позначку, а не будуємо весь слайд заново. */
      const doc = document.getElementById("sd-doc"), list = notes()[kind];
      if (mounted !== slideKey(sh) || !doc) mountDoc();
      else if (kind === "mk") applyMarks(doc, list, list.length - 1);
      if (sh.mode === "show") pushSoon(); }

    function onClick(e) {
      if (host.ui.view !== "show") return;
      if (!sh.tb && e.target.closest("[data-path-open], [data-moto-open], [data-arc-open]")) return; // гру з теорії відкриває її власний код
      if (e.stopImmediatePropagation) e.stopImmediatePropagation(); // решта обробників сайту на сторінці показу не потрібна
      const b = e.target.closest("[data-sh]");
      if (sh.list && !b) { const x = e.target.closest("summary"), y = x && x.parentNode; if (y && y.dataset.ds && y.dataset.was === undefined) host.uiSet(y.dataset.ds, !y.open); return; } // розгорнуті розділи пам’ятаємо
      if (!b) { if (tool() === "erase") eraseAt(e); else pick(e.target.closest(".pick [data-pick]")); return; }
      const d = b.dataset, a = d.sh;
      if (a === "src") return go({ src: d.v, id: "" }); // лише вкладка списку; тему ще не вибрано
      if (a === "open") { listY = window.scrollY; mapOn = false; return go({ id: d.id, view: d.v, n: 0, part: 0, rev: false, list: false }); }
      if (a === "list") { go({ list: true }); window.scrollTo(0, listY); return; }
      if (a === "part") return go({ part: Number(d.n), all: false });
      if (a === "all") return go({ all: !sh.all, part: 0 });
      if (a === "map") { mapOn = !mapOn; refreshNav(); return; }
      if (a === "go") return go({ n: Number(d.n), rev: false });
      if (a === "exit") { history.replaceState(null, "", location.pathname + location.search); host.leave(); return; }
      if (a === "view") return d.v === sh.view ? undefined : go({ view: d.v, n: 0, rev: false });
      if (a === "step") { const n = countOf(sh); return go({ n: Math.max(0, Math.min((n || 1) - 1, sh.n + Number(d.d))), rev: false }); }
      if (a === "rev") return go({ rev: !sh.rev }, true);
      if (a === "board") { sh.tb = !sh.tb; save(); paintBoard(); const f = document.querySelector(sh.tb ? ".bd-x" : ".bd-open"); if (f) f.focus({ preventScroll: true }); return; }
      if (a === "tool") { sh.tool = d.t; save(); paintBoard(); return; }
      if (a === "color") { sh.color = d.c; save(); paintBoard(); return; }
      if (a === "undo") {
        const nt = notes(), lm = nt.mk.length ? nt.mk[nt.mk.length - 1].t : -1, li = nt.ink.length ? nt.ink[nt.ink.length - 1].t : -1;
        if (lm < 0 && li < 0) return;
        if (lm >= li) { nt.mk.pop(); save(); mountDoc(); }
        else { nt.ink.pop(); save(); drawInk(document.getElementById("sd-ink"), document.getElementById("sd-wrap"), nt.ink); }
        if (sh.mode === "show") pushSoon(); return;
      }
      if (a === "clear") { sh.notes[slideKey(sh)] = { mk: [], ink: [] }; save(); mountDoc(); if (sh.mode === "show") pushSoon(); return; }
      if (a === "mode") { sh.mode = d.m; save(); render(); lastErr = ""; push(); return; }
    }
    function pick(b) {
      const p = b && pendOf(); if (!p) return;
      if (!(sh.src === "t" ? host.trainerInput(b, p) : host.Z.input(b, p))) return;
      const all = [...document.querySelectorAll("#sd-doc [data-pick]")], i = all.indexOf(b), f = document.activeElement === b;
      mountDoc();
      if (f) { const x = document.querySelectorAll("#sd-doc [data-pick]")[i]; if (x) x.focus({ preventScroll: true }); }
    }
    function onChange(e) {
      if (host.ui.view !== "show") return;
      const el = e.target;
      if (el.id === "sh-n") { const n = countOf(sh), v = Math.round(Number(el.value)) - 1; if (v >= 0 && (!n || v < n)) go({ n: v, rev: false }); else el.value = sh.n + 1; return; }
      if (el.id === "sh-to") { sh.to = el.value; save(); statusPaint(); if (sh.mode !== "off") push(); return; }
      if (el.id === "sh-msg") { sh.msg = el.value.trim(); save(); if (sh.mode !== "off") push(); }
    }
    /* Виділили текст на слайді — ставимо позначку вибраним інструментом. */
    function onSelectEnd() {
      if (host.ui.view !== "show" || sh.list || !TEXT_TOOL(tool())) return;
      setTimeout(() => {
        const sel = window.getSelection(), doc = document.getElementById("sd-doc");
        if (!sel || sel.isCollapsed || !doc || mounted !== slideKey(sh)) return;
        const r = sel.getRangeAt(0);
        if (!doc.contains(r.startContainer) || !doc.contains(r.endContainer)) return;
        const s = textPos(doc, r.startContainer, r.startOffset), en = textPos(doc, r.endContainer, r.endOffset);
        sel.removeAllRanges();
        if (en - s < 1 || !r.toString().trim()) return;
        if (en > limOf(doc)) return host.toast("Тут зручніше підкреслити пером.");
        addNote("mk", { s, e: en, k: sh.tool, c: sh.color });
      }, 0);
    }
    const TEXT_TOOL = t => t && (t.startsWith("u-") || t === "hl" || t === "st");
    function eraseAt(e) {
      const wrap = document.getElementById("sd-wrap"); if (!wrap || !wrap.contains(e.target)) return;
      const r = wrap.getBoundingClientRect(), k = 1000 / r.width, x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k, tol = 14 * k;
      const nt = notes();
      const hit = nt.ink.findIndex(st => {
        if (st.k === "box") { const [a, b, c, d] = boxOf(st.p), t = tol + st.w / 2; return x > a - t && x < c + t && y > b - t && y < d + t && !(x > a + t && x < c - t && y > b + t && y < d - t); }
        for (let i = 0; i < st.p.length; i += 2) if (Math.hypot(st.p[i] - x, st.p[i + 1] - y) < tol + st.w / 2) return true; return false; });
      if (hit >= 0) { nt.ink.splice(hit, 1); save(); drawInk(document.getElementById("sd-ink"), wrap, nt.ink); if (sh.mode === "show") pushSoon(); return; }
      const m = e.target.closest(".mk[data-mi]");
      if (m) { nt.mk.splice(Number(m.dataset.mi), 1); save(); mountDoc(); if (sh.mode === "show") pushSoon(); }
    }
    /* Малювання пером. */
    function penDown(e) {
      if (host.ui.view !== "show" || sh.list || !DRAWS(tool()) || e.button > 0 || e.target.closest("button, input, label")) return;
      /* Мишею чи стилусом можна почати й на полях поруч зі слайдом, інакше замість рамки виділявся б текст. */
      if (e.target.id !== "sd-ink" && (e.pointerType === "touch" || !e.target.closest(".sh-main"))) return;
      e.preventDefault();
      const cv = document.getElementById("sd-ink"), wrap = cv.parentNode, r = wrap.getBoundingClientRect(), k = 1000 / r.width;
      liveStroke = { k: sh.tool, c: sh.color, w: Math.round((sh.tool === "mkr" ? 18 : sh.tool === "box" ? 3 : 3.5) * k * 10) / 10, p: [] };
      const st = liveStroke, p = st.p, isBox = st.k === "box";
      const add = ev => {
        const x = Math.round((ev.clientX - r.left) * k), y = Math.round((ev.clientY - r.top) * k);
        if (isBox) { const m = Math.round(12 * k), bx = Math.max(-m, Math.min(1000 + m, x)), by = Math.max(-m, Math.min(Math.round(r.height * k) + m, y)); if (p.length) { p[2] = bx; p[3] = by; } else p.push(bx, by, bx, by); return; }
        if (p.length && Math.hypot(p[p.length - 2] - x, p[p.length - 1] - y) < 2.5 * k) return;
        p.push(x, y);
      };
      add(e);
      const el = inkPath(cv, st); let raf = 0;
      const paint = () => { raf = 0; el.setAttribute("d", inkD(st)); };
      try { cv.setPointerCapture(e.pointerId); } catch (er) {}
      /* Між кадрами миша чи стилус дають кілька точок — беремо всі, а малюємо раз на кадр. */
      const move = ev => { if (ev.pointerId !== e.pointerId) return; const c = ev.getCoalescedEvents ? ev.getCoalescedEvents() : []; (c.length ? c : [ev]).forEach(add); if (!raf) raf = requestAnimationFrame(paint); };
      const up = ev => {
        if (ev.pointerId !== e.pointerId) return;
        cv.removeEventListener("pointermove", move); cv.removeEventListener("pointerup", up); cv.removeEventListener("pointercancel", up);
        if (raf) cancelAnimationFrame(raf); paint(); if (liveStroke === st) liveStroke = null;
        if (isBox && Math.abs(p[2] - p[0]) < 10 * k && Math.abs(p[3] - p[1]) < 10 * k) { el.remove(); return; } // випадковий дотик
        addNote("ink", st);
      };
      cv.addEventListener("pointermove", move); cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
    }
    function onKey(e) {
      if (host.ui.view !== "show" || sh.list || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName || "")) return;
      if ((e.key === "Enter" || e.key === " ") && e.target.closest && e.target.closest(".pick [data-pick]")) { e.preventDefault(); return pick(e.target.closest("[data-pick]")); }
      if (isTask(sh) && (e.key === "ArrowRight" || e.key === "ArrowLeft")) { const n = countOf(sh), v = sh.n + (e.key === "ArrowRight" ? 1 : -1); if (v >= 0 && (!n || v < n)) go({ n: v, rev: false }); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); onClick({ target: { closest: () => ({ dataset: { sh: "undo" } }) } }); }
    }
    let scrollTimer = null;
    function onScroll() { if (host.ui.view !== "show" || sh.mode !== "show") return; clearTimeout(scrollTimer); scrollTimer = setTimeout(() => pushSoon(0), 500); }
    let resizeTimer = null;
    function onResize() {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { if (host.ui.view === "show") { if (sh.list) return; mountDoc(); if (sh.mode === "show") pushSoon(); } else if (ov.el) paintStudent(); }, 200);
    }

    /* ═════════ Учень: пауза й показ поверх сайту ═════════ */
    const ov = { v: "", st: null, el: null, timer: null, busy: false, fy: -1, shown: false };
    async function poll() {
      if (!LIVE) return;
      clearTimeout(ov.timer); ov.timer = null;
      if (!API || host.ui.view === "show" || !host.loggedIn() || host.me().open) return schedule(20000);
      if (document.hidden) return; // повернення на сторінку знову запускає перевірку
      if (ov.busy) return; ov.busy = true;
      let d = null;
      try {
        const s = host.me(), r = await fetch(API, { method: "POST", credentials: "omit", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "class_state", key: host.currentKey(), token: window.MG_SB && s ? s.token : undefined, cls: s && s.cls || "", v: ov.v }) });
        d = JSON.parse(await r.text());
      } catch (e) { d = null; }
      ov.busy = false;
      if (d && d.ok) {
        if (!d.same) { ov.v = d.v; ov.st = d; ov.fy = -1; paintStudent(); }
        schedule(d.nx || 8000);
      } else schedule(d && d.error === "unknown" ? 600000 : 15000); // старий Code.gs не знає class_state — не смикаємо сервер
    }
    function schedule(ms) { clearTimeout(ov.timer); ov.timer = setTimeout(poll, ms); }
    function paintStudent() {
      const st = ov.st, on = st && (st.mode === "pause" || st.mode === "show") && host.ui.view !== "show" && !host.exempt();
      if (!on) {
        if (ov.el) { ov.el.remove(); ov.el = null; document.documentElement.classList.remove("cls-lock"); }
        if (ov.shown && (!st || st.mode === "off")) { ov.shown = false; host.toast("Учитель відновив роботу — можна продовжувати."); }
        return;
      }
      ov.shown = true;
      if (!ov.el) { ov.el = document.createElement("div"); ov.el.className = "cls-ov"; ov.el.setAttribute("role", "dialog"); ov.el.setAttribute("aria-modal", "true"); document.body.appendChild(ov.el); document.documentElement.classList.add("cls-lock"); }
      ov.el.setAttribute("aria-label", st.mode === "pause" ? "Учитель зупинив роботу" : "Учитель показує слайд");
      if (st.mode === "pause") {
        ov.el.innerHTML = `<div class="cls-body"><div class="cls-pause"><div class="cls-ic" aria-hidden="true">⏸</div><h2>Учитель зупинив роботу</h2>
          ${st.msg ? `<p class="cls-msg">${esc(st.msg)}</p>` : ""}<p class="muted">Подивіться на вчителя або на дошку. Ваші відповіді збережено — продовжите, щойно вчитель відновить роботу.</p></div></div>`;
        return;
      }
      const s = st.show || {}, w = Number(s.w) || 860;
      const keepY = ov.el.querySelector(".cls-body") ? ov.el.querySelector(".cls-body").scrollTop : 0;
      ov.el.innerHTML = `<div class="cls-bar"><span>Учитель показує: ${esc(titleOf(s))}${isTask(s) ? " · завдання " + (s.n + 1) : ""}</span>${st.msg ? `<span class="cls-msg">${esc(st.msg)}</span>` : ""}<span class="hint cls-note" hidden></span></div>
        <div class="cls-body"><div class="sd-fit"><div class="sd-wrap" id="cls-wrap"><div class="show-doc" id="cls-doc"></div><svg class="sd-ink" id="cls-ink" aria-hidden="true"></svg></div></div></div>`;
      const body = ov.el.querySelector(".cls-body"), fit = ov.el.querySelector(".sd-fit"), wrap = ov.el.querySelector("#cls-wrap"), doc = ov.el.querySelector("#cls-doc"), cv = ov.el.querySelector("#cls-ink");
      const v0 = ov.v, x = docHtml(s, () => { if (ov.v === v0 && ov.el) paintStudent(); });
      if (!zIdx.d && s.src === "z") zIndex(() => { if (ov.v === v0 && ov.el) paintStudent(); });
      if (!nIdx.d && s.src === "n") nIndex(() => { if (ov.v === v0 && ov.el) paintStudent(); });
      doc.innerHTML = x.html; freeze(doc);
      if (x.ok) applyMarks(doc, st.mk || []);
      /* Точна копія слайда вчителя (та сама ширина, за потреби зменшена), щоб малюнки стояли на місці.
         На вузькому екрані текст перебудовуємо під ширину: підкреслення лишаються, малюнки видно лише на екрані в класі. */
      const avail = body.clientWidth - 32, exact = avail >= w * 0.7, sc = exact ? Math.min(1, avail / w) : 1;
      wrap.style.width = exact ? w + "px" : "100%";
      wrap.style.maxWidth = exact ? "none" : "";
      wrap.style.transform = sc < 1 ? `scale(${sc})` : "";
      fit.style.height = sc < 1 ? Math.ceil(wrap.offsetHeight * sc) + "px" : "";
      fit.style.width = exact ? Math.ceil(w * sc) + "px" : "";
      if (exact && x.ok) drawInk(cv, wrap, st.ink || []); else drawInk(cv, wrap, []);
      const note = ov.el.querySelector(".cls-note");
      if (!exact && (st.ink || []).length) { note.hidden = false; note.textContent = "Учитель малює на слайді — ці лінії видно на екрані в класі."; }
      const fy = Number(s.fy) || 0;
      if (fy !== ov.fy) { ov.fy = fy; body.scrollTop = fit.offsetTop + fy * wrap.offsetHeight * sc - 8; } else body.scrollTop = keepY;
    }

    /* ───── Підключення ───── */
    host.app.addEventListener("click", onClick);
    host.app.addEventListener("change", onChange);
    host.app.addEventListener("pointerdown", penDown);
    document.addEventListener("pointerup", onSelectEnd);
    document.addEventListener("keyup", e => { if (e.key && e.key.startsWith("Shift")) onSelectEnd(); });
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) poll(); });
    window.addEventListener("storage", e => { if (e.key === ALS && host.ui.view === "show") { synced = false; render(); } });

    return {
      render,
      start: () => { if (LIVE && API) setTimeout(poll, 1500); },
      /* Після кожного перемальовування сайту: показати чи сховати паузу (наприклад, учень почав моніторингову роботу). */
      after: () => { if (ov.st) paintStudent(); },
      canSelectWord: () => host.ui.view !== "show"
    };
  };
})();
