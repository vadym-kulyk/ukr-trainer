/* «Тренування винятків»: 20 завдань щоразу з нового випадкового набору винятків з усіх тем правопису (data-exc.js).
   Важить лише точність: підсумок — відсоток правильних відповідей у наборі, а не кількість виконаних завдань.
   Стан: s.plus.th.x_exc = { v: № набору, seed, m: { ключ: "1"|"0" }, ch: { ключ: відповідь }, h: [[час, правильно, усього], …], prev: [id слів] }.
   Показник точності для вчителя й батьків — s.plus.th.x_exca = { v: час останнього набору, m: { "<набір>.<№>": "1"|"0" } }:
   відповіді останніх WIN завершених наборів (будуємо з h). Сервер (plusSummary_) уже рахує th[id] = [відповіді, правильні],
   тож у панелі це точність за останні WIN наборів; Code.gs змінювати не треба. */
(function () {
  "use strict";
  window.MGExc = function (host) {
    const { esc, E } = host;
    const N = 20, SID = "x_exc", ACC = "x_exca", WIN = 5, NAME = "Тренування винятків";
    const D = window.EXC || { groups: [], items: [] };
    const GT = {}; D.groups.forEach(g => { GT[g.id] = g; });
    const topicTitle = id => { const t = host.T.find(x => x.id === id); return t ? t.title : ""; };
    let cur = 0, pend = null, pendKey = null, cache = null;

    function st() {
      const s = host.me(); if (!s) return null;
      s.plus = s.plus || {}; s.plus.th = s.plus.th || {};
      let x = s.plus.th[SID];
      if (!x || !x.seed) x = s.plus.th[SID] = Object.assign({ v: 1, m: {}, ch: {}, h: [], prev: [] }, x || {}, { seed: newSeed() });
      x.m = x.m || {}; x.ch = x.ch || {}; x.h = x.h || []; x.prev = x.prev || [];
      if (x.h.length && !s.plus.th[ACC]) syncAcc(s, x);
      return x;
    }
    /* Показник точності: відповіді останніх WIN завершених наборів. Новий v (час набору) заміняє на сервері старий запис цілком. */
    function syncAcc(s, x) {
      const last = x.h.slice(-WIN), m = {};
      last.forEach(h => { for (let i = 0; i < h[2]; i++) m[h[0].toString(36) + "." + i] = i < h[1] ? "1" : "0"; });
      s.plus.th[ACC] = { v: last.length ? last[last.length - 1][0] : 0, m };
    }
    const newSeed = () => Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);

    /* ── Набір із 20 завдань: різні теми по колу, без слів попереднього набору ── */
    const form = (it, w) => esc(w) + (it.h ? ' <small class="xc-h">(' + esc(it.h) + ")</small>" : "");
    const why = it => "<b>" + esc(it.ok) + "</b> — " + esc(it.n.replace(/\.$/, "")) + ".";
    function build(x) {
      if (cache && cache.k === x.seed) return cache.list;
      const r = E.rngFrom("exc:" + x.seed), prev = new Set(x.prev);
      const byG = {};
      E.shuffle(r, D.items).forEach(it => { (byG[it.g] = byG[it.g] || []).push(it); });
      Object.keys(byG).forEach(g => { byG[g].sort((a, b) => prev.has(a.id) - prev.has(b.id)); });
      const pick = [];
      for (let round = 0; pick.length < N && round < 30; round++) {
        for (const g of E.shuffle(r, Object.keys(byG))) { const it = byG[g][round]; if (it) pick.push(it); if (pick.length >= N) break; }
      }
      const rest = D.items.filter(it => !pick.includes(it));
      const types = ["choose", "choose", "tf", "hunt", "right", "choose", "tf", "hunt"];
      const list = E.shuffle(r, pick).map((it, i) => {
        const type = types[Math.floor(r() * types.length)];
        let t;
        if (type === "tf") {
          const ok = r() < 0.5, w = ok ? it.ok : it.bad[Math.floor(r() * it.bad.length)];
          t = { t: "one", q: "Чи правильно написано?", big: form(it, w), opts: ["Правильно", "З помилкою"], a: ok ? 0 : 1, note: why(it) };
        } else if (type === "hunt" || type === "right") {
          const others = E.shuffle(r, rest.filter(o => o.g !== it.g)).slice(0, 3), four = E.shuffle(r, [it].concat(others));
          const k = four.indexOf(it), bad = o => o.bad[Math.floor(r() * o.bad.length)];
          /* «Знайдіть помилку»: неправильне лише слово-виняток; «Укажіть правильний»: правильне лише воно. */
          const opts = four.map((o, j) => form(o, (j === k) === (type === "right") ? o.ok : bad(o)));
          t = { t: "one", q: type === "hunt" ? "У якому варіанті допущено помилку?" : "Укажіть варіант, написаний правильно.", opts, a: k,
            note: four.map(why).join(" ") };
        } else {
          const opts = E.shuffle(r, [it.ok].concat(it.bad));
          t = { t: "one", q: "Як правильно?", big: it.h ? esc(it.h) : "", opts: opts.map(esc), a: opts.indexOf(it.ok), note: why(it) };
        }
        /* У завданнях із чотирма словами з різних тем назва теми лише заплутала б. */
        return Object.assign(t, { key: "e" + i + it.id, n: i, item: it, src: t.opts.length === 4 ? "Винятки з різних тем" : GT[it.g] ? GT[it.g].title : "" });
      });
      cache = { k: x.seed, list };
      return list;
    }
    function score(x, list) { let a = 0, ok = 0; list.forEach(t => { if (x.m[t.key]) { a++; if (x.m[t.key] === "1") ok++; } }); return { a, ok }; }
    const pctOf = (ok, n) => n ? Math.round(ok / n * 100) : 0;

    /* ── Вигляд ── */
    function historyHtml(x) {
      if (!x.h.length) return "";
      const last = x.h.slice(-10), w = x.h.slice(-WIN), best = Math.max(...x.h.map(h => pctOf(h[1], h[2])));
      const avg = pctOf(w.reduce((s, h) => s + h[1], 0), w.reduce((s, h) => s + h[2], 0));
      return `<div class="xc-hist"><div class="overall-top"><span>Точність за ${w.length === 1 ? "перший набір" : "останні " + w.length + " набор" + (w.length < 5 ? "и" : "ів")}: <b class="mono">${avg}%</b></span><span>Найкраща: <b class="mono">${best}%</b> · наборів: <b class="mono">${x.cnt || x.h.length}</b></span></div>
        <div class="xc-bars" role="img" aria-label="Точність в останніх наборах: ${last.map(h => pctOf(h[1], h[2]) + "%").join(", ")}">${last.map(h => { const p = pctOf(h[1], h[2]); return `<span title="${new Date(h[0]).toLocaleDateString("uk-UA")}: ${p}%"><i style="height:${Math.max(4, p)}%" class="${p >= 90 ? "hi" : p >= 70 ? "mid" : "lo"}"></i><em class="mono">${p}</em></span>`; }).join("")}</div></div>`;
    }
    function pageHtml() {
      if (!host.loggedIn()) return host.gateHtml();
      const x = st(), list = build(x), sc = score(x, list);
      let h = `<section class="section xc"><div class="section-h"><h2>${NAME}</h2></div>
        <p class="hint" style="margin:0 0 12px">Слова, які не підкоряються загальному правилу, з усіх тем правопису (${D.items.length} випадків). Щоразу — 20 нових завдань. Важить лише <b>точність</b>: не поспішайте, думайте над кожним словом.</p>
        ${historyHtml(x)}`;
      const done = sc.a >= list.length;
      if (done && !pendKey) {
        const p = pctOf(sc.ok, list.length), wrong = list.filter(t => x.m[t.key] === "0");
        h += `<div class="done-card"><h3 style="font-size:18px">Точність: ${p}% <span class="hint">(${sc.ok} з ${list.length})</span></h3>
          <p style="margin:0">${p === 100 ? "Бездоганно! Усі винятки знаєте." : p >= 90 ? "Дуже добре. Перегляньте помилки нижче." : "Повторіть винятки, у яких помилилися, і спробуйте новий набір."}</p>
          ${wrong.length ? `<ul class="xc-wrong">${wrong.map(t => `<li>${why(t.item)} <button class="btn small ghost" data-theory="${t.item.t}">Теорія: ${esc(topicTitle(t.item.t))}</button></li>`).join("")}</ul>` : ""}
          <div class="task-nav"><button class="btn primary" data-xc="new">Нові 20 завдань</button></div></div>`;
        return h + "</section>";
      }
      if (cur >= list.length) cur = 0;
      if (sc.a) h += `<p class="hint xc-now">У цьому наборі: точність <b class="mono">${pctOf(sc.ok, sc.a)}%</b> (${sc.ok} з ${sc.a})</p>`;
      h += card(list, cur, x);
      h += `<div class="foot-acts"><button class="btn small ghost" data-xc="new">Новий набір</button></div>`;
      return h + "</section>";
    }
    function card(list, i, x) {
      const task = list[i], done = !!x.m[task.key], resp = done ? x.ch[task.key] : undefined;
      if (!pend || pend.key !== task.key) { pend = host.trainerNewPend(task, "exc"); pend.key = task.key; if (!done) pend.f = host.focusMark(); }
      let h = `<article class="task" aria-live="polite"><div class="task-head"><span class="mono">Завдання ${i + 1} / ${list.length}</span><span class="kind">${esc(task.src)}</span></div>
        <h3 class="task-q">${task.q}</h3>${task.big ? `<div class="big">${task.big}</div>` : ""}`;
      h += host.trainerBody(task, done, resp, pend);
      if (done) {
        const ok = x.m[task.key] === "1";
        h += `<div class="fb ${ok ? "good" : "bad"}"><span class="verdict">${ok ? "Правильно!" : "Помилка"}</span>${!ok ? host.correctHtml(task) : ""}<span>${task.note}</span>
          <span><button class="btn small ghost" data-theory="${task.item.t}">Теорія: ${esc(topicTitle(task.item.t))}</button></span></div>`;
      }
      const can = !done && host.trainerReady(task, pend);
      h += `<div class="task-nav">`;
      h += done ? `<button class="btn primary grow" data-xc="next">${list.some(t => !x.m[t.key]) ? "Далі →" : "Підсумок"}</button>` : `<button class="btn primary grow" data-xc="check" ${can ? "" : "disabled"}>Перевірити</button>`;
      return h + `</div></article>`;
    }

    /* ── Події ── */
    function onClick(b) {
      if (!(host.ui.view === "home" && host.home() === "exc")) return false;
      const x = st(); if (!x) return false;
      const d = b.dataset, list = build(x), task = list[cur];
      if (d.xc === undefined) {
        if (!pend || !task || x.m[task.key]) return false;
        if (host.trainerInput(b, pend)) { host.render(); return true; }
        return false;
      }
      if (d.xc === "check") {
        if (!task || x.m[task.key]) return true;
        const resp = host.trainerResp(task, pend), ok = E.check(task, resp), fo = host.focusSince(pend && pend.f);
        x.m[task.key] = ok ? "1" : "0"; x.ch[task.key] = resp; pendKey = task.key;
        const sc = score(x, list);
        if (sc.a >= list.length) { x.cnt = (x.cnt || x.h.length) + 1; x.h.push([Date.now(), sc.ok, list.length]); if (x.h.length > 30) x.h = x.h.slice(-30); syncAcc(host.me(), x); }
        const me = host.me();
        (me.queue = me.queue || []).push({ id: host.currentKey() + "|exc|" + x.v + "|" + task.key + "|" + Date.now(), topic: task.item.t, att: x.v, n: task.n + 1, type: "th", ok, at: Date.now(),
          q: NAME + ". " + host.plain(task.q) + (task.big ? " — " + host.plain(task.big) : ""), ans: host.answerText(task, resp), right: host.rightText(task), sec: fo.sec, away: fo.away, ex: fo.ex });
        host.saveLocal(); host.scheduleSync(); host.render(); return true;
      }
      if (d.xc === "next") {
        pendKey = null; pend = null;
        const nx = list.findIndex((t, k) => k > cur && !x.m[t.key]), first = list.findIndex(t => !x.m[t.key]);
        cur = nx >= 0 ? nx : first >= 0 ? first : cur;
        host.render(); host.scrollTask(); return true;
      }
      if (d.xc === "new") {
        const sc = score(x, list);
        if (sc.a && sc.a < list.length && !confirm("Почати новий набір? Незавершений набір не враховуватиметься в точності.")) return true;
        x.prev = list.map(t => t.item.id); x.v = (x.v || 1) + 1; x.seed = newSeed(); x.m = {}; x.ch = {};
        cur = 0; pend = null; pendKey = null; host.saveLocal(); host.scheduleSync(); host.render(); window.scrollTo(0, 0); return true;
      }
      return false;
    }
    function leave() { pendKey = null; pend = null; }
    return { pageHtml, onClick, leave, list: () => { const x = st(); return x ? build(x) : []; } };
  };
})();
