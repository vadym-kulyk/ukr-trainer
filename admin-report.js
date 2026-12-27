/* «Звіт для батьків» у панелі вчителя: яскрава сторінка на весь екран про одну дитину (#report/<ключ>) і друк для всього класу (#reports/<клас>).
   Сам вигляд — у report-view.js; тут лише збираємо дані учня й керування (хто, які розділи показувати, слово вчителя). */
(function () {
  "use strict";
  window.MGAdminReport = function (h) {
    const { esc, T, SECS, N } = h, OPT = "mg-report-opt-v1", NOTES = "mg-report-notes-v1";
    const load = (k, d) => { try { return Object.assign({}, d, JSON.parse(localStorage.getItem(k) || "{}")); } catch (e) { return Object.assign({}, d); } };
    const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
    const opt = load(OPT, { cmp: true, focus: true, topics: true, ex: true }), notes = load(NOTES, {});
    const PARTS = [["cmp", "Порівняння з класом"], ["focus", "Уважність"], ["topics", "Усі теми"], ["ex", "Приклади помилок"]];
    const byName = (a, b) => a.name.localeCompare(b.name, "uk");
    const mates = cls => h.all().filter(s => s.cls === cls).sort(byName);

    /* Середнє класу показуємо, лише коли є з ким порівнювати: щонайменше 5 учнів із 20 відповідями. */
    function compare(list) {
      const secAcc = s => { const t = T.filter(x => x.sec === s.id), v = list.map(p => { let a = 0, c = 0; t.forEach(x => { const z = p.tt[x.id]; if (z) { a += z.a; c += z.c; } }); return a >= 20 ? c / a : null; }).filter(x => x != null); return v.length >= 5 ? v.reduce((a, b) => a + b, 0) / v.length : null; };
      const sec = {}; SECS.forEach(s => { const v = secAcc(s); if (v != null) sec[s.id] = v; });
      return Object.keys(sec).length ? { sec } : null;
    }
    function examples(s) {
      return T.map(t => ({ t, x: s.tt[t.id] })).filter(r => r.x && r.x.a >= 10 && r.x.c / r.x.a < .8).sort((a, b) => a.x.c / a.x.a - b.x.c / b.x.a).slice(0, 4).map(r => {
        const tasks = h.trainerTasks(r.t.id), idx = []; for (let i = N - 1; i >= 0 && idx.length < 3; i--) if (r.x.r[i] === "0") idx.push(i);
        return { title: r.t.title, items: idx.reverse().map(i => `<small>Завдання ${i + 1}</small>${h.trainerTaskHtml(tasks[i])}`) };
      }).filter(x => x.items.length);
    }
    function data(s, list) {
      const D = h.D(), tp = (s.act && s.act.tp) || {}, nt = h.nmtTests(), last = id => { const k = Object.keys(tp[id] || {}).sort().pop(); return k ? new Date(k + "T12:00:00").getTime() : 0; };
      const res = D.tresults || [], tst = D.tests || [], cls = new Set(list.map(x => x.key));
      return { now: D.now, name: s.name, cls: s.cls, secs: SECS,
        topics: T.map(t => { const x = s.tt[t.id] || { a: 0, c: 0 }; return { id: t.id, title: t.title, sec: t.sec, a: x.a, c: x.c, r: x.a ? x.r : "", att: Number(x.att) || 1, last: last(t.id) }; }),
        zno: { a: s.zn.a, c: s.zn.c, total: (h.znoUnique && h.znoUnique()) || (D.meta && D.meta.znoUnique), topics: h.znoTopics().map(t => Object.assign({ title: t.title, n: t.n }, s.zt[t.id] || { a: 0, c: 0 })) },
        nmt: { sims: s.nm.sims, tests: s.nm.tests, best: s.nm.best, total: nt.length, rows: nt.concat(h.nmtArch()).filter(t => (s.nmt || {})[t.id]).map(t => Object.assign({ title: t.title }, s.nmt[t.id])) },
        fix: s.fx, act: s.act, plus: s.plus || {}, note: notes[s.key] || "",
        tests: res.filter(r => r.key === s.key && r.done).map(r => { const t = tst.find(z => z.id === r.id), o = res.filter(z => z.id === r.id && z.done && cls.has(z.key));
          return { title: t ? t.title : "Моніторингова робота", done: r.done, score: r.score, max: r.max, grade: r.grade, mins: r.started ? Math.round((r.done - r.started) / 60000) : 0, avg: opt.cmp && o.length >= 5 ? o.reduce((a, z) => a + z.grade, 0) / o.length : null }; }),
        assign: D.assign.filter(a => h.addressed(a.code, s)).sort((a, b) => b.at - a.at).slice(0, 12).map(a => ({ title: a.title, due: a.due, p: h.itemsProgress(s, a.items) })),
        focus: opt.focus ? s.fo : null, cmp: opt.cmp ? compare(list) : null, examples: opt.ex ? examples(s) : null };
    }
    const bar = body => `<div class="rpb noprint">${body}</div>`;
    const parts = () => `<div class="rpb-p" role="group" aria-label="Що показувати у звіті">${PARTS.map(([k, t]) => `<label class="check"><input type="checkbox" data-rpopt="${k}" ${opt[k] ? "checked" : ""}> ${t}</label>`).join("")}</div>`;

    function page(key) {
      const s = h.all().find(x => x.key === key);
      if (!s) return `<main class="wrap"><div class="card"><p>Учня не знайдено.</p><a href="#students">← До списку учнів</a></div></main>`;
      const list = mates(s.cls), i = list.findIndex(x => x.key === key), go = (x, t, l) => x ? `<a class="btn sm" href="#report/${encodeURIComponent(x.key)}" aria-label="${l}">${t}</a>` : `<span class="btn sm" aria-disabled="true" style="opacity:.35">${t}</span>`;
      const note = notes[key] || "";
      return `<main class="rp-wrap">${bar(`<a class="btn sm" href="#student/${encodeURIComponent(key)}">← Панель</a>${go(list[i - 1], "‹", "Попередній учень")}${go(list[i + 1], "›", "Наступний учень")}<span class="spacer"></span>${parts()}
        ${window.MGTheme ? MGTheme.btn() : ""}<button class="btn sm" data-rp-link="${esc(key)}">Посилання для батьків</button><button class="btn sm" data-rp-all="${esc(s.cls)}">Увесь клас ${esc(s.cls)}</button><button class="btn sm primary" data-act="print">Друк / PDF</button>`)}
        ${MGReport.html(data(s, list), { short: !opt.topics, noteHtml: `<section class="rp-s rp-note ${note ? "" : "noprint"}" id="rp-note"><header><h2>Слово вчителя</h2></header><textarea class="noprint" data-rpnote="${esc(key)}" maxlength="1500" rows="3" aria-label="Слово вчителя" placeholder="Напишіть кілька слів батькам. Текст потрапить у друк і збережеться лише на цьому пристрої.">${esc(note)}</textarea><p class="ponly">${esc(note)}</p></section>` })}</main>`;
    }
    function classPage(cls) {
      const list = mates(cls);
      if (!list.length) return `<main class="wrap"><div class="card"><p>У цьому класі немає учнів.</p><a href="#classes">← До класів</a></div></main>`;
      return `<main class="rp-wrap">${bar(`<a class="btn sm" href="#students">← Панель</a><b>Клас ${esc(cls)}: ${list.length} звітів. Кожен починається з нової сторінки.</b><span>Щоб надрукувати коротко, зніміть «Усі теми» і «Приклади помилок».</span><span class="spacer"></span>${parts()}<button class="btn sm primary" data-act="print">Друк / PDF</button>`)}${list.map(s => MGReport.html(data(s, list), { short: !opt.topics })).join("")}</main>`;
    }
    async function onClick(b) {
      const d = b.dataset;
      if (d.rpAll) { location.hash = "reports/" + encodeURIComponent(d.rpAll); return true; }
      if (d.rpLink) {
        b.disabled = true; const r = await h.api({ action: "admin_parent_link", key: d.rpLink }); b.disabled = false;
        if (!r || !r.ok) { h.toast("Не вдалося отримати посилання"); return true; }
        const url = new URL("parent.html?r=" + encodeURIComponent(r.t), location.href).href;
        try { await navigator.clipboard.writeText(url); h.toast("Посилання скопійовано"); } catch (e) { prompt("Скопіюйте посилання:", url); }
        return true;
      }
      return false;
    }
    document.addEventListener("change", e => { const k = e.target.dataset && e.target.dataset.rpopt; if (!k) return; opt[k] = e.target.checked; save(OPT, opt); h.rerender(); });
    document.addEventListener("input", e => {
      const k = e.target.dataset && e.target.dataset.rpnote; if (!k) return;
      const v = e.target.value.trim(), box = document.getElementById("rp-note"); if (v) notes[k] = v; else delete notes[k];
      save(NOTES, notes); box.classList.toggle("noprint", !v); box.querySelector(".ponly").textContent = v;
    });
    const css = document.createElement("style");
    css.textContent = `.rp-wrap { max-width: 1160px; margin: 0 auto; padding: 0 16px 40px; } .rpb { position: sticky; top: 0; z-index: 30; background: var(--bg); display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 12px 0; margin-bottom: 6px; } .rpb-p { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 14px; }
      .rp-note textarea { width: 100%; font: inherit; font-size: 17px; padding: 12px 14px; border-radius: 14px; border: 0; background: rgb(255 255 255 / .16); color: #fff; resize: vertical; } .rp-note textarea::placeholder { color: #dfe5ff; opacity: 1; } .rp-note textarea:focus-visible { outline: 3px solid #ffd447; } .ponly { display: none; } .rp + .rp { margin-top: 60px; }
      @media (max-width: 760px) { .rpb { position: static; } } @media print { .rp-wrap { max-width: none; padding: 0; } .rp .ponly { display: block; } .rp + .rp { margin-top: 0; } }`;
    document.head.appendChild(css);
    return { page, classPage, onClick };
  };
})();
