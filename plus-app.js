/* Щоденна розминка, мотивація (серія днів, тижнева ціль, нагороди), діагностика з планом і прогноз балу НМТ.
   Дані — у s.plus (синхронізується з таблицею, аркуш «Службове: дані учнів»):
     days  { "2026-11-04": кількість відповідей }         — для серії й тижневої цілі
     goal  { w: 50 }                                      — тижнева ціль
     wu    { box: { "topic:n": [коробка 1–5, день] }, done: { день: відповідей } } — інтервальне повторення (система Лейтнера)
     diag  { v, at, cur, res: { topic: "1" | "0" }, sec, done } — діагностика
     badges { id: час отримання } */
(function () {
  "use strict";

  window.MGPlus = function (host) {
    const { esc, E, T } = host;
    const DAY = 86400000, WU_N = 10;
    const GAP = [0, 1, 3, 7, 14, 30];          // через скільки днів повторювати завдання з коробки 1–5
    const pad = n => String(n).padStart(2, "0");
    const dk = t => { const d = new Date(t); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
    const dnum = t => { const d = new Date(t); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY); };
    const today = () => dnum(Date.now());
    let sess = null, p = null, checked = false, nmtIndex = null;

    function plus() {
      const s = host.me(); if (!s) return null;
      s.plus = s.plus || {};
      const x = s.plus;
      x.days = x.days || {}; x.goal = x.goal || { w: 50 }; x.badges = x.badges || {};
      x.wu = x.wu || { box: {}, done: {} }; x.wu.box = x.wu.box || {}; x.wu.done = x.wu.done || {};
      return x;
    }

    /* ── Активність, серія, тижнева ціль ── */
    function countEvents(events) {
      const x = plus(); if (!x || !events || !events.length) return;
      events.forEach(ev => { if (ev.type === "nmtq") return; const k = dk(ev.at || Date.now()); x.days[k] = (x.days[k] || 0) + 1; });
      const keys = Object.keys(x.days).sort();
      if (keys.length > 400) keys.slice(0, keys.length - 400).forEach(k => { delete x.days[k]; });
      badgeCheck();
    }
    /* Відповіді за день: більше з двох джерел — журнал «Спроби» на сервері (act) і лічильник на пристрої (days).
       Так враховано й заняття до появи серій, і ще не надіслані відповіді. */
    function allDays() {
      const x = plus(), s = host.me(), out = {};
      if (!x) return out;
      const a = (s && s.act) || {};
      for (const k in a) out[k] = a[k] || 0;
      for (const k in x.days) out[k] = Math.max(out[k] || 0, x.days[k] || 0);
      /* Відповіді, які ще чекають надсилання: у days вони потраплять після підтвердження сервера. */
      (s.queue || []).forEach(ev => { if (ev.type === "nmtq") return; const k = dk(ev.at || Date.now()); out[k] = (out[k] || 0) + 1; });
      return out;
    }
    function streak() {
      if (!plus()) return 0;
      const d = allDays();
      let n = 0, t = Date.now();
      if (!d[dk(t)]) t -= DAY;            // сьогодні ще не займався — серія не обривається до кінця дня
      while (d[dk(t)]) { n++; t -= DAY; }
      return n;
    }
    function bestStreak() {
      const x = plus(); if (!x) return 0;
      const all = allDays(), ds = Object.keys(all).filter(k => all[k] > 0).sort().map(k => dnum(new Date(k + "T12:00:00").getTime()));
      let best = 0, run = 0, prev = null;
      ds.forEach(d => { run = prev !== null && d === prev + 1 ? run + 1 : 1; best = Math.max(best, run); prev = d; });
      return best;
    }
    function weekCount() {
      const x = plus(); if (!x) return 0;
      const now = new Date(), wd = (now.getDay() + 6) % 7; // понеділок = 0
      let sum = 0;
      const d = allDays();
      for (let i = 0; i <= wd; i++) sum += d[dk(now.getTime() - i * DAY)] || 0;
      return sum;
    }
    const total = () => plus() ? Object.values(allDays()).reduce((a, b) => a + b, 0) : 0;

    /* ── Нагороди ── */
    const BADGES = [
      ["first", "1", "Перший крок", "Перша відповідь"],
      ["a100", "100", "Сотня", "100 відповідей"],
      ["a500", "500", "П’ятсот", "500 відповідей"],
      ["a1000", "1000", "Тисячник", "1000 відповідей"],
      ["s3", "3", "Три дні поспіль", "Серія 3 дні"],
      ["s7", "7", "Тиждень поспіль", "Серія 7 днів"],
      ["s30", "30", "Місяць поспіль", "Серія 30 днів"],
      ["goal", "ціль", "Ціль тижня", "Виконати тижневу ціль"],
      ["t1", "1", "Перша тема", "Завершити тему (100 завдань)"],
      ["t5", "5", "П’ять тем", "Завершити 5 тем"],
      ["tall", "усі", "Усі теми", "Завершити всі теми тренажера"],
      ["perfect", "100%", "Бездоганно", "Тема на 100 %"],
      ["wu7", "×7", "Розминка ×7", "7 днів щоденної розминки"],
      ["diag", "план", "Знаю, з чого почати", "Пройти діагностику"],
      ["fix10", "10", "Працюю над помилками", "Виправити 10 помилок"],
    ];
    function earned() {
      const x = plus(), s = host.me(); if (!x || !s) return {};
      const st = T.map(t => host.topicStats(t.id)), full = st.filter(z => z.a === 100).length;
      const thDone = Object.values(x.th || {}).filter(z => z && z.m && Object.keys(z.m).length >= 20).length;
      const n = total(), best = bestStreak();
      return {
        first: n >= 1, a100: n >= 100, a500: n >= 500, a1000: n >= 1000,
        s3: best >= 3, s7: best >= 7, s30: best >= 30, goal: weekCount() >= (x.goal.w || 50),
        t1: full >= 1, t5: full >= 5, tall: full >= T.length, perfect: st.some(z => z.c === 100),
        th1: thDone >= 1, th10: thDone >= 10, wu7: Object.keys(x.wu.done).filter(k => x.wu.done[k] >= WU_N).length >= 7,
        diag: !!(x.diag && x.diag.done), fix10: host.fixDone() >= 10
      };
    }
    function badgeCheck() {
      const x = plus(); if (!x) return;
      const e = earned(), fresh = [];
      BADGES.forEach(([id, ic, title]) => { if (e[id] && !x.badges[id]) { x.badges[id] = Date.now(); fresh.push(ic + " " + title); } });
      if (fresh.length) host.toast("Нова нагорода: " + fresh.join(", "));
    }

    /* ── Щоденна розминка (інтервальне повторення) ── */
    function warmupItems() {
      const x = plus(), s = host.me(); if (!x || !s) return [];
      const d0 = today(), box = x.wu.box, out = [];
      const due = Object.keys(box).filter(k => box[k][1] <= d0).sort((a, b) => box[a][0] - box[b][0] || box[a][1] - box[b][1]);
      due.forEach(k => out.push(k));
      if (out.length < WU_N) {
        // Нові для розминки: спершу помилки з тем, потім правильні відповіді давніших тем.
        const r = E.rngFrom("wu-" + d0 + "-" + host.currentKey()), wrong = [], right = [];
        T.forEach(t => {
          const st = s.topics && s.topics[t.id]; if (!st || !st.r) return;
          for (let n = 0; n < st.r.length; n++) {
            const k = t.id + ":" + n; if (box[k]) continue;
            if (st.r[n] === "0") wrong.push(k); else if (st.r[n] === "1") right.push(k);
          }
        });
        // Помилки діагностики — теж у розминку (корисно, поки тем ще не проходили).
        if (x.diag && x.diag.res) diagItems(x.diag.v).forEach(it => { const k = it.topic + ":" + it.n; if (x.diag.res[it.key] === "0" && !box[k] && wrong.indexOf(k) < 0) wrong.push(k); });
        E.shuffle(r, wrong).concat(E.shuffle(r, right)).some(k => { out.push(k); return out.length >= WU_N; });
      }
      // Чергуємо теми, щоб не було кількох завдань поспіль з однієї.
      const by = {}; out.slice(0, WU_N).forEach(k => { const t = k.split(":")[0]; (by[t] = by[t] || []).push(k); });
      const mix = []; let any = true;
      for (let i = 0; any; i++) { any = false; Object.keys(by).forEach(t => { if (by[t][i]) { mix.push(by[t][i]); any = true; } }); }
      return mix.map((k, i) => {
        const [topic, n] = [k.split(":")[0], +k.split(":")[1]], tObj = T.find(z => z.id === topic), base = host.tasksOf(topic)[n];
        const b = box[k] ? box[k][0] : 0, seed = k + ":" + d0;
        let task = null;
        if (b >= 2 && tObj) { try { task = E.similar(tObj, base, null, seed, 1)[0]; } catch (e) { task = null; } }
        if (!task) task = E.reshuffle(base, seed);
        return { key: k, topic, n, task: Object.assign({}, task, { n: i }), box: b };
      });
    }
    function wuState() {
      const x = plus(); if (!x) return { due: 0, doneToday: 0 };
      const d0 = today(), due = Object.keys(x.wu.box).filter(k => x.wu.box[k][1] <= d0).length;
      return { due, doneToday: x.wu.done[dk(Date.now())] || 0, inBox: Object.keys(x.wu.box).length };
    }

    /* ── Діагностика ── */
    const DIAG_MIN = Math.round(T.length / 4 / 5) * 5; /* близько 15 секунд на завдання */
    function diagItems(v) {
      return T.map((t, i) => {
        const list = host.tasksOf(t.id), idx = Math.abs(hashN(t.id + ":" + v)) % list.length;
        return { key: t.id, topic: t.id, n: idx, task: Object.assign({}, list[idx], { n: i }) };
      });
    }
    function hashN(s) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }

    /* ── Старт для нового вільного профілю: 20 завдань діагностики з різних розділів, потім 3–5 тем ── */
    const QUICK = 20;
    const quickItems = v => { const all = diagItems(v), step = all.length / QUICK; return Array.from({ length: QUICK }, (_, i) => all[Math.floor(i * step + step / 2)]); };
    const topicSum = () => T.reduce((n, t) => n + host.topicStats(t.id).a, 0);
    /* "new" — ще не проходили, "go" — почали, "topics" — уже є що порадити, "" — старт не потрібен */
    function startState() {
      const s = host.me(), x = plus();
      if (!host.loggedIn() || !s || !s.open || s.startOff || !x || topicSum() >= 100) return "";
      const res = x.diag && x.diag.res, n = res ? Object.keys(res).length : 0;
      if (!n) return topicSum() && !s.trial ? "" : "new"; // trial: кілька завдань зроблено ще до реєстрації
      return x.diag.done || quickItems(x.diag.v).every(it => res[it.key]) ? "topics" : "go";
    }
    /* До n тем, спершу по одній з кожного розділу, у звичному порядку тем. */
    function spread(list, n) {
      const turn = {}, rank = new Map(list.map(t => [t.id, turn[t.sec] = (turn[t.sec] || 0) + 1]));
      const top = new Set(list.slice().sort((a, b) => rank.get(a.id) - rank.get(b.id)).slice(0, n));
      return list.filter(t => top.has(t));
    }
    function startPicks() {
      const res = (plus().diag || {}).res || {}, few = t => host.topicStats(t.id).a < 20;
      const bad = spread(T.filter(t => res[t.id] === "0" && few(t)), 5), more = spread(T.filter(t => !res[t.id] && few(t)), Math.max(0, 3 - bad.length));
      return bad.map(t => ({ t, bad: true })).concat(more.map(t => ({ t, bad: false })));
    }
    function startHtml(fresh) {
      const st = startState(), off = '<button class="btn small ghost" data-pl="start-off">Сховати</button>';
      if (!st && !fresh) return "";
      const x = plus(), res = (x.diag && x.diag.res) || {};
      if (st === "new" || st === "go") {
        const n = quickItems((x.diag && x.diag.v) || 1).filter(it => res[it.key]).length;
        return `<section class="card pl-card start-card"><h2>З чого почати?</h2>
          <p>Виконайте ${QUICK} коротких завдань із різних розділів, це близько 5 хвилин. Тоді порадимо 3–5 тем, з яких варто почати.</p>
          <div class="task-nav"><button class="btn primary" data-pl="start-go">${st === "go" ? `Продовжити (${n} / ${QUICK})` : "Почати"}</button><button class="btn ghost" data-pl="start-off">Оберу тему самостійно</button></div></section>`;
      }
      const picks = startPicks(), vals = Object.values(res), ok = vals.filter(v => v === "1").length, noBad = !picks.some(o => o.bad);
      return `<section class="card pl-card start-card"><h2>${fresh ? `Правильно ${ok} з ${vals.length}` : "Почніть із цих тем"}</h2>
        <p>${noBad ? "Серед перевірених тем слабких не видно. Візьміть ті, яких ще не перевіряли:" : fresh ? "Радимо почати із цих тем. Спершу прочитайте теорію, а потім виконуйте завдання:" : "Їх дібрано за вашими відповідями."}</p>
        ${picks.map(o => { const a = host.topicStats(o.t.id); return `<div class="pl-row"><div><b>${esc(o.t.sec)} · ${esc(o.t.title)}</b><span class="hint">${o.bad ? "була помилка" : "ще не перевіряли"}${a.a ? " · виконано " + a.a + "/100" : ""}</span></div>
          <div class="pl-btns"><button class="btn small" data-open="${o.t.id}" data-tab="theory">Теорія</button><button class="btn small primary" data-open="${o.t.id}" data-tab="tasks">${a.a ? "Продовжити" : "Почати"}</button></div></div>`; }).join("")}
        <div class="task-nav">${x.diag && !x.diag.done ? `<button class="btn" data-pl="diag">Перевірити решту тем (${T.length - vals.length})</button>` : '<button class="btn" data-pl="plan">Мій план</button>'}${fresh ? '<button class="btn ghost" data-pl="home">На головну</button>' : off}</div></section>`;
    }

    /* ── Прогноз НМТ ── */
    function loadNmt() {
      if (nmtIndex) return nmtIndex;
      nmtIndex = "loading";
      fetch("nmt/index.json?o=6").then(r => r.json()).then(d => { nmtIndex = d; host.render(); }).catch(() => { nmtIndex = { scale: {} }; });
      return null;
    }
    const FC_TOPICS = 15;
    function forecast() {
      const s = host.me(), x = plus(); if (!s || !x) return null;
      let n = 0, ok = 0, covered = 0;
      T.forEach(t => { const st = host.topicStats(t.id); if (st.a) { n += st.a; ok += st.c; covered++; } });
      Object.values(s.zno || {}).forEach(z => Object.values(z.res || {}).forEach(v => { if (v) { n++; if (v === "1") ok++; } }));
      if (x.diag && x.diag.res) Object.values(x.diag.res).forEach(v => { n++; if (v === "1") ok++; });
      const sims = [];
      Object.values(s.nmt || {}).forEach(z => (z.hist || []).forEach(hh => { if (hh && hh.p != null) sims.push(hh); }));
      sims.sort((a, b) => (a.at || 0) - (b.at || 0));
      const idx = typeof nmtIndex === "object" && nmtIndex ? nmtIndex : null;
      const sc = pts => { if (!idx || !idx.scale) return null; const k = Math.max(0, Math.min(45, Math.round(pts))); return k < 8 ? 0 : idx.scale[k] || null; };
      /* Окремо за джерелами: тренажер, завдання ЗНО, діагностика. */
      const src = { t: { n: 0, ok: 0 }, z: { n: 0, ok: 0 }, d: { n: 0, ok: 0 } };
      T.forEach(t => { const st = host.topicStats(t.id); src.t.n += st.a; src.t.ok += st.c; });
      Object.values(s.zno || {}).forEach(z => Object.values(z.res || {}).forEach(v => { if (v) { src.z.n++; if (v === "1") src.z.ok++; } }));
      if (x.diag && x.diag.res) Object.values(x.diag.res).forEach(v => { src.d.n++; if (v === "1") src.d.ok++; });
      const need = target => { if (!idx || !idx.scale) return null; for (let k = 8; k <= 45; k++) if ((idx.scale[k] || 0) >= target) return k; return null; };
      /* Прогноз показуємо, коли відповіді охоплюють різні теми: з однієї-двох тем він був би оманливим. */
      const wide = new Set(T.filter(t => host.topicStats(t.id).a).map(t => t.id));
      Object.keys((x.diag && x.diag.res) || {}).forEach(id => wide.add(id));
      Object.keys(s.zno || {}).forEach(id => { if (Object.keys(s.zno[id].res || {}).length) wide.add("z:" + id); });
      if (n < 30 || wide.size < FC_TOPICS) return { enough: false, n, wide: wide.size, sims, sc, src, need };
      const pr = ok / n, se = Math.sqrt(pr * (1 - pr) / n), gap = 1 - covered / T.length;
      const lo = Math.max(0, pr - 1.96 * se - 0.12 * gap - 0.05), hi = Math.min(1, pr + 1.96 * se + 0.05);
      return { enough: true, n, pr, covered, pts: pr * 45, lo: lo * 45, hi: hi * 45, sims, sc, src, need };
    }

    /* ── Картка «Сьогодні» на головній ── */
    let dayOpen = false; // на телефоні блок дня згорнуто до одного рядка
    const days = k => { const m = k % 10, h = k % 100; return m === 1 && h !== 11 ? "день" : m >= 2 && m <= 4 && (h < 12 || h > 14) ? "дні" : "днів"; };
    function todayHtml() {
      if (!host.loggedIn()) return "";
      const start = startHtml(); if (startState() === "new" && !topicSum()) return start; // новачкові — одна дія, без нулів і цілей
      const x = plus(), sk = streak(), wk = weekCount(), goal = x.goal.w || 50, w = wuState(), e = earned();
      const nb = BADGES.filter(b => e[b[0]]).length, f = forecast(); loadNmt();
      const wuDone = w.doneToday >= WU_N;
      const diagDone = x.diag && x.diag.done, diagRun = x.diag && !x.diag.done && x.diag.res && Object.keys(x.diag.res).length;
      const rep = host.repDue ? host.repDue() : 0;
      let fc = "Прогноз НМТ";
      if (f && f.enough && f.sc(f.pts) != null) fc = "Прогноз НМТ: ~" + (f.sc(f.pts) || "< поріг");
      return start + `<section class="today${dayOpen ? " open" : ""}" aria-label="Сьогодні">
        <div class="td-mini">
          ${rep ? `<button class="btn primary td-wide" data-fixstart="rep">Повторити виправлені помилки · ${rep}</button>` : ""}
          <button class="btn td-wu ${wuDone ? "" : "primary"}" data-pl="wu">${wuDone ? "✓ Розминку виконано" : "Розминка · " + WU_N + " завдань"}</button>
          <button class="btn td-more" data-pl="day" aria-expanded="${dayOpen}"><span>${dayOpen ? "Згорнути" : `${sk} ${days(sk)} поспіль<br>${wk} / ${goal} за тиждень`}</span><span aria-hidden="true">${dayOpen ? "▲" : "▼"}</span></button>
        </div>
        <div class="td-top">
          <div class="td-stat"><div><b class="mono">${sk}</b><span>${days(sk)} поспіль</span></div></div>
          <div class="td-stat td-goal"><div><b class="mono">${wk}<small> / ${goal}</small></b><span>ціль тижня</span><div class="bar" aria-hidden="true"><b style="width:${Math.min(100, wk / goal * 100)}%"></b></div></div></div>
        </div>
        ${heatHtml(x)}
        <div class="td-acts">
          ${rep ? `<button class="btn primary td-wide" data-fixstart="rep">Повторити виправлені помилки · ${rep}</button>` : ""}
          <button class="btn ${wuDone ? "" : "primary"}" data-pl="wu">${wuDone ? "✓ Розминку виконано · ще 10" : "Щоденна розминка · " + WU_N + " завдань"}</button>
          <button class="btn" data-pl="${diagDone ? "plan" : "diag"}">${diagDone ? "Мій план" : diagRun ? "Продовжити діагностику" : "Діагностика · " + DIAG_MIN + " хв"}</button>
          <button class="btn" data-pl="forecast">${esc(fc)}</button>
          <button class="btn" data-pl="badges">Нагороди ${nb}/${BADGES.length}</button>
        </div></section>`;
    }

    /* Календар занять з 1 жовтня (навчальний рік): стовпчик — тиждень, клітинка — день (пн–нд). */
    const MON = ["січ.", "лют.", "бер.", "квіт.", "трав.", "черв.", "лип.", "серп.", "вер.", "жовт.", "лист.", "груд."];
    function heatHtml(x) {
      const now = new Date(); now.setHours(12, 0, 0, 0);
      const from = new Date(now.getMonth() >= 9 ? now.getFullYear() : now.getFullYear() - 1, 9, 1, 12);
      const start = new Date(from.getTime() - ((from.getDay() + 6) % 7) * DAY);
      const weeks = Math.floor((now.getTime() - start.getTime()) / (7 * DAY)) + 1;
      let cells = "", months = "", act = 0, lastM = -1; const all = allDays();
      for (let w = 0; w < weeks; w++) {
        const wk = new Date(start.getTime() + w * 7 * DAY + 6 * DAY), m = wk.getMonth();
        months += `<span>${m !== lastM ? MON[m] : ""}</span>`; lastM = m;
        for (let d = 0; d < 7; d++) {
          const t = start.getTime() + (w * 7 + d) * DAY, n = all[dk(t)] || 0;
          const out = t < from.getTime() || t > now.getTime();
          if (n && !out) act++;
          const lv = out ? "f" : n >= 60 ? 4 : n >= 30 ? 3 : n >= 10 ? 2 : n ? 1 : 0;
          cells += `<i class="l${lv}"${out ? "" : ` title="${new Date(t).toLocaleDateString("uk-UA")}: ${n}"`}></i>`;
        }
      }
      return `<details class="heat-box" data-ds="heat"><summary>Календар занять, днів із 1 жовтня: ${act}</summary><div class="heat-wrap"><div class="heat-scroll"><div class="heat-grid" style="--w:${weeks}">
          <div class="heat-m" aria-hidden="true"><span></span>${months}</div>
          <div class="heat-d" aria-hidden="true"><span>пн</span><span></span><span>ср</span><span></span><span>пт</span><span></span><span>нд</span></div>
          <div class="heatmap" role="img" aria-label="Календар занять з 1 жовтня: днів із заняттями ${act}">${cells}</div></div></div>
        <div class="heat-foot"><span></span><span class="heat-key" aria-hidden="true">менше <i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i> більше</span></div></div></details>`;
    }

    /* ── Сторінки ── */
    const top = (title) => `<div class="topbar"><div class="wrap"><div class="tb-row"><button class="btn small ghost" data-pl="home" aria-label="На головну">← Головна</button><span class="tb-title">${esc(title)}</span></div></div></div>`;
    function pageHtml() {
      if (!host.loggedIn()) return top("Тренажер") + `<main class="wrap">${host.gateHtml()}</main>`;
      const v = host.ui.pv;
      if (v === "run" && sess) return top(sess.title) + `<main class="wrap" style="padding-top:0">${runHtml()}</main>`;
      if (v === "plan") return top("Мій план") + `<main class="wrap">${planHtml()}</main>`;
      if (v === "forecast") return top("Прогноз балу НМТ") + `<main class="wrap">${forecastHtml()}</main>`;
      if (v === "badges") return top("Нагороди й цілі") + `<main class="wrap">${badgesHtml()}</main>`;
      if (v === "diag") return top("Діагностика") + `<main class="wrap">${diagIntro()}</main>`;
      return null;
    }
    function diagIntro() {
      const x = plus(), d = x.diag;
      const going = d && !d.done && d.res && Object.keys(d.res).length;
      return `<section class="card pl-card"><h2>Діагностика</h2>
        <p>${T.length} завдання — по одному з кожної теми тренажера. Це займе близько ${DIAG_MIN} хвилин. Відповідайте самостійно: результат покаже, з яких тем почати.</p>
        <p class="hint">Діагностика не змінює прогрес тем. Пройти її знову можна будь-коли.</p>
        <div class="task-nav"><button class="btn primary" data-pl="diag-go">${going ? "Продовжити (" + Object.keys(d.res).length + " / " + T.length + ")" : d && d.done ? "Пройти ще раз" : "Почати"}</button>
        ${d && d.done ? '<button class="btn" data-pl="plan">Мій план</button>' : ""}</div></section>`;
    }

    function startWarmup() {
      const items = warmupItems();
      if (!items.length) { host.toast("Спершу виконайте кілька завдань у темах або пройдіть діагностику"); return; }
      sess = { kind: "wu", title: "Щоденна розминка", items, pos: 0, res: [], start: Date.now() };
      p = null; checked = false; host.ui.view = "plus"; host.ui.pv = "run"; host.render(); window.scrollTo(0, 0);
    }
    function startDiag(quick) {
      const x = plus();
      if (!x.diag || x.diag.done) x.diag = { v: ((x.diag && x.diag.v) || 0) + 1, at: Date.now(), res: {}, sec: 0, done: false };
      const items = quick ? quickItems(x.diag.v) : diagItems(x.diag.v), pos = items.findIndex(it => !x.diag.res[it.key]);
      sess = { kind: "diag", quick: !!quick, title: quick ? "З чого почати" : "Діагностика", items, pos: pos < 0 ? (quick ? items.length : 0) : pos, res: [], start: Date.now() };
      p = null; checked = false; host.ui.view = "plus"; host.ui.pv = "run"; host.saveLocal(); host.render(); window.scrollTo(0, 0);
    }

    function runHtml() {
      const it = sess.items[sess.pos];
      if (!it) return summaryHtml();
      const task = it.task, t = T.find(z => z.id === it.topic);
      if (!p || p.key !== it.key + sess.pos) { p = host.trainerNewPend(task, "pl" + it.topic); p.key = it.key + sess.pos; p.f = host.focusMark(); checked = false; }
      const done = checked, resp = done ? p.resp : undefined;
      const nOk = sess.res.filter(Boolean).length;
      let h = `<section class="tasks"><div class="tprog"><div class="tprog-top"><span>${sess.kind === "wu" ? "Розминка" : "Діагностика"}: <b class="mono">${sess.pos + (done ? 1 : 0)}</b> з ${sess.items.length}</span><span class="score mono">${nOk} ✓</span></div>
        <div class="bar" aria-hidden="true"><b style="width:${(sess.pos + (done ? 1 : 0)) / sess.items.length * 100}%"></b></div></div>
        <article class="task" aria-live="polite"><div class="task-head"><span class="mono">${esc(t ? t.sec + " · " + t.title : "")}</span><span class="kind">${sess.kind === "wu" ? (it.box ? "повторення · коробка " + it.box : "нове для розминки") : host.typeName(task.t)}</span></div>
        <h3 class="task-q">${task.q}</h3>${task.big ? `<div class="big">${task.big}</div>` : ""}`;
      h += host.trainerBody(task, done, resp, p);
      if (done) {
        h += `<div class="fb ${p.ok ? "good" : "bad"}"><span class="verdict">${p.ok ? "Правильно!" : "Помилка"}</span>${!p.ok ? host.correctHtml(task) : ""}${task.note ? `<span>${task.note}</span>` : ""}
          ${sess.kind === "wu" ? `<span class="hint">${p.ok ? "Завдання повернеться через " + GAP[Math.min(5, (it.box || 0) + 1)] + " дн." : "Повторимо завтра."}</span>` : ""}</div>`;
        if (host.bugBtn && t && it.n != null) h += host.bugBtn("t:" + t.id + "|" + it.n, t.title, it.n + 1, () => ({ q: host.plain(task.q) + (task.big ? " — " + host.plain(task.big) : ""), right: host.rightText(task), ans: host.answerText(task, resp) }));
      }
      const can = !done && host.trainerReady(task, p);
      h += `<div class="task-nav">${done ? `<button class="btn primary grow" data-pl="next">${sess.pos < sess.items.length - 1 ? "Далі →" : "Підсумок"}</button>` : `<button class="btn primary grow" data-pl="check" ${can ? "" : "disabled"}>Перевірити</button>`}</div></article>
        <div class="foot-acts"><button class="btn small" data-pl="home">Завершити й вийти</button></div></section>`;
      return h;
    }
    function summaryHtml() {
      const ok = sess.res.filter(Boolean).length, n = sess.res.length;
      if (sess.kind === "diag") return sess.quick ? startHtml(true) : planHtml(true);
      return `<section class="card pl-card"><h2>Розминку завершено: ${ok} з ${n}</h2>
        <p>${ok === n ? "Чудово! Усі завдання правильно." : "Завдання з помилками повторимо завтра — так правило закріплюється найкраще."}</p>
        <p class="hint">Серія: ${streak()} · ціль тижня: ${weekCount()} / ${plus().goal.w || 50}</p>
        <div class="task-nav"><button class="btn primary" data-pl="wu">Ще 10 завдань</button><button class="btn" data-pl="home">На головну</button></div></section>`;
    }

    function planHtml(fresh) {
      const x = plus(), d = x.diag, S = host.S;
      const st = id => host.topicStats(id);
      const weak = [], strong = [], untested = [];
      T.forEach(t => {
        const a = st(t.id), acc = a.a ? a.c / a.a : null, dres = d && d.res ? d.res[t.id] : undefined;
        // Слабка тема: помилка в діагностиці або точність нижче 70 % (від 10 відповідей).
        if ((acc !== null && a.a >= 10 && acc < 0.7) || (dres === "0" && !(a.a >= 10 && acc >= 0.8))) weak.push({ t, acc, a, dres });
        else if (dres === "1" || (acc !== null && a.a >= 10)) strong.push({ t, acc, a, dres });
        else untested.push({ t, acc, a, dres });
      });
      const row = (o, kind) => `<div class="pl-row"><div><b>${esc(o.t.sec)} · ${esc(o.t.title)}</b><span class="hint">${o.dres ? "діагностика: " + (o.dres === "1" ? "✓" : "✗") + " · " : ""}${o.a.a ? "виконано " + o.a.a + "/100, точність " + Math.round(o.acc * 100) + " %" : "ще не починали"}</span></div>
        <div class="pl-btns"><button class="btn small" data-open="${o.t.id}" data-tab="theory">Теорія</button><button class="btn small ${kind === "weak" ? "primary" : ""}" data-open="${o.t.id}" data-tab="tasks">${o.a.a ? "Продовжити" : "Почати"}</button></div></div>`;
      const ok = d && d.res ? Object.values(d.res).filter(v => v === "1").length : 0;
      let h = "";
      if (fresh || (d && d.done)) h += `<section class="card pl-card"><h2>${fresh ? "Діагностику завершено" : "Результат діагностики"}: ${ok} з ${d && d.res ? Object.keys(d.res).length : T.length}</h2>
        <p>${fresh ? "План нижче складено за діагностикою й вашим прогресом у темах." : "Пройдено " + new Date(d.at).toLocaleDateString("uk-UA") + "."}</p>
        <div class="task-nav"><button class="btn" data-pl="diag">Пройти діагностику ще раз</button></div></section>`;
      else h += `<section class="card pl-card"><h2>Мій план</h2><p>Пройдіть діагностику, щоб план був точнішим.</p><div class="task-nav"><button class="btn primary" data-pl="diag">Діагностика · ${DIAG_MIN} хв</button></div></section>`;
      const sec = list => S.map(sc => { const l = list.filter(o => o.t.sec === sc.id); return l.length ? `<h3 class="pl-sec">${esc(sc.id)} ${esc(sc.title)}</h3>` + l.map(o => row(o, list === weak ? "weak" : "")).join("") : ""; }).join("");
      h += `<section class="pl-group"><h2>1. Почніть із цих тем <span class="pill red">${weak.length}</span></h2>${weak.length ? sec(weak) : '<p class="hint">Слабких тем не знайдено. Так тримати!</p>'}</section>`;
      if (untested.length) h += `<section class="pl-group"><h2>2. Ще не перевірено <span class="pill">${untested.length}</span></h2>${sec(untested)}</section>`;
      if (strong.length) h += `<section class="pl-group"><h2>${untested.length ? 3 : 2}. Добре знаєте — повторюйте в розминці <span class="pill green">${strong.length}</span></h2>${sec(strong)}</section>`;
      return h;
    }

    function forecastHtml() {
      const f = forecast(), S = host.S;
      if (!nmtIndex || nmtIndex === "loading") { loadNmt(); return '<p class="empty">Завантажую шкалу НМТ…</p>'; }
      const pct = v => Math.round(v * 100) + " %";
      const pos = v => Math.max(0, Math.min(100, ((v || 100) - 100))); /* позиція бала 100–200 на шкалі, % */
      const word = (k, a, b, c) => { const m = k % 10, h = k % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c; };
      const sims = f ? f.sims : [], best = sims.length ? Math.max(...sims.map(x => x.s || 0)) : null;
      let h = '<div class="fc">';

      /* ── Шапка з балом і шкалою ── */
      if (!f || !f.enough) {
        const got = f ? f.n : 0, tp = f && f.wide || 0;
        h += `<section class="fc-hero"><span class="fc-lbl">Прогноз балу НМТ · українська мова</span>
          <div class="fc-num"><b>?</b><span>ще замало даних</span></div>
          <p class="fc-sub">Для прогнозу потрібно щонайменше <b>30 відповідей</b> у <b>${FC_TOPICS} різних темах</b> тренажера, завдань ЗНО чи діагностики. Зараз відповідей: <b>${got}</b>, тем: <b>${tp}</b>.</p>
          <div class="fc-need" aria-hidden="true"><i style="width:${Math.min(100, got / 30 * 100, tp / FC_TOPICS * 100)}%"></i></div>
          <div class="fc-hero-acts"><button class="btn" data-pl="diag">Пройти діагностику · ${DIAG_MIN} хв</button></div></section>`;
      } else {
        const mid = f.sc(f.pts), lo = f.sc(f.lo), hi = f.sc(f.hi);
        const band = `left:${pos(lo)}%;width:${Math.max(1, pos(hi) - pos(lo))}%`;
        h += `<section class="fc-hero"><div class="fc-hero-top"><span class="fc-lbl">Прогноз балу НМТ · українська мова</span><span class="fc-chip">за ${f.n} ${word(f.n, "відповіддю", "відповідями", "відповідями")}</span></div>
          <div class="fc-num"><b>${mid || "—"}</b><span>${mid ? "із 200" : "поки нижче порогу"}</span></div>
          <p class="fc-sub">Ймовірний діапазон <b>${lo || "нижче порогу"} — ${hi || "нижче порогу"}</b></p>
          <div class="fc-scale" role="img" aria-label="Прогноз ${mid || "нижче порогу"} на шкалі від 100 до 200, діапазон ${lo || "нижче порогу"} — ${hi}${best ? ", найкраща симуляція " + best : ""}">
            <div class="fc-track"><span class="fc-band" style="${band}"></span><span class="fc-dot" style="left:${pos(mid)}%"></span>${best ? `<span class="fc-best" style="left:${pos(best)}%" title="Найкраща симуляція: ${best}"></span>` : ""}</div>
            <div class="fc-ticks">${[100, 125, 150, 175, 200].map(v => `<span style="left:${v - 100}%">${v}</span>`).join("")}</div>
          </div>
          <div class="fc-kpis">
            <div><b>${Math.round(f.pts)}<small> / 45</small></b><span>тестових балів</span></div>
            <div><b>${pct(f.pr)}</b><span>правильних відповідей</span></div>
            <div><b>${f.covered}<small> / ${T.length}</small></b><span>тем із відповідями</span></div>
            ${best ? `<div><b>${best}</b><span>найкраща симуляція</span></div>` : ""}
          </div></section>`;
      }

      /* ── З чого складається прогноз ── */
      if (f) {
        const tile = (cls, title, o, hint) => `<div class="fc-src ${cls}"><span class="fc-src-t">${title}</span>${o.n ? `<b>${pct(o.ok / o.n)}</b><span>${o.ok} з ${o.n} правильно</span><div class="fc-mini" aria-hidden="true"><i style="width:${o.ok / o.n * 100}%"></i></div>` : `<b class="fc-none">—</b><span>${hint}</span>`}</div>`;
        h += `<section class="fc-block"><h2>З чого складається прогноз</h2><div class="fc-srcs">
          ${tile("s1", "Тренажер", f.src.t, "ще немає відповідей")}${tile("s2", "Завдання ЗНО", f.src.z, "ще немає відповідей")}${tile("s3", "Діагностика", f.src.d, "ще не проходили")}</div></section>`;
      }

      /* ── Точність за розділами тренажера ── */
      const secs = S.map(sc => {
        const ts = T.filter(t => t.sec === sc.id); let a = 0, c = 0, cov = 0;
        ts.forEach(t => { const st = host.topicStats(t.id); a += st.a; c += st.c; if (st.a) cov++; });
        return { sc, ts, a, c, cov, acc: a ? c / a : null };
      }).filter(x => x.ts.length);
      const worst = secs.filter(x => x.a >= 10).sort((x, y) => x.acc - y.acc)[0];
      h += `<section class="fc-block"><h2>Точність за розділами</h2><div class="fc-secs">${secs.map(x => `<div class="fc-sec" style="--c:var(--s${x.sc.id.replace(".", "")}, var(--lime))">
          <div class="fc-sec-h"><span class="mono">${esc(x.sc.id)}</span><b>${esc(x.sc.title)}</b>${worst && worst === x ? '<span class="pill red">найбільше втрат</span>' : ""}<span class="fc-sec-v">${x.acc == null ? "—" : pct(x.acc)}</span></div>
          <div class="fc-bar" aria-hidden="true"><i style="width:${x.acc == null ? 0 : x.acc * 100}%"></i></div>
          <span class="hint">${x.a ? x.a + " " + word(x.a, "відповідь", "відповіді", "відповідей") + " · " : "ще не починали · "}тем із відповідями: ${x.cov} з ${x.ts.length}</span></div>`).join("")}</div></section>`;

      /* ── Сходинки до вищого балу ── */
      if (f && f.enough) {
        const mid = f.sc(f.pts) || 0;
        const steps = [120, 140, 150, 160, 170, 180, 190, 200].filter(v => v > mid).slice(0, 4).map(v => ({ v, k: f.need(v) })).filter(x => x.k);
        h += `<section class="fc-block"><h2>Сходинки до вищого балу</h2>`;
        if (!steps.length) h += `<p class="fc-top">Ви вже на вершині шкали. Тримайте точність у щоденній розминці.</p>`;
        else h += `<p class="hint">Скільки завдань із 45 треба розв’язати правильно й наскільки підняти точність, щоб вийти на наступний бал.</p><ol class="fc-steps">${steps.map(x => {
          const acc = x.k / 45, more = Math.max(0, x.k - Math.round(f.pts));
          return `<li><span class="fc-step-v">${x.v}</span><div><b>${x.k} з 45 правильно · точність ${pct(acc)}</b><span class="hint">ще ≈ ${more} ${word(more, "правильна відповідь", "правильні відповіді", "правильних відповідей")} на тесті, точність +${Math.max(0, Math.round((acc - f.pr) * 100))} %</span>
            <div class="fc-bar" aria-hidden="true"><i style="width:${Math.min(100, f.pr / acc * 100)}%"></i></div></div></li>`; }).join("")}</ol>`;
        h += `</section>`;
      }

      /* ── Симуляції НМТ ── */
      h += `<section class="fc-block"><h2>Симуляції НМТ</h2>`;
      if (sims.length) {
        const last = sims.slice(-12), mid = f && f.enough ? f.sc(f.pts) : null;
        h += `<p class="hint">Симуляція повторює формат НМТ (30 завдань, 60 хвилин), тож це найточніший прогноз. Найкращий результат: <b>${best || "поріг не подолано"}</b>, останній: <b>${sims[sims.length - 1].s || "поріг не подолано"}</b>.</p>
          <div class="fc-sims" role="img" aria-label="Результати останніх симуляцій: ${last.map(x => x.s || "нижче порогу").join(", ")}">
            ${mid ? `<span class="fc-line" style="bottom:${pos(mid)}%"><em>прогноз ${mid}</em></span>` : ""}
            ${last.map(x => `<div class="fc-sim ${x.s && x.s === best ? "best" : ""} ${x.s ? "" : "fail"}" style="--h:${Math.max(4, pos(x.s))}%"><b>${x.s || "—"}</b><i></i><span>${x.at > 1e12 ? new Date(x.at).toLocaleDateString("uk-UA", { day: "2-digit", month: "2-digit" }) : "раніше"}</span></div>`).join("")}
          </div>`;
      } else h += `<p class="hint">Ще немає жодної симуляції. Найточніше бал покаже симуляція НМТ: 30 завдань за 60 хвилин, як на іспиті.</p>`;
      h += `<div class="task-nav"><button class="btn primary" data-home-go="nmt">До симуляції НМТ</button></div></section>`;

      /* ── Що підтягнути ── */
      const weak = T.map(t => ({ t, st: host.topicStats(t.id) })).filter(o => o.st.a >= 5 && o.st.c / o.st.a < 0.85)
        .sort((a, b) => a.st.c / a.st.a - b.st.c / b.st.a).slice(0, 4);
      const untested = T.filter(t => !host.topicStats(t.id).a).length;
      h += `<section class="fc-block"><h2>Що підтягнути насамперед</h2>`;
      if (weak.length) h += `<div class="fc-weak">${weak.map(o => `<div class="pl-row"><div><b>${esc(o.t.sec)} · ${esc(o.t.title)}</b><span class="hint">точність ${pct(o.st.c / o.st.a)} · виконано ${o.st.a}/100</span></div>
          <div class="pl-btns"><button class="btn small" data-open="${o.t.id}" data-tab="theory">Теорія</button><button class="btn small primary" data-open="${o.t.id}" data-tab="tasks">Тренувати</button></div></div>`).join("")}</div>`;
      else h += `<p class="hint">Слабких тем серед розпочатих немає — так тримати!</p>`;
      if (untested) h += `<p class="hint">Ще не розпочато ${untested} ${word(untested, "тему", "теми", "тем")}. Кожна нова тема робить прогноз точнішим.</p>`;
      h += `<div class="task-nav"><button class="btn" data-pl="plan">Мій план</button></div></section>`;

      h += `<p class="hint fc-how">Як рахуємо: частку правильних відповідей у тренажері, завданнях ЗНО й діагностиці переводимо в тестові бали (максимум 45), а їх — у шкалу 100–200 за офіційною таблицею переведення. Діапазон ширший, коли відповідей мало або охоплено небагато тем. Завдання тренажера відрізняються від НМТ, тож це орієнтир, а не гарантія.</p></div>`;
      return h;
    }

    function badgesHtml() {
      const x = plus(), e = earned(), goal = x.goal.w || 50, wk = weekCount();
      let h = `<section class="card pl-card"><h2>Ціль тижня</h2><p>Цього тижня: <b>${wk}</b> з ${goal} відповідей.</p>
        <div class="bar" aria-hidden="true"><b style="width:${Math.min(100, wk / goal * 100)}%"></b></div>
        <div class="goal-opts" role="group" aria-label="Тижнева ціль">${[30, 50, 100, 200].map(g => `<button class="btn small ${g === goal ? "primary" : ""}" data-goal="${g}" aria-pressed="${g === goal}">${g}</button>`).join("")}</div>
        <p class="hint">Серія зараз: ${streak()} · найдовша: ${bestStreak()} · усього відповідей: ${total()}</p></section>`;
      h += `<section class="badges">${BADGES.map(([id, ic, title, how]) => `<div class="bdg ${e[id] ? "on" : ""}"><span class="bdg-ic" aria-hidden="true">${ic}</span><b>${esc(title)}</b><span class="hint">${esc(how)}${x.badges[id] ? " · " + new Date(x.badges[id]).toLocaleDateString("uk-UA") : ""}</span></div>`).join("")}</section>`;
      return h;
    }

    /* ── Події ── */
    function onClick(b) {
      const d = b.dataset;
      if (d.homeGo) { sess = null; host.setHome(d.homeGo); host.ui.view = "home"; host.render(); window.scrollTo(0, 0); return true; }
      if (d.goal) { plus().goal = { w: +d.goal }; badgeCheck(); host.saveLocal(); host.scheduleSync(); host.render(); return true; }
      if (d.pl === undefined) {
        if (host.ui.view === "plus" && host.ui.pv === "run" && sess && p && !checked && host.trainerInput(b, p)) { host.render(); return true; }
        return false;
      }
      const go = pv => { host.ui.view = "plus"; host.ui.pv = pv; host.render(); window.scrollTo(0, 0); };
      if (d.pl === "home") { sess = null; p = null; host.ui.view = "home"; host.render(); window.MGScroll.back(); return true; }
      if (d.pl === "wu") { startWarmup(); return true; }
      if (d.pl === "diag") { go("diag"); return true; }
      if (d.pl === "diag-go") { startDiag(); return true; }
      if (d.pl === "start-go") { startDiag(true); return true; }
      if (d.pl === "start-off") { host.me().startOff = 1; host.saveLocal(); host.render(); return true; }
      if (d.pl === "day") { dayOpen = !dayOpen; host.render(); return true; }
      if (d.pl === "plan" || d.pl === "forecast" || d.pl === "badges") { go(d.pl); return true; }
      if (d.pl === "check" && sess) {
        const it = sess.items[sess.pos], task = it.task, resp = host.trainerResp(task, p), ok = E.check(task, resp), fo = host.focusSince(p.f);
        p.resp = resp; p.ok = ok; checked = true; sess.res.push(ok);
        const x = plus(), s = host.me();
        if (sess.kind === "wu") {
          const cur = x.wu.box[it.key] ? x.wu.box[it.key][0] : 0, nb = ok ? Math.min(5, cur + 1) : 1;
          x.wu.box[it.key] = [nb, today() + (ok ? GAP[nb] : 1)];
          const k = dk(Date.now()); x.wu.done[k] = (x.wu.done[k] || 0) + 1;
          const keys = Object.keys(x.wu.done).sort(); if (keys.length > 120) keys.slice(0, keys.length - 120).forEach(z => { delete x.wu.done[z]; });
        } else {
          x.diag.res[it.key] = ok ? "1" : "0"; x.diag.sec = (x.diag.sec || 0) + fo.sec;
          if (Object.keys(x.diag.res).length >= T.length) { x.diag.done = true; x.diag.at = Date.now(); }
        }
        (s.queue = s.queue || []).push({ id: host.currentKey() + "|" + sess.kind + "|" + it.key + "|" + Date.now(), topic: it.topic, att: 1, n: it.n + 1, type: sess.kind, ok, at: Date.now(),
          q: host.plain(task.q) + (task.big ? " — " + host.plain(task.big) : ""), ans: host.answerText(task, resp), right: host.rightText(task), sec: fo.sec, away: fo.away, ex: fo.ex });
        badgeCheck(); host.saveLocal(); host.scheduleSync(); host.render(); return true;
      }
      if (d.pl === "next" && sess) {
        if (sess.kind === "diag") { const x = plus(), j = sess.items.findIndex((z, k) => k > sess.pos && !x.diag.res[z.key]); sess.pos = j >= 0 ? j : sess.items.length; }
        else sess.pos++;
        p = null; checked = false; host.render(); host.scrollTask(); return true;
      }
      return false;
    }

    return { studiedToday: () => !!allDays()[dk(Date.now())], todayHtml, starting: () => ["new", "go"].includes(startState()), pageHtml, onClick, countEvents, badgeCheck, streak, weekCount, forecast };
  };
})();
