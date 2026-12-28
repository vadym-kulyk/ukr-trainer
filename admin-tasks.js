/* Адмін-панель: «Аналіз завдань» — де помиляється клас, чому, хто саме, і повідомлення учнів «Помилка в завданні».
   Статистика — з прогресу учнів вибраного класу; «хто що відповів» довантажуємо з журналу на вимогу (admin_task, Code.gs 23+). */
(function () {
  "use strict";
  window.MGAdminTasks = function (h) {
    const { esc, T, ui } = h;
    const st = { view: "all", open: "", shown: 60 };   // open: "t:aj_pos|12" (номер від 0)
    const cache = {};                                   // відповіді з журналу: ключ завдання → { rows } | "loading" | { err }
    const pct = v => Math.round(v * 100) + "%";
    const num = (k, a, b, c) => { const m = k % 10, n = k % 100; return k + " " + (m === 1 && n !== 11 ? a : m >= 2 && m <= 4 && (n < 12 || n > 14) ? b : c); };
    const openBugs = () => (h.D().bugs || []).filter(b => !b.state);
    const bugsOf = key => (h.D().bugs || []).filter(b => b.task === key);

    /* ── Відповідь учня на завдання: "1", "0" або null ── */
    function given(s, r) {
      if (r.src === "t") { const x = s.tt[r.tid], v = x && x.r[r.i]; return v === "1" || v === "0" ? v : null; }
      const raw = (s.zno || {})[r.tid]; if (!raw) return null;
      const t = h.znoTopics().find(x => x.id === r.tid), m = t && String(raw).match(new RegExp("(?:^|;)" + t.ids[r.i] + ":([01])(?:;|$)"));
      return m ? m[1] : null;
    }

    /* ── Висновок про завдання ──
       check — схоже, що щось не так із самим завданням; class — не зрозуміла більшість; same — однакова хибна відповідь; few — окремі учні. */
    function rows() {
      const strong = h.S().filter(s => s.tr.a >= 50 && s.tr.acc >= .85), ss = h.trainerTaskStats(strong), W = h.D().wrong || {};
      return h.hardRows().map(r => {
        const key = r.src + ":" + r.tid + "|" + r.i, w = W[r.tid + "|" + (r.i + 1)] || {}, ks = Object.keys(w).sort((a, b) => w[b] - w[a]);
        const sum = ks.reduce((a, k) => a + w[k], 0), top = ks[0] || "", share = sum ? w[top] / sum : 0;
        const s = r.src === "t" ? ss[r.tid][r.i] : { a: 0, w: 0 };
        const bugs = bugsOf(key).filter(b => !b.state).length;
        let kind = "few", why = "Помиляються окремі учні. Достатньо роботи над помилками.";
        if (sum >= 3 && share >= .6) { kind = "same"; why = "Більшість тих, хто помилився, дала ту саму відповідь: «" + top + "» (" + w[top] + " з " + sum + "). Схоже, правило зрозуміли неправильно — поясніть саме цю різницю."; }
        if (r.a >= 5 && r.e >= .5) { const t = kind === "same" ? " " + why : ""; kind = "class"; why = "Помилилося " + pct(r.e) + " тих, хто відповідав. Варто пояснити на уроці." + t; }
        if (s.a >= 3 && s.w / s.a >= .5) { kind = "check"; why = "Помиляються навіть сильні учні (" + s.w + " з " + s.a + "). Перевірте, чи однозначне завдання і чи правильна відповідь на сайті."; }
        else if (r.a >= 8 && r.e >= .85) { kind = "check"; why = "Майже ніхто не відповів правильно (" + pct(1 - r.e) + "). Перевірте, чи однозначне завдання і чи правильна відповідь на сайті."; }
        if (bugs) { kind = "check"; why = "Учні повідомили про помилку в цьому завданні. " + (why.startsWith("Помиляються окремі") ? "" : why); }
        return Object.assign(r, { key, kind, why, w4: ks.map(k => [k, w[k]]), sum, bugs });
      });
    }
    const KIND = { check: ["перевірте завдання", "red"], class: ["поясніть на уроці", "yellow"], same: ["однакова помилка", "yellow"], few: ["окремі учні", ""] };
    const VIEWS = [["all", "Усі"], ["teach", "Пояснити на уроці"], ["check", "Перевірити завдання"], ["bugs", "Повідомлення учнів"]];

    function taskHtml(src, tid, i) {
      if (src === "t") { const t = T.some(x => x.id === tid) && h.trainerTasks(tid)[i]; return t ? h.trainerTaskHtml(t) : '<p class="hint">Завдання не знайдено.</p>'; }
      const d = h.znoData(tid); return d ? h.znoTaskHtml(d.tasks[i] || {}) : '<p class="hint">Завантажую…</p>';
    }

    /* ── Розгорнуте завдання ── */
    function detail(r) {
      const list = h.S().map(s => [s, given(s, r)]), bad = list.filter(x => x[1] === "0").map(x => x[0]), ok = list.filter(x => x[1] === "1").map(x => x[0]);
      let o = `<div class="task-view"><p class="tk-why ${r.kind}">${esc(r.why)}</p>${taskHtml(r.src, r.tid, r.i)}`;
      if (r.w4.length) o += `<div class="small"><b>Хибні відповіді</b> <span class="muted">(усі класи, за весь час)</span></div><div class="tk-bars">${r.w4.map(([a, n]) => `<div><span>${esc(a)}</span><i style="--w:${Math.round(n / r.w4[0][1] * 100)}%"></i><b>${n}</b></div>`).join("")}</div>`;
      o += `<div class="small"><b>Помилилися (${bad.length}):</b> ${bad.length ? bad.map(h.nameLink).join(", ") : "—"}</div>`;
      if (ok.length) o += `<div class="small"><b>Відповіли правильно (${ok.length}):</b> ${ok.map(h.nameLink).join(", ")}</div>`;
      o += bugsOf(r.key).map(bugHtml).join("") + journal(r);
      return o + `<div class="row">${bad.length ? `<button class="btn sm" data-tk-msg="${esc(r.key)}">Написати тим, хто помилився</button>` : ""}<button class="btn sm" data-tk-who="${esc(r.key)}">Хто що відповів</button><a class="btn sm" href="#topic/${r.src}:${r.tid}">Тема →</a></div></div>`;
    }
    function journal(r) {
      const c = cache[r.key]; if (!c) return "";
      if (c === "loading") return '<p class="hint">Читаю журнал…</p>';
      if (c.err) return `<p class="err">${esc(c.err)}</p>`;
      const names = new Map(h.S().map(s => [s.name + " (" + s.cls + ")", s])), list = c.rows.filter(x => names.has(x[1]));
      return `<div><b class="small">Відповіді з журналу${ui.cls ? " · " + esc(ui.cls) : ""}</b>${h.table("tk-j", [
        { k: "n", t: "Учень", v: x => x[1], h: x => h.nameLink(names.get(x[1])) },
        { k: "d", t: "Коли", v: x => x[0], h: x => h.fmtDT(x[0]) },
        { k: "o", t: "Результат", v: x => x[4], h: x => `<span class="tag ${x[4] ? "green" : "red"}">${x[4] ? "правильно" : "помилка"}</span>` },
        { k: "a", t: "Відповідь", v: x => x[6], wrap: 1 },
        { k: "s", t: "Час, с", v: x => x[8], num: 1, h: x => x[8] == null ? "—" : x[8] },
        { k: "y", t: "Де", v: x => x[3] }], list, { sort: { k: "d", d: -1 }, empty: "У журналі немає відповідей на це завдання." })}${c.more ? '<p class="hint">Показано 400 останніх відповідей.</p>' : ""}</div>`;
    }

    /* ── Повідомлення «Помилка в завданні» ── */
    function bugHtml(b) {
      const s = h.D().students.find(x => x.key === b.key);
      return `<div class="tk-bug ${b.state ? "done" : ""}"><div class="row small"><span class="tag ${b.state ? "" : "red"}">${esc(b.state || "нове")}</span><b>${s ? h.nameLink(s) : esc(b.name)}</b><span class="muted">${esc(h.fmtDT(b.at))}</span></div>
        <div><b>${esc(b.why)}</b>${b.text ? ": " + esc(b.text) : ""}</div>${b.ans ? `<div class="small muted">Відповідь учня: ${esc(b.ans)}</div>` : ""}
        <div class="row">${b.state ? `<button class="btn sm" data-tk-state="${esc(b.id)}|">Повернути в нові</button>` : `<button class="btn sm" data-tk-state="${esc(b.id)}|виправлено">Виправлено</button><button class="btn sm" data-tk-state="${esc(b.id)}|помилки немає">Помилки немає</button>`}
        ${s && !ui.open ? `<button class="btn sm" data-tk-reply="${esc(b.id)}">Відповісти</button>` : ""}<button class="btn sm" data-tk-del="${esc(b.id)}">Видалити</button></div></div>`;
    }
    function bugsView() {
      if (!h.D().bugs) return '<div class="card"><p class="hint">Повідомлення учнів з’являться після оновлення Code.gs у таблиці (версія 23).</p></div>';
      const list = h.D().bugs.filter(b => !ui.cls || (h.D().students.find(s => s.key === b.key) || {}).cls === ui.cls);
      if (!list.length) return '<div class="card"><p class="empty">Повідомлень немає. Учень може надіслати його кнопкою «Помилка в завданні» під завданням.</p></div>';
      const g = new Map(); list.slice().sort((a, b) => !!a.state - !!b.state || b.at - a.at).forEach(b => { if (!g.has(b.task)) g.set(b.task, []); g.get(b.task).push(b); });
      return [...g].map(([key, bs]) => {
        const b = bs[0], m = key.match(/^([tz]):([^|]+)\|(\d+)$/);
        return `<div class="card"><h3>${esc(b.topic)} · №${b.n}</h3>${m ? `<div class="task-view">${taskHtml(m[1], m[2], Number(m[3]))}</div>` : `<div class="task-view"><div class="q">${esc(b.q)}</div><div class="small">Правильна відповідь на сайті: <b>${esc(b.right)}</b></div></div>`}${bs.map(bugHtml).join("")}</div>`;
      }).join("");
    }

    /* ── Сторінка ── */
    function page() {
      const opts = ['<option value="">усі теми</option>'].concat(T.map(t => `<option value="t:${t.id}" ${ui.taskTopic === "t:" + t.id ? "selected" : ""}>${esc(t.title)}</option>`), h.znoTopics().map(t => `<option value="z:${t.id}" ${ui.taskTopic === "z:" + t.id ? "selected" : ""}>ЗНО: ${esc(t.title)}</option>`));
      const all = rows(), teach = all.filter(r => r.kind === "class" || r.kind === "same"), check = all.filter(r => r.kind === "check"), nb = openBugs().length;
      const list = st.view === "teach" ? teach : st.view === "check" ? check : all;
      const cnt = { all: all.length, teach: teach.length, check: check.length, bugs: nb };
      let o = `<div class="stack"><div class="card"><h2>Аналіз завдань</h2><div class="seg">${VIEWS.map(([k, l]) => `<button class="${st.view === k ? "on" : ""}" data-tk-view="${k}">${l} <span class="muted">${cnt[k]}</span></button>`).join("")}</div>`;
      if (st.view !== "bugs") o += `<div class="row"><div class="seg">${[["all", "Усі"], ["t", "Тренажер"], ["z", "ЗНО"]].map(([k, l]) => `<button class="${ui.taskSrc === k ? "on" : ""}" data-tksrc="${k}">${l}</button>`).join("")}</div>
        <select class="input" id="tktopic" aria-label="Тема" style="width:auto;flex:1 1 180px">${opts.join("")}</select>
        <label class="row small"><span class="muted">мін. відповідей</span><select class="input" id="tkmin" style="width:auto">${[1, 2, 3, 5, 10, 20].map(n => `<option ${ui.taskMin === n ? "selected" : ""}>${n}</option>`).join("")}</select></label>
        <span class="spacer"></span><button class="btn sm" data-act="csv-tasks">⬇ CSV</button></div>
        <p class="hint">${{ all: "Завдання з помилками, найважчі вгорі. Натисніть рядок: висновок, правильна й хибні відповіді, хто помилився.", teach: "Помилилася щонайменше половина класу або більшість дала ту саму хибну відповідь.", check: "Помиляються навіть сильні учні, майже ніхто не відповів правильно або учні повідомили про помилку. Можливо, річ у самому завданні." }[st.view]}</p>`;
      o += "</div>";
      if (st.view === "bugs") return o + bugsView() + "</div>";
      const shown = list.slice(0, st.shown);
      if (!list.length) o += `<div class="card"><p class="empty">${all.length ? "Таких завдань немає." : "Ще замало відповідей (потрібно від " + ui.taskMin + " на завдання)."}</p></div>`;
      else o += `<div class="card"><div class="list">${shown.map(r => `<div class="item tk" data-tk="${esc(r.key)}"><button class="tk-row" data-tk-open="${esc(r.key)}" aria-expanded="${st.open === r.key}"><span class="tag red">${pct(r.e)}</span><span class="tk-t"><span>${esc(h.taskPreview(r))}</span><small>${esc(r.title)} · №${r.i + 1} · ${num(r.w, "помилка", "помилки", "помилок")} з ${num(r.a, "відповіді", "відповідей", "відповідей")}</small></span><span class="tag ${KIND[r.kind][1]}">${KIND[r.kind][0]}${r.bugs ? " · " + r.bugs : ""}</span></button>${st.open === r.key ? detail(r) : ""}</div>`).join("")}</div>
        ${list.length > st.shown ? `<div><button class="btn sm" data-tk-more="1">Показати ще (${list.length - st.shown})</button></div>` : ""}</div>`;
      return o + "</div>";
    }

    const again = () => h.rerender();
    const find = key => rows().find(r => r.key === key);
    async function who(key) {
      if (!(Number(h.D().v) >= 23)) { cache[key] = { err: "Потрібна версія 23 Code.gs у таблиці." }; again(); return; }
      const m = key.match(/^[tz]:([^|]+)\|(\d+)$/); if (!m) return;
      cache[key] = "loading"; again();
      const d = await h.api({ action: "admin_task", topic: m[1], n: key[0] === "z" ? h.znoOld(m[1], Number(m[2]) + 1) : Number(m[2]) + 1 });
      cache[key] = d && d.ok ? d : { err: "Не вдалося прочитати журнал. Спробуйте ще раз." }; again();
    }
    const reset = () => { for (const k in cache) delete cache[k]; st.open = ""; };
    async function onClick(b) {
      const d = b.dataset;
      if (d.tkView) { st.view = d.tkView; st.open = ""; st.shown = 60; again(); return true; }
      if (d.tkOpen) { st.open = st.open === d.tkOpen ? "" : d.tkOpen; again(); return true; }
      if (d.tkGo) { // з карти завдань теми
        Object.assign(st, { view: "all", open: d.tkGo, shown: 60 }); Object.assign(ui, { taskSrc: "all", taskTopic: d.tkGo.split("|")[0], taskMin: 1 });
        location.hash = "tasks"; setTimeout(() => { const el = document.querySelector('[data-tk="' + d.tkGo + '"]'); if (el) el.scrollIntoView({ block: "start" }); }, 120); return true;
      }
      if (d.tkMore) { st.shown += 60; again(); return true; }
      if (d.tkWho) { await who(d.tkWho); return true; }
      if (d.tkMsg) {
        const r = find(d.tkMsg); if (!r) return true;
        h.msgTo(h.S().filter(s => given(s, r) === "0").map(s => s.key), "Завдання №" + (r.i + 1) + " — " + r.title, "Подивися ще раз завдання №" + (r.i + 1) + " у темі «" + r.title + "». Прочитай пояснення до нього й виправ помилку в розділі «Мої помилки».");
        return true;
      }
      if (d.tkReply) {
        const x = h.D().bugs.find(z => z.id === d.tkReply); if (!x) return true;
        h.msgTo([x.key], "Завдання №" + x.n + " — " + x.topic, x.state === "виправлено" ? "Дякую, що помітили! Завдання виправлено." : x.state === "помилки немає" ? "Дякую за повідомлення. Завдання перевірено: помилки в ньому немає. Пояснення: " : "Дякую за повідомлення! ");
        return true;
      }
      if (d.tkState) {
        const [id, s] = d.tkState.split("|"), r = await h.api({ action: "admin_bug_state", ids: [id], state: s });
        h.toast(r && r.ok ? "Збережено" : "Не вдалося зберегти"); await h.refreshQuiet(); return true;
      }
      if (d.tkDel) {
        if (!confirm("Видалити це повідомлення учня?")) return true;
        const r = await h.api({ action: "admin_bug_delete", id: d.tkDel }); h.toast(r && r.ok ? "Видалено" : "Не вдалося видалити"); await h.refreshQuiet(); return true;
      }
      return false;
    }
    return { page, onClick, openBugs, rows, reset };
  };
})();
