/* Яскравий звіт про навчання однієї дитини: для показу батькам із панелі вчителя (admin-report.js) і за особистим посиланням (parent.html).
   MGReport.html(d, o) повертає готовий HTML; усе, чого немає в даних, просто не показуємо.
   d: { now, name, cls, secs: [{ id, title }], topics: [{ id, title, sec, a, c, r?, last?, att? }],
        zno: { a, c, total, topics?: [{ title, n, a, c }] }, nmt: { sims, tests, best, total, rows: [{ title, bs, bp, s, p, n, at }] },
        fix: { done, open } | null, act: { n, ok, mins, days, dn }, plus, tests: [{ title, done, score, max, grade, mins?, avg? }],
        assign: [{ title, due, p, note? }], focus?, cmp?: { acc, n, sec: { id: acc } }, examples?: [{ title, acc, items: [html] }], note? } */
(function () {
  "use strict";
  /* Дані, які надсилає пристрій учня, кабінет і звіт показують без перетворення на текст, тож лишаємо тільки числа, дати й відомі поля.
     Інакше підроблений запис міг би вставити у сторінку вчителя або батьків чужий код. */
  const OBJ = x => x && typeof x === "object" && !Array.isArray(x) ? x : null;
  const INT = x => { x = Math.round(Number(x)); return Number.isFinite(x) ? Math.max(0, Math.min(1e14, x)) : 0; };
  const DAYS = x => { const o = {}; for (const k in OBJ(x) || {}) if (/^\d{4}-\d{2}-\d{2}$/.test(k)) o[k] = INT(x[k]); return o; };
  const WORDS = (x, f) => { const o = {}; for (const k in OBJ(x) || {}) if (/^[\w:.|-]{1,80}$/.test(k) && k !== "__proto__") o[k] = f(x[k]); return o; };
  function clean(s) {
    const f = OBJ(s.fix), p = OBJ(s.plus) || {}, o = {};
    s.fix = f ? { open: INT(f.open), done: INT(f.done) } : null;
    if (OBJ(p.days)) o.days = DAYS(p.days);
    if (OBJ(p.goal)) o.goal = { w: INT(p.goal.w) };
    if (OBJ(p.badges)) o.badges = WORDS(p.badges, INT);
    if (OBJ(p.diag)) { o.diag = { at: INT(p.diag.at), done: !!p.diag.done }; if (OBJ(p.diag.res)) o.diag.res = WORDS(p.diag.res, v => v === "1" || v === "0" ? v : ""); }
    if (OBJ(p.th)) o.th = WORDS(p.th, v => Array.isArray(v) ? [INT(v[0]), INT(v[1])] : [0, 0]);
    if (OBJ(p.wu)) o.wu = { n: INT(p.wu.n), done: DAYS(p.wu.done) };
    s.plus = o;
    return s;
  }
  const DAY = 86400000;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = n => String(n).padStart(2, "0");
  const dk = t => { const d = new Date(t); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
  const pc = v => v == null ? "—" : Math.round(v * 100) + "%";
  const num = n => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const pl = (n, a, b, c) => { const x = Math.abs(n) % 100, y = x % 10; return x > 10 && x < 20 ? c : y === 1 ? a : y > 1 && y < 5 ? b : c; };
  const date = t => t ? new Date(t).toLocaleDateString("uk-UA", { day: "numeric", month: "long", year: "numeric" }) : "";
  const dm = t => { const d = new Date(t); return d.getDate() + "." + pad(d.getMonth() + 1); };
  const hrs = m => m >= 60 ? (m / 60).toFixed(1).replace(".", ",").replace(",0", "") + " год" : Math.round(m || 0) + " хв";
  /* Опівдні, щоб переведення годинника не зсувало день. */
  const noon = t => { const d = new Date(t); d.setHours(12, 0, 0, 0); return d.getTime(); };
  const monday = t => noon(t) - (new Date(t).getDay() + 6) % 7 * DAY;

  /* Рівень знань: однакові межі в усьому звіті. */
  const LV = { good: "знає добре", mid: "майже засвоєно", low: "варто повторити", none: "ще не починали" };
  const lv = (a, c) => !a ? "none" : c / a >= .8 ? "good" : c / a >= .6 ? "mid" : "low";
  const BADGES = { first: ["1", "Перший крок"], a100: ["100", "Сотня відповідей"], a500: ["500", "П’ятсот відповідей"], a1000: ["1000", "Тисячник"], s3: ["3", "Три дні поспіль"], s7: ["7", "Тиждень поспіль"],
    s30: ["30", "Місяць поспіль"], goal: ["✓", "Ціль тижня"], t1: ["1", "Перша тема"], t5: ["5", "П’ять тем"], tall: ["★", "Усі теми"], perfect: ["100%", "Бездоганно"], wu7: ["×7", "Сім розминок"], diag: ["план", "Діагностика"], fix10: ["10", "Робота над помилками"] };

  const tip = t => ` data-rtip="${esc(t)}" tabindex="0" role="img" aria-label="${esc(t)}"`;
  const meter = (v, cls, mark) => `<span class="rp-m ${cls || ""}"><i style="width:${Math.max(0, Math.min(1, v || 0)) * 100}%"></i>${mark != null ? `<u style="left:${mark * 100}%"></u>` : ""}</span>`;
  const key = list => `<p class="rp-key">${list.map(([c, t]) => `<span><i class="${c}"></i>${t}</span>`).join("")}</p>`;
  const sec = (cls, title, sub, body) => `<section class="rp-s ${cls}"><header><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ""}</header>${body}</section>`;

  /* ── Обчислення ── */
  function facts(d) {
    const act = d.act || {}, plus = d.plus || {}, days = Object.assign({}, act.days || {});
    for (const k in plus.days || {}) days[k] = Math.max(days[k] || 0, plus.days[k] || 0);
    const ks = Object.keys(days).filter(k => days[k] > 0).sort();
    let best = 0, run = 0, prev = 0;
    ks.forEach(k => { const t = new Date(k + "T12:00:00").getTime(); run = prev && Math.round((t - prev) / DAY) === 1 ? run + 1 : 1; prev = t; best = Math.max(best, run); });
    let cur = 0, t = noon(d.now); if (!days[dk(t)]) t -= DAY; while (days[dk(t)] > 0) { cur++; t -= DAY; }
    const wd = [0, 0, 0, 0, 0, 0, 0]; ks.forEach(k => { wd[(new Date(k + "T12:00:00").getDay() + 6) % 7] += days[k]; });
    const dn = act.dn || {}, span = (from, n) => { let a = 0, c = 0; for (let i = 0; i < n; i++) { const x = dn[dk(noon(d.now) - (from + i) * DAY)]; if (x) { a += x[0]; c += x[1]; } } return { a, c }; };
    const m0 = span(0, 30), m1 = span(30, 30), w = [];
    for (let i = 11; i >= 0; i--) { const st = monday(d.now) - i * 7 * DAY; let a = 0, c = 0; for (let j = 0; j < 7; j++) { const x = dn[dk(st + j * DAY)]; if (x) { a += x[0]; c += x[1]; } } w.push({ st, a, c }); }
    const ta = d.topics.reduce((s, x) => s + x.a, 0), tc = d.topics.reduce((s, x) => s + x.c, 0), za = d.zno.a || 0, zc = d.zno.c || 0;
    return { days, ks, best, cur, wd, weeks: w, m0, m1, ta, tc, za, zc, all: ta + za, ok: tc + zc, acc: ta + za ? (tc + zc) / (ta + za) : null,
      delta: m0.a >= 20 && m1.a >= 20 ? Math.round((m0.c / m0.a - m1.c / m1.a) * 100) : null };
  }

  /* ── Частини звіту ── */
  function hero(d, f) {
    const R = 84, L = 2 * Math.PI * R, v = f.acc || 0;
    const say = !f.all ? "Завдань ще не виконано. Тут з’являться результати після перших занять."
      : `Виконано <b>${num(f.all)}</b> ${pl(f.all, "завдання", "завдання", "завдань")}, із них правильно — <b>${num(f.ok)}</b>.` +
        (f.delta == null ? "" : f.delta > 1 ? ` За останні 30 днів точність зросла на <b>${f.delta}</b> ${pl(f.delta, "пункт", "пункти", "пунктів")}.` : f.delta < -1 ? ` За останні 30 днів точність знизилася на <b>${-f.delta}</b> ${pl(f.delta, "пункт", "пункти", "пунктів")}.` : " За останні 30 днів точність тримається на тому самому рівні.");
    return `<header class="rp-hero"><div class="rp-hi"><p class="rp-sub">Українська мова, клас ${esc(d.cls)}</p><h1>${esc(d.name)}</h1><p class="rp-say">${say}</p><p class="rp-date">Звіт станом на ${date(d.now)}</p></div>
      <div class="rp-ring"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="${R}"/>${f.all ? `<circle class="v" cx="100" cy="100" r="${R}" stroke-dasharray="${v * L} ${L}" transform="rotate(-90 100 100)"/>` : ""}</svg><div><b>${pc(f.acc)}</b><span>правильних відповідей</span></div></div>
      <dl class="rp-fig">${[[hrs((d.act || {}).mins), "час занять, орієнтовно"], [num(f.ks.length), pl(f.ks.length, "день", "дні", "днів") + " із заняттями"], [num(f.cur), pl(f.cur, "день", "дні", "днів") + " поспіль зараз"], [num(f.best), pl(f.best, "день", "дні", "днів") + " — найдовша серія"]].map(([b, s]) => `<div><dd>${b}</dd><dt>${s}</dt></div>`).join("")}</dl></header>`;
  }
  function three(d, f) {
    const all = d.topics.length * 100, n = d.nmt || {}, begun = d.topics.filter(x => x.a).length, full = d.topics.filter(x => x.a >= 100).length, zt = d.zno.total || 1336;
    return `<div class="rp-three">
      <div class="rp-t c1"><h2>Тренажер</h2><b>${num(f.ta)}</b><span>з ${num(all)} завдань</span>${meter(f.ta / all)}<p>${f.ta ? `Правильно ${pc(f.tc / f.ta)}. ` : ""}Почато ${begun} з ${d.topics.length} тем, завершено ${full}.</p></div>
      <div class="rp-t c2"><h2>Завдання ЗНО</h2><b>${num(f.za)}</b><span>з ${num(zt)} завдань</span>${meter(f.za / zt)}<p>${f.za ? `Правильно ${pc(f.zc / f.za)}: ${num(f.zc)} з ${num(f.za)}.` : "Цей розділ ще попереду."}</p></div>
      <div class="rp-t c3"><h2>Симуляції НМТ</h2><b>${n.best || (n.sims ? "—" : 0)}</b><span>${n.best ? "найкращий бал із 200" : n.sims ? "поріг ще не подолано" : "симуляцій пройдено"}</span>${meter(n.best ? (n.best - 100) / 100 : 0)}<p>${n.sims ? `Пройдено ${n.sims} ${pl(n.sims, "симуляцію", "симуляції", "симуляцій")}, різних тестів — ${n.tests}${n.total ? " з " + n.total : ""}.` : "Повний тест на 60 хвилин, як на справжньому НМТ."}</p></div></div>`;
  }
  function calendar(d, f) {
    const W = 18, st = monday(d.now) - (W - 1) * 7 * DAY, vals = []; let o = "", months = "", pm = -1;
    for (let i = 0; i < W * 7; i++) { const t = st + i * DAY; if (t <= noon(d.now)) vals.push(f.days[dk(t)] || 0); }
    const max = Math.max(10, ...vals), step = v => !v ? 0 : Math.min(4, Math.ceil(v / max * 4));
    for (let w = 0; w < W; w++) {
      const m = new Date(st + w * 7 * DAY).getMonth();
      if (m !== pm && w < W - 1) { months += `<text x="${30 + w * 20}" y="12">${["січ", "лют", "бер", "кві", "тра", "чер", "лип", "сер", "вер", "жов", "лис", "гру"][m]}</text>`; } pm = m;
      for (let j = 0; j < 7; j++) { const t = st + (w * 7 + j) * DAY; if (t > noon(d.now)) continue; const v = f.days[dk(t)] || 0; o += `<rect class="q${step(v)}" x="${30 + w * 20}" y="${20 + j * 20}" width="18" height="18" rx="4" data-rtip="${esc(date(t) + ": " + (v ? v + " " + pl(v, "відповідь", "відповіді", "відповідей") : "занять не було"))}"/>`; }
    }
    return `<div class="rp-c"><h3>Дні занять</h3><p class="rp-n">Кожна клітинка — день, кожен стовпчик — тиждень. Що темніше, то більше завдань.</p>
      <svg viewBox="0 0 390 162" class="rp-cal" role="img" aria-label="Календар занять за ${W} тижнів: днів із заняттями ${vals.filter(Boolean).length}">${months}${["пн", "", "ср", "", "пт", "", "нд"].map((x, j) => `<text x="0" y="${34 + j * 20}">${x}</text>`).join("")}${o}</svg>
      <p class="rp-key"><span>немає</span><i class="q0"></i><i class="q1"></i><i class="q2"></i><i class="q3"></i><i class="q4"></i><span>найбільше (${max})</span></p></div>`;
  }
  const nice = m => { const p = Math.pow(10, Math.floor(Math.log10(m))); return [1, 2, 4, 5, 10].map(k => k * p).find(k => k >= m); };
  function weeksBars(f) {
    const W = 420, H = 210, x0 = 42, b = 180, max = nice(Math.max(10, ...f.weeks.map(w => w.a))), bw = (W - x0) / f.weeks.length, y = v => v / max * 156;
    let o = [0, .5, 1].map(k => `<line x1="${x0}" x2="${W}" y1="${b - k * 156}" y2="${b - k * 156}" class="${k ? "g" : "ax"}"/><text x="${x0 - 6}" y="${b - k * 156 + 5}" text-anchor="end">${Math.round(max * k)}</text>`).join("");
    f.weeks.forEach((w, i) => {
      const x = x0 + i * bw + (bw - 18) / 2, h1 = y(w.c), h2 = y(w.a - w.c), g = h1 && h2 ? 2 : 0, top = (X, Y, HH) => { const r = Math.min(4, HH); return `M${X} ${Y + HH}V${Y + r}q0 ${-r} ${r} ${-r}h${18 - 2 * r}q${r} 0 ${r} ${r}V${Y + HH}z`; };
      if (h1) o += h2 ? `<rect class="ok" x="${x}" y="${b - h1}" width="18" height="${h1}"/>` : `<path class="ok" d="${top(x, b - h1, h1)}"/>`;
      if (h2) o += `<path class="no" d="${top(x, b - h1 - h2, Math.max(1, h2 - g))}"/>`;
      o += `<rect class="hit" x="${x0 + i * bw}" y="10" width="${bw}" height="${b - 10}"${tip("Тиждень від " + dm(w.st) + ": " + (w.a ? "виконано " + w.a + ", правильно " + w.c + " (" + pc(w.c / w.a) + ")" : "занять не було"))}/>`;
      if ((f.weeks.length - 1 - i) % 2 === 0) o += `<text x="${x + 9}" y="${H - 10}" text-anchor="middle">${dm(w.st)}</text>`;
    });
    return `<div class="rp-c"><h3>Завдання за тижнями</h3>${key([["ok", "правильно"], ["no", "з помилкою"]])}<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Виконані завдання за 12 тижнів">${o}</svg></div>`;
  }
  function weeksLine(f) {
    const W = 420, H = 210, x0 = 48, b = 180, bw = (W - x0 - 14) / (f.weeks.length - 1), P = f.weeks.map((w, i) => ({ w, i, v: w.a >= 5 ? w.c / w.a : null })).filter(p => p.v != null);
    if (P.length < 2) return `<div class="rp-c"><h3>Точність за тижнями</h3><p class="rp-n">Лінія з’явиться, коли буде щонайменше два тижні занять (від 5 відповідей на тиждень).</p></div>`;
    const X = p => x0 + 6 + p.i * bw, Y = p => b - p.v * 156;
    let o = [0, .5, 1].map(k => `<line x1="${x0}" x2="${W}" y1="${b - k * 156}" y2="${b - k * 156}" class="${k ? "g" : "ax"}"/><text x="${x0 - 6}" y="${b - k * 156 + 5}" text-anchor="end">${k * 100}%</text>`).join("");
    f.weeks.forEach((w, i) => { if ((f.weeks.length - 1 - i) % 2 === 0) o += `<text x="${Math.min(W - 14, X({ i }))}" y="${H - 10}" text-anchor="middle">${dm(w.st)}</text>`; });
    const path = P.map((p, i) => (i ? "L" : "M") + X(p).toFixed(1) + " " + Y(p).toFixed(1)).join(""), z = P[P.length - 1];
    o += `<path class="area" d="${path}L${X(z)} ${b}L${X(P[0])} ${b}z"/><path class="ln" d="${path}"/>` + P.map(p => `<circle class="pt" cx="${X(p)}" cy="${Y(p)}" r="5"/><circle class="hit" cx="${X(p)}" cy="${Y(p)}" r="14"${tip("Тиждень від " + dm(p.w.st) + ": правильно " + pc(p.v) + " (" + p.w.c + " з " + p.w.a + ")")}/>`).join("")
      + `<text class="lab" x="${Math.min(W - 18, X(z))}" y="${Y(z) < 44 ? Y(z) + 24 : Y(z) - 12}" text-anchor="middle">${pc(z.v)}</text>`;
    return `<div class="rp-c"><h3>Точність за тижнями</h3><p class="rp-n">Частка правильних відповідей у тижні, коли було щонайменше 5 відповідей.</p><svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Точність за тижнями">${o}</svg></div>`;
  }
  function work(d, f) {
    const wdn = ["понеділок", "вівторок", "середа", "четвер", "п’ятниця", "субота", "неділя"], mx = Math.max(...f.wd), w0 = f.weeks[11], w1 = f.weeks[10], line = [];
    if (mx) line.push(`Найактивніший день — <b>${wdn[f.wd.indexOf(mx)]}</b>.`);
    if (f.ks.length) line.push(`У середньому <b>${num(f.ks.reduce((s, k) => s + f.days[k], 0) / f.ks.length)}</b> відповідей за день занять.`);
    line.push(`Цього тижня виконано <b>${w0.a}</b>, минулого — <b>${w1.a}</b>.`);
    return sec("s-teal", "Як проходять заняття", line.join(" "), `<div class="rp-g3">${calendar(d, f)}${weeksBars(f)}${weeksLine(f)}</div>`);
  }
  function sections(d) {
    const rows = d.secs.map(s => { const t = d.topics.filter(x => x.sec === s.id), a = t.reduce((n, x) => n + x.a, 0), c = t.reduce((n, x) => n + x.c, 0); return { s, t, a, c, cmp: d.cmp && d.cmp.sec[s.id] }; }).filter(r => r.t.length);
    if (!rows.some(r => r.a)) return "";
    return sec("s-blue", "Розділи мови", "Наскільки впевнено дитина почувається в кожному розділі шкільної програми." + (d.cmp ? " Риска на смужці — середній результат класу." : ""),
      `<div class="rp-c rp-secs">${rows.map(r => `<div><b>${esc(r.s.title)}</b>${r.a ? meter(r.c / r.a, "lv-" + lv(r.a, r.c), r.cmp) : meter(0)}<strong>${pc(r.a ? r.c / r.a : null)}</strong><small>${r.a ? `${num(r.a)} з ${num(r.t.length * 100)} завдань, ${LV[lv(r.a, r.c)]}${r.cmp != null ? `; у класі ${pc(r.cmp)}` : ""}` : "ще не починали"}</small></div>`).join("")}</div>`);
  }
  function strong(d) {
    const st = d.topics.filter(x => x.a >= 10), by = k => (x, y) => k * (y.c / y.a - x.c / x.a) || y.a - x.a;
    const good = st.filter(x => lv(x.a, x.c) === "good").sort(by(1)).slice(0, 6), low = st.filter(x => lv(x.a, x.c) !== "good").sort(by(-1)).slice(0, 6);
    if (!good.length && !low.length) return "";
    const li = (x, c) => `<li><span>${esc(x.title)}<small>${x.c} з ${x.a} правильно</small></span><strong class="${c}">${pc(x.c / x.a)}</strong></li>`;
    return `<div class="rp-two"><section class="rp-s s-green"><header><h2>Що вдається найкраще</h2></header>${good.length ? `<ul class="rp-top">${good.map(x => li(x, "lv-good")).join("")}</ul>` : "<p>Теми з результатом від 80% ще попереду.</p>"}</section>
      <section class="rp-s s-red"><header><h2>Над чим попрацювати</h2></header>${low.length ? `<ul class="rp-top">${low.map(x => li(x, "lv-" + lv(x.a, x.c))).join("")}</ul>` : "<p>Усі розпочаті теми засвоєно добре.</p>"}</section></div>`;
  }
  function topicMap(d, o) {
    const tile = x => { const l = lv(x.a, x.c); return `<div class="rp-tile lv-${l}"><b>${esc(x.title)}</b><strong>${x.a ? pc(x.c / x.a) : ""}</strong>${x.r ? `<span class="rp-dna" aria-hidden="true" style="background:${dna(x.r)}"></span>` : meter(x.a / 100)}
      <small>${x.a ? `${LV[l]}: виконано ${x.a} зі 100, помилок ${x.a - x.c}${x.att > 1 ? `, спроба ${x.att}` : ""}${x.last ? `, востаннє ${dm(x.last)}` : ""}` : LV.none}</small></div>`; };
    const body = d.secs.map(s => { let t = d.topics.filter(x => x.sec === s.id), none = t.filter(x => !x.a); t = t.filter(x => x.a); if (!t.length && !none.length) return "";
      return `<div class="rp-grp"><h3>${esc(s.title)}</h3>${t.length ? `<div class="rp-tiles">${t.map(tile).join("")}</div>` : ""}${none.length ? `<p class="rp-n">Ще не починали (${none.length}): ${none.map(x => esc(x.title)).join("; ")}.</p>` : ""}</div>`; }).join("");
    if (!d.topics.some(x => x.a)) return "";
    const r = d.topics.some(x => x.r);
    return sec("s-plain", "Усі теми тренажера", `У кожній темі 100 завдань. ${r ? "Смужка показує їх по черзі: видно, де були помилки." : "Смужка показує, скільки завдань виконано."}`,
      key([["lv-good", LV.good + " (від 80%)"], ["lv-mid", LV.mid + " (60–79%)"], ["lv-low", LV.low + " (до 60%)"]].concat(r ? [["ok", "смужка: правильно"], ["no", "смужка: помилка"]] : [])) + body);
  }
  /* 100 клітинок теми однією смужкою (градієнт легший за 100 елементів і друкується). */
  function dna(r) {
    const C = { "1": "var(--rp-ok)", "0": "var(--rp-no)", ".": "var(--rp-track)" }, out = []; let i = 0;
    while (i < r.length) { let j = i; while (j < r.length && r[j] === r[i]) j++; out.push(`${C[r[i]] || C["."]} ${i / r.length * 100}% ${j / r.length * 100}%`); i = j; }
    return "linear-gradient(90deg," + out.join(",") + ")";
  }
  function zno(d) {
    const t = (d.zno.topics || []).filter(x => x.a); if (!t.length) return "";
    return sec("s-pink", "Завдання ЗНО за темами", "Справжні завдання минулих років. Теми, за які дитина вже взялася.",
      `<div class="rp-c rp-rows">${t.sort((x, y) => y.a - x.a).map(x => `<div><span>${esc(x.title)}</span>${meter(x.c / x.a, "lv-" + lv(x.a, x.c))}<strong>${pc(x.c / x.a)}</strong><small>${x.c} з ${x.a} правильно; усього в темі ${x.n}</small></div>`).join("")}</div>`);
  }
  function nmt(d) {
    const t = ((d.nmt || {}).rows || []).slice().sort((x, y) => (x.at || 0) - (y.at || 0)); if (!t.length) return "";
    const pos = v => Math.max(0, Math.min(100, v - 100));
    return sec("s-yellow", "Симуляції НМТ", "Бал за офіційною шкалою від 100 до 200. Якщо тест проходили кілька разів, видно останній і найкращий результат.",
      `<div class="rp-c rp-nmt">${key([["n-best", "найкращий"], ["n-last", "останній, якщо він інший"]])}<div class="rp-scale" aria-hidden="true"><i></i><span><em>100</em><em>150</em><em>200</em></span><i></i></div>${t.map(x => `<div><span>${esc(x.title)}<small>${x.n} ${pl(x.n, "спроба", "спроби", "спроб")}${x.at ? ", " + date(x.at) : ""}</small></span>
        <span class="rp-dot">${x.bs ? `<i class="bar" style="width:${pos(x.bs)}%"></i>${x.s && x.s !== x.bs ? `<i class="n-last" style="left:${pos(x.s)}%"></i>` : ""}<i class="n-best" style="left:${pos(x.bs)}%"></i>` : ""}</span>
        <strong>${x.bs || "—"}<small>${x.bs ? `${x.bp} з 45 балів` : "поріг не подолано"}${x.s !== x.bs ? `; останній: ${x.s || "без порогу"}` : ""}</small></strong></div>`).join("")}</div>`);
  }
  function tests(d) {
    if (!d.tests || !d.tests.length) return "";
    const g = x => x >= 10 ? "good" : x >= 7 ? "mid" : "low", t = d.tests.slice().sort((x, y) => y.done - x.done);
    return sec("s-violet", "Моніторингові роботи", `Написано ${t.length} ${pl(t.length, "роботу", "роботи", "робіт")}. Середня оцінка — <b>${(t.reduce((s, x) => s + x.grade, 0) / t.length).toFixed(1).replace(".", ",")}</b> з 12.`,
      `<div class="rp-grades">${t.map(x => `<div><strong class="lv-${g(x.grade)}">${x.grade}</strong><span><b>${esc(x.title)}</b><small>${date(x.done)}, ${x.score} з ${x.max} балів${x.mins ? `, час ${x.mins} хв` : ""}${x.avg != null ? `; середня оцінка класу ${x.avg.toFixed(1).replace(".", ",")}` : ""}</small></span></div>`).join("")}</div>`);
  }
  function habits(d, f) {
    const p = d.plus || {}, out = [], b = Object.keys(p.badges || {}).filter(k => BADGES[k]), fx = d.fix, fa = fx ? fx.done + fx.open : 0, wu = p.wu && p.wu.done ? Object.keys(p.wu.done).length : 0;
    if (fa) out.push(`<div class="rp-c"><h3>Робота над помилками</h3><p class="rp-n">${fx.done === fa ? "Усі помилки виправлено." : `Виправлено ${fx.done} з ${fa}, чекають іще ${fx.open}.`}</p><div class="rp-seg">${fx.done ? `<i class="ok" style="flex:${fx.done}">${fx.done / fa > .12 ? pc(fx.done / fa) : ""}</i>` : ""}${fx.open ? `<i class="no" style="flex:${fx.open}">${fx.open / fa > .12 ? pc(fx.open / fa) : ""}</i>` : ""}</div>${key([["ok", "виправлено"], ["no", "ще відкриті"]])}</div>`);
    const diag = p.diag && p.diag.res ? Object.values(p.diag.res) : null, goal = p.goal && p.goal.w;
    const wk = (() => { const m = monday(d.now); let n = 0; for (let i = 0; i < 7; i++) n += f.days[dk(m + i * DAY)] || 0; return n; })();
    const li = []; if (goal) li.push([`${wk} з ${goal}`, "ціль цього тижня, відповідей"]); if (wu) li.push([wu, pl(wu, "день", "дні", "днів") + " щоденної розминки"]);
    const ex = (p.th || {}).x_exca; if (ex && ex[0]) li.push([pc(ex[1] / ex[0]), "точність у тренуванні винятків (останні " + Math.round(ex[0] / 20) + " " + pl(Math.round(ex[0] / 20), "набір", "набори", "наборів") + " по 20 завдань)"]);
    if (diag && diag.length) li.push([`${diag.filter(v => v === "1").length} з ${diag.length}`, "правильно в діагностиці"]);
    if (li.length) out.push(`<div class="rp-c"><h3>Звички</h3><dl class="rp-li">${li.map(([x, y]) => `<div><dd>${x}</dd><dt>${y}</dt></div>`).join("")}</dl></div>`);
    if (b.length) out.push(`<div class="rp-c"><h3>Нагороди: ${b.length}</h3><ul class="rp-bdg">${b.map(k => `<li><i>${BADGES[k][0]}</i>${BADGES[k][1]}</li>`).join("")}</ul></div>`);
    return out.length ? sec("s-pink", "Наполегливість", "", `<div class="rp-g3">${out.join("")}</div>`) : "";
  }
  function focus(d) {
    const x = d.focus; if (!x || x.timed < 15) return "";
    const s = x.avgSec, time = s < 60 ? Math.round(s) + " с" : (s / 60).toFixed(1).replace(".", ",") + " хв";
    return sec("s-plain", "Уважність під час завдань", `За ${num(x.timed)} відповідями, де вимірювали час. Сайт бачить лише, що сторінка зникла з екрана, а не що дитина робила в цей час. Це привід для розмови, а не оцінка.`,
      `<div class="rp-fo">${[[time, "у середньому на одне завдання"], [pc(x.focus), "часу сторінка була на екрані"], [pc(x.exShare), "відповідей із виходом зі сторінки"], [pc(x.fastShare), "відповідей швидше ніж за 3 секунди"]].map(([b, t]) => `<div class="rp-c"><b>${b}</b><span>${t}</span></div>`).join("")}</div>`);
  }
  function assign(d) {
    if (!d.assign || !d.assign.length) return "";
    return sec("s-blue", "Завдання від учителя", "", `<div class="rp-c rp-rows">${d.assign.map(x => { const late = x.due && x.due < d.now && x.p != null && x.p < 1; return `<div><span>${esc(x.title)}</span>${meter(x.p || 0, x.p >= 1 ? "lv-good" : late ? "lv-low" : "")}<strong>${pc(x.p)}</strong><small>${x.p >= 1 ? "виконано" : late ? "термін минув " + date(x.due) : x.due ? "виконати до " + date(x.due) : "без терміну"}</small></div>`; }).join("")}</div>`);
  }
  function examples(d) {
    if (!d.examples || !d.examples.length) return "";
    return sec("s-red", "Приклади помилок", "Завдання з найслабших тем, у яких була помилка. Правильну відповідь позначено.", d.examples.map(x => `<div class="rp-ex"><h3>${esc(x.title)}</h3><div>${x.items.map(h => `<div class="rp-c task-view">${h}</div>`).join("")}</div></div>`).join(""));
  }
  function advice(d, f) {
    const out = [], low = d.topics.filter(x => x.a >= 10 && lv(x.a, x.c) !== "good").sort((x, y) => x.c / x.a - y.c / y.a).slice(0, 3);
    if (!f.all) out.push(["Почати з діагностики", "Вона складається з одного завдання на кожну тему й підказує, з чого почати."]);
    const late = (d.assign || []).filter(x => x.p != null && x.p < 1); if (late.length) out.push(["Завершити завдання від учителя", late.slice(0, 3).map(x => `«${esc(x.title)}»`).join(", ") + "."]);
    if (low.length) out.push(["Повторити теми", low.map(x => `«${esc(x.title)}»`).join(", ") + ". Спершу теорія, потім 10–15 завдань."]);
    if (d.fix && d.fix.open) out.push(["Виправити помилки", `У розділі «Мої помилки» чекають ${d.fix.open}. Сайт пояснить правило й дасть схожі завдання.`]);
    if (f.all && f.weeks[11].a + f.weeks[10].a < 40) out.push(["Займатися частіше", "Краще 10–15 хвилин щодня, ніж одне довге заняття на тиждень."]);
    if (d.focus && d.focus.timed >= 15 && d.focus.fastShare >= .3) out.push(["Не поспішати", "Багато відповідей дано швидше ніж за 3 секунди. Варто дочитувати завдання до кінця."]);
    if (!out.length) out.push(["Тримати темп", "Розпочаті теми засвоєно добре. Можна братися за наступні."]);
    return sec("s-yellow", "Що робити далі", "", `<ol class="rp-adv">${out.slice(0, 5).map(([b, t]) => `<li><b>${b}</b><span>${t}</span></li>`).join("")}</ol>`);
  }
  const note = d => d.note ? `<section class="rp-s rp-note"><header><h2>Слово вчителя</h2></header><p>${esc(d.note)}</p></section>` : "";

  function html(d, o) {
    o = o || {}; const f = facts(d);
    return `<article class="rp">${hero(d, f)}${three(d, f)}${o.noteHtml || note(d)}${f.all || f.ks.length ? work(d, f) : ""}${sections(d)}${strong(d)}${advice(d, f)}${tests(d)}${nmt(d)}${habits(d, f)}${assign(d)}${focus(d)}${zno(d)}${o.short ? "" : topicMap(d, o)}${examples(d)}</article>`;
  }

  /* Підказка над графіком: мишка, дотик і клавіатура. */
  let box = null;
  function show(el) {
    if (!box) { box = document.createElement("div"); box.className = "rp-tip"; document.body.appendChild(box); }
    box.textContent = el.dataset.rtip; box.hidden = false;
    const r = el.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight;
    box.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + "px"; box.style.top = (r.top - h - 8 > 4 ? r.top - h - 8 : r.bottom + 8) + "px";
  }
  ["pointerover", "focusin", "click"].forEach(ev => document.addEventListener(ev, e => { const el = e.target.closest && e.target.closest("[data-rtip]"); if (el) show(el); else if (box) box.hidden = true; }));
  addEventListener("scroll", () => { if (box) box.hidden = true; }, { passive: true });

  const css = `
.rp { --rp-1: #3350e6; --rp-2: #d6247f; --rp-3: #f2a600; --rp-ok: #0d9f78; --rp-no: #f2553d; --rp-mid: #f2a600; --rp-card: #fff; --rp-ink: #18223a; --rp-mut: #53607a; --rp-line: #d9e0ec; --rp-track: #dfe5f0;
  --b-blue: #e4e9ff; --b-teal: #d3f4ee; --b-pink: #ffe1ef; --b-yellow: #ffedb8; --b-green: #d5f5e3; --b-red: #ffe2db; --b-violet: #ece3ff; --b-plain: #eef2f9; --q1: #b9c5ff; --q2: #8497fb; --q3: #5069ee; --q4: #1f35b8; --on3: #2b1d00;
  color: var(--rp-ink); display: grid; gap: 20px; font-size: 16px; line-height: 1.45; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
DARK
.rp * { box-sizing: border-box; } .rp h1, .rp h2, .rp h3, .rp p, .rp dl, .rp dd, .rp dt, .rp ul, .rp ol { margin: 0; padding: 0; } .rp ul, .rp ol { list-style: none; }
.rp h2 { font-size: 26px; line-height: 1.15; font-weight: 800; letter-spacing: -.025em; } .rp h3 { font-size: 17px; font-weight: 700; line-height: 1.25; } .rp small { font-size: 14px; color: var(--rp-mut); font-weight: 400; }
.rp svg text { font-size: 15px; fill: var(--rp-mut); } .rp svg { width: 100%; height: auto; display: block; overflow: visible; }
.rp-hero { border-radius: 28px; padding: clamp(22px, 4vw, 44px); color: #fff; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 28px 40px; align-items: center;
  background: linear-gradient(rgb(255 255 255 / .09) 1px, transparent 1px) 0 0 / 28px 28px, linear-gradient(90deg, rgb(255 255 255 / .09) 1px, transparent 1px) 0 0 / 28px 28px, #2c46dc; }
.rp-hi { display: grid; gap: 12px; } .rp-sub, .rp-date { font-size: 16px; color: #dfe5ff; } .rp-hero h1 { font-size: clamp(34px, 6.4vw, 68px); line-height: 1; font-weight: 800; letter-spacing: -.04em; overflow-wrap: anywhere; } .rp-say { font-size: clamp(17px, 2.2vw, 21px); max-width: 36em; } .rp-say b { color: #ffe07a; }
.rp-ring { position: relative; width: 220px; } .rp-ring circle { fill: none; stroke: rgb(255 255 255 / .2); stroke-width: 20; } .rp-ring .v { stroke: #ffd447; stroke-linecap: butt; } .rp-ring div { position: absolute; inset: 0; display: grid; place-content: center; text-align: center; }
.rp-ring b { font-size: 54px; line-height: 1; font-weight: 800; letter-spacing: -.04em; } .rp-ring span { font-size: 14px; line-height: 1.2; max-width: 8em; margin: 4px auto 0; }
.rp-fig { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; } .rp-fig div { background: rgb(255 255 255 / .14); border-radius: 16px; padding: 14px 16px; display: grid; align-content: start; } .rp-fig dd { font-size: 30px; line-height: 1.1; font-weight: 800; letter-spacing: -.03em; } .rp-fig dt { font-size: 14px; color: #e8ecff; }
.rp-three { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; } .rp-t { border-radius: 28px; padding: 24px; color: #fff; display: grid; align-content: start; gap: 2px; } .rp-t.c1 { background: #0b7f72; } .rp-t.c2 { background: #c41c72; } .rp-t.c3 { background: #ffc22e; color: #2b1d00; }
.rp-t h2 { font-size: 19px; letter-spacing: -.01em; } .rp-t > b { font-size: 58px; line-height: 1.05; font-weight: 800; letter-spacing: -.045em; } .rp-t .rp-m { margin: 12px 0 10px; height: 12px; background: rgb(255 255 255 / .28); } .rp-t .rp-m i { background: #fff; } .rp-t.c3 .rp-m { background: rgb(43 29 0 / .18); } .rp-t.c3 .rp-m i { background: #2b1d00; } .rp-t p { font-size: 15px; }
.rp-m { position: relative; display: block; height: 12px; border-radius: 6px; background: var(--rp-track); min-width: 0; } .rp-m i { display: block; height: 100%; border-radius: 6px; background: var(--rp-1); } .rp-m u { position: absolute; top: -4px; bottom: -4px; width: 3px; margin-left: -1px; border-radius: 2px; background: var(--rp-ink); box-shadow: 0 0 0 2px var(--rp-card); }
.rp-m.lv-good i { background: var(--rp-ok); } .rp-m.lv-mid i { background: var(--rp-mid); } .rp-m.lv-low i { background: var(--rp-no); }
.rp-s { border-radius: 28px; padding: clamp(18px, 3vw, 30px); display: grid; gap: 18px; align-content: start; min-width: 0; } .rp-s > header { display: grid; gap: 6px; } .rp-s > header p { max-width: 70ch; } .rp-s > p { max-width: 70ch; }
.s-blue { background: var(--b-blue); } .s-teal { background: var(--b-teal); } .s-pink { background: var(--b-pink); } .s-yellow { background: var(--b-yellow); } .s-green { background: var(--b-green); } .s-red { background: var(--b-red); } .s-violet { background: var(--b-violet); } .s-plain { background: var(--b-plain); }
.rp-c { background: var(--rp-card); border-radius: 18px; padding: 18px; display: grid; gap: 10px; align-content: start; min-width: 0; } .rp-n { font-size: 14px; color: var(--rp-mut); }
.rp-g3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 290px), 1fr)); gap: 14px; } .rp-two { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
.rp-key { display: flex; flex-wrap: wrap; gap: 4px 14px; align-items: center; font-size: 14px; color: var(--rp-mut); } .rp-key i { display: inline-block; width: 12px; height: 12px; border-radius: 4px; margin-right: 6px; vertical-align: -1px; } .rp-key > i { margin: 0 -8px 0 0; }
.rp .ok { fill: var(--rp-ok); } .rp .no { fill: var(--rp-no); } .rp i.ok { background: var(--rp-ok); } .rp i.no { background: var(--rp-no); } .rp-key .lv-good { background: var(--rp-ok); } .rp-key .lv-mid { background: var(--rp-mid); } .rp-key .lv-low { background: var(--rp-no); }
.rp .q0 { fill: var(--rp-track); background: var(--rp-track); } .rp .q1 { fill: var(--q1); background: var(--q1); } .rp .q2 { fill: var(--q2); background: var(--q2); } .rp .q3 { fill: var(--q3); background: var(--q3); } .rp .q4 { fill: var(--q4); background: var(--q4); }
.rp line.g { stroke: var(--rp-line); } .rp line.ax { stroke: var(--rp-mut); } .rp .ln { fill: none; stroke: var(--rp-1); stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; } .rp .area { fill: var(--rp-1); opacity: .1; } .rp .pt { fill: var(--rp-1); stroke: var(--rp-card); stroke-width: 2; } .rp svg .lab { font-size: 18px; font-weight: 700; fill: var(--rp-ink); } .rp .hit { fill: transparent; outline-offset: 1px; }
.rp [data-rtip]:hover { filter: brightness(1.12); } .rp .hit:hover { fill: rgb(80 100 160 / .09); }
.rp-secs { gap: 16px; } .rp-secs > div { display: grid; grid-template-columns: minmax(0, 15em) minmax(0, 1fr) 3.4em; gap: 2px 16px; align-items: center; } .rp-secs small { grid-column: 2 / -1; } .rp-secs .rp-m { height: 18px; border-radius: 9px; } .rp-secs .rp-m i { border-radius: 9px; } .rp-secs strong { font-size: 21px; text-align: right; font-variant-numeric: tabular-nums; }
.rp-top { display: grid; gap: 8px; } .rp-top li { background: var(--rp-card); border-radius: 14px; padding: 12px 14px; display: flex; gap: 12px; align-items: center; justify-content: space-between; } .rp-top span { font-weight: 600; min-width: 0; overflow-wrap: anywhere; } .rp-top small { display: block; }
.rp-top strong, .rp-grades strong { flex: none; min-width: 62px; padding: 8px 8px; border-radius: 12px; text-align: center; font-size: 20px; font-weight: 800; line-height: 1.1; } .rp strong.lv-good { background: #0b7a5d; color: #fff; } .rp strong.lv-mid { background: #ffc22e; color: #2b1d00; } .rp strong.lv-low { background: #c9371f; color: #fff; }
.rp-adv { counter-reset: a; display: grid; gap: 10px; } .rp-adv li { counter-increment: a; background: var(--rp-card); border-radius: 16px; padding: 14px 18px 14px 66px; position: relative; display: grid; gap: 2px; min-height: 62px; align-content: center; } .rp-adv li::before { content: counter(a); position: absolute; left: 14px; top: 13px; width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; background: #2c46dc; color: #fff; font-weight: 800; font-size: 18px; } .rp-adv b { font-size: 18px; }
.rp-grades { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap: 12px; } .rp-grades > div { background: var(--rp-card); border-radius: 16px; padding: 14px; display: flex; gap: 14px; align-items: center; } .rp-grades strong { font-size: 32px; min-width: 70px; padding: 12px 6px; } .rp-grades small { display: block; }
.rp-nmt > div:not(.rp-scale), .rp-scale { display: grid; grid-template-columns: minmax(0, 15em) minmax(0, 1fr) 10.5em; gap: 4px 22px; align-items: center; } .rp-nmt small { display: block; } .rp-nmt strong { font-size: 24px; line-height: 1.15; } .rp-scale span { display: flex; justify-content: space-between; font-size: 13px; color: var(--rp-mut); } .rp-scale em { font-style: normal; width: 0; display: flex; justify-content: center; }
.rp-dot { position: relative; height: 12px; border-radius: 6px; background: var(--rp-track); } .rp-dot i { position: absolute; } .rp-dot .bar { left: 0; top: 0; height: 12px; border-radius: 6px; background: var(--rp-3); } .rp-dot .n-best, .rp-dot .n-last { top: -4px; width: 20px; height: 20px; margin-left: -10px; border-radius: 50%; } .rp i.n-best { background: var(--rp-2); border: 3px solid var(--rp-card); } .rp i.n-last { background: var(--rp-card); border: 4px solid var(--rp-1); } .rp-key i.n-best, .rp-key i.n-last { width: 16px; height: 16px; border-radius: 50%; border-width: 3px; vertical-align: -3px; }
.rp-seg { display: flex; gap: 2px; } .rp-seg i { height: 28px; border-radius: 4px; color: #fff; font: 700 14px/28px inherit; font-style: normal; font-weight: 700; line-height: 28px; padding-left: 8px; min-width: 4px; background: var(--rp-ok); } .rp .rp-seg i.ok { background: #0b7a5d; } .rp .rp-seg i.no { background: #c9371f; } .rp-seg i:not(:only-child):empty { padding: 0; }
.rp-li { display: grid; gap: 8px; } .rp-li div { display: flex; gap: 10px; align-items: baseline; } .rp-li dd { font-size: 24px; font-weight: 800; letter-spacing: -.02em; white-space: nowrap; } .rp-li dt { color: var(--rp-mut); font-size: 15px; }
.rp-bdg { display: flex; flex-wrap: wrap; gap: 8px 14px; } .rp-bdg li { display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 600; } .rp-bdg i { font-style: normal; display: grid; place-items: center; min-width: 46px; height: 46px; padding: 0 6px; border-radius: 23px; background: #ffc22e; color: #2b1d00; font-weight: 800; font-size: 14px; } .rp-bdg li:nth-child(3n+2) i { background: #c41c72; color: #fff; } .rp-bdg li:nth-child(3n) i { background: #2c46dc; color: #fff; }
.rp-fo { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; } .rp-fo .rp-c { gap: 2px; } .rp-fo b { font-size: 32px; line-height: 1.1; font-weight: 800; letter-spacing: -.03em; } .rp-fo span { color: var(--rp-mut); font-size: 15px; }
.rp-rows { gap: 14px; } .rp-rows > div { display: grid; grid-template-columns: minmax(0, 20em) minmax(0, 1fr) 3.2em; gap: 0 16px; align-items: center; } .rp-rows span:first-child { font-weight: 600; } .rp-rows strong { text-align: right; font-variant-numeric: tabular-nums; } .rp-rows small { grid-column: 1 / -1; }
.rp-grp { display: grid; gap: 10px; } .rp-grp h3 { font-size: 20px; margin-top: 8px; } .rp-tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr)); gap: 12px; }
.rp-tile { background: var(--rp-card); border-radius: 16px; padding: 14px; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px 12px; align-items: start; align-content: space-between; } .rp-tile > b { font-size: 15px; line-height: 1.25; overflow-wrap: anywhere; } .rp-tile > strong { font-size: 18px; font-weight: 800; line-height: 1; padding: 7px 9px; border-radius: 10px; } .rp-tile.lv-good > strong { background: #0b7a5d; color: #fff; } .rp-tile.lv-mid > strong { background: #ffc22e; color: #2b1d00; } .rp-tile.lv-low > strong { background: #c9371f; color: #fff; } .rp-tile small, .rp-tile .rp-m, .rp-dna { grid-column: 1 / -1; } .rp-dna { height: 14px; border-radius: 5px; }
.rp-ex { display: grid; gap: 10px; } .rp-ex > div { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 12px; } .rp-ex .task-view { border: 0; } .rp-ex ul { padding-left: 18px; list-style: disc; }
.rp-note { background: #2c46dc; color: #fff; } .rp-note p { font-size: 19px; white-space: pre-wrap; overflow-wrap: anywhere; max-width: 60ch; }
.rp-tip { position: fixed; z-index: 90; pointer-events: none; max-width: min(280px, 90vw); background: #18223a; color: #fff; padding: 8px 12px; border-radius: 10px; font-size: 14px; line-height: 1.35; }
@media screen and (max-width: 760px) { .rp { gap: 14px; } .rp-hero, .rp-s, .rp-t { border-radius: 22px; } .rp-hero { grid-template-columns: 1fr; } .rp-ring { width: 190px; justify-self: center; } .rp-fig { grid-template-columns: 1fr 1fr; } .rp-three, .rp-two { grid-template-columns: 1fr; gap: 14px; } .rp h2 { font-size: 23px; } .rp-t h2 { font-size: 18px; }
  .rp-secs > div, .rp-rows > div { grid-template-columns: minmax(0, 1fr) auto; } .rp-secs .rp-m, .rp-rows .rp-m { grid-column: 1 / -1; grid-row: 2; margin: 5px 0 3px; } .rp-secs small { grid-column: 1 / -1; } .rp-nmt > div:not(.rp-scale), .rp-scale { grid-template-columns: 1fr; gap: 8px; padding: 0 8px; } .rp-scale i { display: none; } }
@media print { @page { size: A4; margin: 10mm; } .rp, .rp-s:not(.rp-note), .rp-grp { display: block; } .rp > * + *, .rp-s > * + *, .rp-grp > * + * { margin-top: 10px !important; } .rp-two { display: grid; } .rp-tile { break-inside: avoid; } .noprint { display: none !important; } body { background: #fff !important; } .rp { gap: 10px; font-size: 12px; } .rp + .rp { break-before: page; } .rp-s, .rp-hero, .rp-t { border-radius: 14px; } .rp-s { padding: 14px; gap: 10px; } .rp-c, .rp-tile, .rp-top li, .rp-adv li, .rp-grades > div, .rp-hero, .rp-three, .rp-two, .rp-secs > div, .rp-rows > div { break-inside: avoid; } .rp-s > header, .rp-grp h3, .rp-ex h3 { break-after: avoid; } .rp-tip { display: none; }
  .rp-hero { grid-template-columns: minmax(0, 1fr) auto; padding: 20px; gap: 16px; } .rp-hero h1 { font-size: 38px; } .rp-say { font-size: 14px; } .rp-ring { width: 140px; } .rp-ring b { font-size: 34px; } .rp-ring span { font-size: 10px; } .rp-fig { grid-template-columns: repeat(4, 1fr); } .rp-fig dd { font-size: 20px; } .rp-three { grid-template-columns: repeat(3, 1fr); gap: 10px; } .rp-t { padding: 14px; } .rp-t > b { font-size: 34px; } .rp-two { grid-template-columns: 1fr 1fr; gap: 10px; } .rp h2 { font-size: 18px; } .rp h3, .rp-grp h3 { font-size: 13px; } .rp small, .rp-n, .rp-key, .rp-sub, .rp-date, .rp-t p, .rp-fig dt { font-size: 11px; }
  .rp-g3 { grid-template-columns: repeat(3, 1fr); gap: 8px; } .rp-c { padding: 10px; } .rp-tiles { grid-template-columns: repeat(3, 1fr); gap: 8px; } .rp-tile { padding: 9px; } .rp-tile > b { font-size: 11px; } .rp-tile > strong { font-size: 13px; padding: 5px 6px; } .rp-tile small { font-size: 10px; } .rp-ex > div { grid-template-columns: repeat(3, 1fr); gap: 8px; } .rp-ex .task-view, .rp-ex .task-view * { font-size: 11px !important; line-height: 1.4; } .s-yellow { break-inside: avoid; } .rp-top strong { font-size: 15px; min-width: 48px; } .rp-adv b { font-size: 14px; } .rp-adv li { min-height: 0; padding: 9px 12px 9px 50px; } .rp-adv li::before { width: 26px; height: 26px; left: 12px; top: 9px; font-size: 14px; } .rp-note p { font-size: 14px; } .rp-fo { grid-template-columns: repeat(4, 1fr); } .rp-fo b { font-size: 20px; } .rp-fo span, .rp-li dt, .rp-bdg li { font-size: 11px; } .rp-li dd { font-size: 17px; } .rp-bdg { gap: 5px 10px; } .rp-bdg i { min-width: 28px; height: 28px; font-size: 10px; } .rp-secs, .rp-rows { gap: 8px; } .rp-secs .rp-m { height: 12px; } .rp-secs strong, .rp-nmt strong { font-size: 15px; } .rp-grades strong { font-size: 22px; min-width: 50px; padding: 8px 4px; } }`;
  const dark = `{ --rp-1: #8fa6ff; --rp-2: #ff7db6; --rp-3: #d28e05; --rp-ok: #17ad89; --rp-no: #ee6a53; --rp-mid: #e0a41c; --rp-card: #172038; --rp-ink: #e7ecf7; --rp-mut: #a9b4cc; --rp-line: #2c3756; --rp-track: #2c3756;
  --b-blue: #1b2550; --b-teal: #0f3438; --b-pink: #3d1b36; --b-yellow: #3a2e12; --b-green: #123628; --b-red: #40211f; --b-violet: #2c2352; --b-plain: #131b31; --q1: #33428c; --q2: #4a5fc9; --q3: #7188f5; --q4: #b7c4ff; }`;
  /* На папері завжди світлі кольори. */
  const st = document.createElement("style");
  st.textContent = css.replace("DARK", `@media screen and (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .rp ${dark} }\n@media screen { :root[data-theme="dark"] .rp ${dark} }`);
  document.head.appendChild(st);

  window.MGReport = { html, facts, clean };
})();
