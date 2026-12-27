/* Генератор завдань: для кожної теми детерміновано будує 100 завдань із банку матеріалу. */
(function (root) {
  const TOTAL = 100;
  const VOW = "аеєиіїоуюяАЕЄИІЇОУЮЯ";

  function seedFrom(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  }
  function rngFrom(str) {
    let a = seedFrom(str);
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const ri = (r, n) => Math.floor(r() * n);
  const pick = (r, a) => a[ri(r, a.length)];
  function shuffle(r, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = ri(r, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function sample(r, a, n) { return shuffle(r, a).slice(0, n); }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const q = s => "«" + s + "»";
  const dot = s => /[.!?…]$/.test(s) ? s : s + ".";
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;

  /* One-choice task with options shuffled; `correct` is the index in `opts` before shuffling. */
  function oneTask(r, base, opts, correct) {
    const idx = opts.map((_, i) => i), order = base.keepOrder ? idx : shuffle(r, idx);
    return Object.assign({ t: "one", opts: order.map(i => opts[i]), a: order.indexOf(correct) }, base);
  }

  /* ───────── gap / classification items ───────── */
  function normItems(topic) {
    const groups = topic.groups || {};
    return (topic.items && topic.kind !== "variants" ? topic.items : []).concat(parseRows(topic)).map(x => {
      const g = groups[x[0]];
      if (!g) return null;
      const fills = x[4] !== undefined && x[4] !== "" ? x[4].split("|") : (g.fills || g.cats);
      const it = { g: x[0], grp: g, w: x[1], c: x[2], n: x[3] || "", f: fills };
      if (x[5]) it.p = x[5];
      return g.sep ? Object.assign(it, sepForms(x[1], x[2])) : g.mark ? Object.assign(it, markForms(x[1])) : it;
    }).filter(it => it && it.grp);
  }
  /* Члени речення: виділене {слово} у реченні. kw — саме виділене слово (його називаємо в поясненні). */
  function markForms(w) {
    const m = w.match(/^(.*?)\{(.*?)\}(.*)$/);
    return m ? { h: esc(m[1]) + '<span class="hl">' + esc(m[2]) + "</span>" + esc(m[3]), kw: m[2] } : {};
  }
  /* Розбір речення: «[Над річкою]4{де?} [пливе]1 [туман]0.» — у дужках член речення, цифра — його роль
     (0 підмет, 1 присудок, 2 означення, 3 додаток, 4 обставина), у фігурних дужках — питання. */
  const ROLE = ["підмет", "присудок", "означення", "додаток", "обставина"];
  const ROLE_Q = ["хто? що?", "що робить? що зробив?", "який? чий?", "кого? чого? кому? чим? про що?", "де? коли? як?"];
  function parseSent(s) {
    const re = /\[([^\]]+)\](\d)(?:\{([^}]*)\})?/g, parts = [];
    let last = 0, m;
    while ((m = re.exec(s))) {
      if (m.index > last) parts.push({ t: s.slice(last, m.index) });
      parts.push({ t: m[1], r: +m[2], q: m[3] || "" });
      last = re.lastIndex;
    }
    if (last < s.length) parts.push({ t: s.slice(last) });
    return parts;
  }
  const plainOf = parts => parts.map(p => p.t).join("");
  const LEGEND = '<span class="mleg">' + ROLE.map((r, i) => '<span class="m' + i + '">' + r + "</span>").join(" ") + "</span>";
  const parseHtml = parts => '<span class="mline">' + parts.map(p => p.r == null ? esc(p.t) : '<span class="m' + p.r + '">' + esc(p.t) + "</span>").join("") + "</span>" + LEGEND;
  /* Питання від головного слова до залежного: «пливе (де?) над річкою», «туман (що робить?) пливе». */
  function askFrom(parts, j) {
    const segs = parts.filter(x => x.r != null), p = parts[j], k = segs.indexOf(p), q = p.q || ROLE_Q[p.r];
    let head = null;
    if (p.r === 0) return "відповідає на питання " + q + " і називає, про кого чи про що йдеться в реченні";
    if (p.r === 1) head = segs.find(x => x.r === 0);
    else if (p.r === 3 || p.r === 4) head = segs.find(x => x.r === 1);
    else {
      const nx = segs[k + 1];
      const pv = segs[k - 1];
      if (nx && nx.r === 0 || nx && nx.r === 3 && !/^(чого|чий|чия|чиє|чиї|чиїми)\?$/.test(q) || nx && nx.r === 4 && !pv) head = nx;
      else if (pv && pv.r === 1 && !/роби/.test(pv.q)) head = pv; /* «столиця (чия?) України» */
      else if (nx && nx.r !== 1) head = nx;
      else for (let i = k - 1; i >= 0; i--) if (segs[i].r !== 2 && segs[i].r !== 1) { head = segs[i]; break; }
    }
    const first = parts.find(x => x.t.trim()), low = x => x === first && !PROPER.test(x.t) ? x.t[0].toLowerCase() + x.t.slice(1) : x.t;
    return head ? low(head) + " (" + q + ") " + low(p) : "відповідає на питання " + q;
  }
  const PROPER = /^(Київ|Оксана|Андрій|Олена|Україна|Соломія|Марко|Денис|Марічка|Ярослав|Настя|Оленка|Тарас|Іринка)/;
  function parseRows(topic) {
    const P = topic.parse; if (!P) return [];
    const rows = [];
    P.sents.forEach(s => {
      const parts = parseSent(s), ph = parseHtml(parts);
      parts.forEach((p, j) => {
        if (p.r == null) return;
        const c = P.map ? P.map[p.r] : p.r;
        if (c == null || c < 0) return;
        const raw = parts.map((x, k) => k === j ? "{" + x.t + "}" : x.t).join("");
        const why = (P.map && P.map[p.r] !== p.r ? ROLE[p.r] + ": " : "") + askFrom(parts, j);
        rows.push([P.g, raw, c, why, "", ph]);
      });
    });
    return rows;
  }
  /* Завдання на розбір цілого речення: розподілити всі члени речення й знайти граматичну основу. */
  function parseGens(topic) {
    const P = topic.parse, grp = topic.groups[P.g];
    const S = P.sents.map(s => { const parts = parseSent(s); return { s, parts, segs: parts.filter(p => p.r != null) }; });
    const gens = [];
    const okFull = S.filter(x => x.segs.length >= 3);
    if (okFull.length) gens.push(function parse(r) {
      const x = pick(r, okFull), cats = x.segs.map(p => P.map ? P.map[p.r] : p.r);
      if (cats.some(c => c == null || c < 0)) return null;
      return { use: [{ w: plainOf(x.parts) }], t: "sort", key: "PS" + x.s, src: x.segs.map((p, k) => ({ g: P.g, c: cats[k], w: x.parts.map(y => y === p ? "{" + y.t + "}" : y.t).join("") })),
        q: P.sortQ || "Визначте, яким членом речення є кожне слово (сполучення слів).", big: esc(plainOf(x.parts)),
        cats: grp.cats.map(esc), items: x.segs.map((p, k) => ({ html: esc(p.t), c: cats[k] })), note: parseHtml(x.parts) };
    });
    const base = S.filter(x => x.segs.filter(p => p.r === 0).length === 1 && x.segs.filter(p => p.r === 1).length === 1 && x.segs.length >= 3);
    if (base.length) gens.push(function gbase(r) {
      const x = pick(r, base), segs = x.segs, ord = (a, b) => segs.indexOf(a) - segs.indexOf(b);
      const pair = (a, b) => [a, b].sort(ord).map(p => p.t).join(" ");
      const sub = segs.find(p => p.r === 0), pr = segs.find(p => p.r === 1);
      const right = pair(sub, pr), wrong = new Set();
      segs.forEach(a => segs.forEach(b => { if (a !== b && !(a.r <= 1 && b.r <= 1)) { const w = pair(a, b); if (w !== right) wrong.add(w); } }));
      const ws = sample(r, [...wrong], 3);
      if (ws.length < 2) return null;
      return oneTask(r, { use: [{ w: plainOf(x.parts) }], key: "GB" + x.s, src: [{ g: P.g, c: P.map ? P.map[0] : 0, w: x.s }], q: "Укажіть граматичну основу речення.", big: esc(plainOf(x.parts)),
        note: "Граматична основа — <b>" + esc(right) + "</b>: підмет <b>" + esc(sub.t) + "</b> (" + esc(sub.q || ROLE_Q[0]) + "), присудок <b>" + esc(pr.t) + "</b>. " + parseHtml(x.parts) }, [right].concat(ws).map(esc), 0);
    });
    return gens;
  }
  /* Відокремлені члени речення: зворот у {фігурних дужках} разом із правильними розділовими знаками.
     c = 0 — відокремлюємо (знаки в дужках), c = 1 — не відокремлюємо. Будуємо обидва записи речення:
     ff[0] — з відокремленням, ff[1] — без нього; h — речення без цих знаків із виділеним зворотом. */
  function sepForms(w, c) {
    const m = w.match(/^(.*?)\{(.*?)\}(.*)$/);
    if (!m) return {};
    const b = m[1], inner = m[2], a = m[3];
    const core = inner.replace(/^\s*[,—–]\s*/, "").replace(/\s*[,—–]\s*$/, "");
    const s1 = b && !/\s$/.test(b) ? " " : "", s2 = a && !/^[\s.,!?…:;)]/.test(a) ? " " : "";
    const plain = b + s1 + core + s2 + a;
    let sep = b + inner + a;
    if (c !== 0) {
      const end = /^\s*(\([^)]*\))?\s*[.!?…]*\s*$/.test(a) || /^\s*[,;:—–]/.test(a);
      sep = (b.trim() ? b.replace(/\s+$/, "") + ", " : "") + core + (end ? a : "," + (/^\s/.test(a) ? a : " " + a));
    }
    return { w: plain, h: esc(b) + s1 + '<span class="hl">' + esc(core) + "</span>" + s2 + esc(a), ff: [sep, plain], f: ["", ""] };
  }
  const markStress = s => esc(s).replace(/([а-яґєії])([АЕЄИІЇОУЮЯ])/g, (m, a, v) => a + '<span class="st">' + v.toLowerCase() + "</span>");
  const gapHtml = it => it.h ? it.h : it.grp.cls ? (it.grp.stress ? markStress(it.w) : esc(it.w)) : esc(it.w).replace("_", '<span class="gap">…</span>');
  /* Прибираємо подвійні пробіли, що лишаються, коли на місці пропуску нічого не вставляємо (тема «Тире»). */
  /* У групах forms після пропуску в дужках стоїть підказка (початкова форма) — у готовому реченні її не показуємо. */
  const full = (it, k) => it.ff ? it.ff[k] : it.grp.forms ? it.w.replace(/_( \([^\d)][^)]*\))?/, it.f[k]) : it.w.replace("_", it.f[k]).replace(/ {2,}/g, " ");
  const fullHtml = (it, k) => esc(full(it, k));
  const labelOf = (it, k) => it.grp.cats[k];
  const wordOf = i => i.grp.cls ? (i.kw || i.w) : full(i, i.c);
  function explain(it) {
    /* grp.forms — варіанти відповіді самі є формами слова (без спільних категорій). */
    const right = it.grp.forms ? it.f[it.c] : it.grp.cls ? (it.kw || it.w) + " — " + (it.grp.pre || "") + it.grp.cats[it.c] : full(it, it.c);
    /* grp.own — у групі до кожного слова дописано власну причину: показуємо лише її, без загального правила теми. */
    if (it.n && it.grp.own) return "<b>" + esc(right) + "</b> — " + esc(dot(it.n)) + (it.p ? " " + it.p : "");
    return "<b>" + esc(right) + "</b>" + (it.n ? " — " + esc(dot(it.n)) : it.grp.cls && !/[.!?…]$/.test(right) ? "." : "") + " " + esc(it.grp.rule);
  }
  /* Перелік правильних прикладів у поясненні. Речення (grp.lines) вже мають власні крапки. */
  function listNote(list, grp) {
    const b = list.map(i => "<b>" + esc(wordOf(i)) + "</b>");
    return grp.lines ? b.join(" ") + " " : b.join(", ") + ". ";
  }
  /* Перелік слів із причинами: для груп own — причина біля кожного слова, інакше — слова й загальне правило. */
  function whyList(list, grp) {
    if (grp.own && list.every(i => i.n)) return list.map(i => "<b>" + esc(wordOf(i)) + "</b> — " + esc(i.n)).join("; ") + ".";
    return listNote(list, grp) + esc(grp.rule);
  }
  function wrongK(r, it) {
    const ks = it.f.map((_, k) => k).filter(k => k !== it.c && full(it, k) !== full(it, it.c));
    return ks.length ? pick(r, ks) : -1;
  }

  /* Звідки взято завдання: група, правильна категорія й приклад. Потрібно для схожих завдань у роботі над помилками. */
  const S = list => list.map(i => ({ g: i.g, c: i.c, w: i.w, n: i.n }));
  /* small — менші набори (речення не повторюємо, тож їх треба берегти); рядки по три приклади тоді не складаємо. */
  function gapGens(items, small) {
    const byG = {};
    items.forEach(it => { (byG[it.g] = byG[it.g] || []).push(it); });
    const gids = Object.keys(byG);
    const spellIt = items.filter(it => !it.grp.cls);
    const spellG = gids.filter(g => !byG[g][0].grp.cls && byG[g].length >= 4);
    const multiG = gids.filter(g => !byG[g][0].grp.mono && new Set(byG[g].map(i => i.c)).size >= 2 && byG[g].length >= 6);
    const gens = [];

    gens.push(function letter(r) {
      const it = pick(r, items);
      const head = it.grp.cls ? it.grp.ask : it.grp.ask;
      return oneTask(r, { use: [it], key: "L" + it.w, src: S([it]), q: head, big: gapHtml(it), note: explain(it) },
        (it.grp.forms ? it.f : it.grp.cats).map(esc), it.c);
    });
    if (multiG.length) gens.push(function sort(r) {
      const g = pick(r, multiG), pool = byG[g];
      const chosen = sample(r, pool, Math.min(small ? 4 : 5, pool.length));
      if (new Set(chosen.map(i => i.c)).size < 2) return null;
      return { use: chosen, t: "sort", key: "S" + chosen.map(i => i.w).sort().join("|"), src: S(chosen), q: pool[0].grp.sortQ || (pool[0].grp.cls ? "Розподіліть приклади за групами." : "Розподіліть слова за групами: що треба вставити?"),
        cats: pool[0].grp.cats.map(esc), items: chosen.map(i => ({ html: gapHtml(i), c: i.c })),
        note: pool[0].grp.own ? whyList(chosen, pool[0].grp) : chosen.map(i => "<b>" + esc(wordOf(i)) + "</b> — " + esc(i.grp.cats[i.c])).join("; ") + ". " + esc(pool[0].grp.rule) };
    });
    if (spellIt.length) gens.push(function spell(r) {
      const it = pick(r, spellIt);
      const forms = [], seen = new Set();
      it.f.forEach((_, k) => { const s = full(it, k); if (!seen.has(s)) { seen.add(s); forms.push({ s, k }); } });
      if (forms.length < 2) return null;
      return oneTask(r, { use: [it], key: "W" + it.w, src: S([it]), q: it.grp.spellQ || "Укажіть правильно написаний варіант.", note: explain(it) },
        forms.map(x => esc(x.s)), forms.findIndex(x => x.k === it.c));
    });
    if (spellG.length) gens.push(function hunt(r) {
      const g = pick(r, spellG), chosen = sample(r, byG[g], 4), bad = ri(r, 4);
      const k = wrongK(r, chosen[bad]); if (k < 0) return null;
      const opts = chosen.map((it, i) => i === bad ? fullHtml(it, k) : fullHtml(it, it.c));
      return { use: chosen, t: "one", key: "H" + chosen.map(i => i.w).join("|"), src: S([chosen[bad]]), q: chosen[0].grp.huntQ || "У якому варіанті допущено помилку?", opts, a: bad,
        note: "Помилка: " + esc(dot(full(chosen[bad], k))) + " Правильно: " + explain(chosen[bad]) };
    });
    if (multiG.length) gens.push(function multi(r) {
      const g = pick(r, multiG), chosen = sample(r, byG[g], small ? 5 : 6);
      const k = pick(r, chosen).c, a = chosen.map((it, i) => it.c === k ? i : -1).filter(i => i >= 0);
      if (a.length < 1 || a.length >= chosen.length) return null;
      const grp = chosen[0].grp;
      return { use: chosen, t: "multi", key: "M" + k + chosen.map(i => i.w).sort().join("|"), src: S(chosen),
        q: grp.multiQ ? grp.multiQ.replace("{c}", esc(grp.cats[k])) : grp.cls ? "Позначте всі приклади, де " + esc(grp.cats[k]) + "." : "Позначте всі варіанти, де треба вставити " + q(esc(grp.cats[k])) + ".",
        opts: chosen.map(gapHtml), a, note: whyList(chosen.filter(i => i.c === k), grp) };
    });
    if (spellIt.length) gens.push(function tf(r) {
      const it = pick(r, spellIt), ok = r() < 0.5;
      const k = ok ? it.c : wrongK(r, it); if (k < 0) return null;
      return oneTask(r, { use: [it], key: "T" + full(it, k), src: S([it]), q: it.grp.tfQ || "Чи правильно написано?", big: fullHtml(it, k), note: explain(it), keepOrder: true },
        ["Правильно", "З помилкою"], ok ? 0 : 1);
    });
    if (multiG.length) gens.push(function odd(r) {
      const g = pick(r, multiG), pool = byG[g];
      const cs = [...new Set(pool.map(i => i.c))], A = pick(r, cs);
      const As = pool.filter(i => i.c === A), Bs = pool.filter(i => i.c !== A);
      if (As.length < 3 || !Bs.length) return null;
      const chosen = sample(r, As, 3).concat([pick(r, Bs)]);
      const order = shuffle(r, [0, 1, 2, 3]), b = order.indexOf(3);
      const grp = pool[0].grp, oddIt = chosen[3];
      return { use: chosen, t: "one", key: "O" + chosen.map(i => i.w).sort().join("|"), src: S(chosen),
        q: grp.oddQ ? grp.oddQ.replace("{o}", esc(grp.cats[oddIt.c])) : grp.cls ? "Який приклад зайвий у цьому ряду?" : "Знайдіть зайве: де треба вставити інше?",
        opts: order.map(i => gapHtml(chosen[i])), a: b,
        note: grp.own && oddIt.n ? "Зайве — <b>" + esc(wordOf(oddIt)) + "</b> (" + esc(grp.cats[oddIt.c]) + "): " + esc(dot(oddIt.n)) + " В інших — " + esc(grp.cats[A]) + ": " + whyList(chosen.slice(0, 3), grp)
          : "Зайве — <b>" + esc(wordOf(oddIt)) + "</b> (" + esc(grp.cats[oddIt.c]) + "), в інших — " + esc(grp.cats[A]) + ". " + esc(grp.rule) };
    });
    if (spellG.length) gens.push(function onlyRight(r) {
      const g = pick(r, spellG), chosen = sample(r, byG[g], 4), good = ri(r, 4);
      const opts = [];
      for (let i = 0; i < 4; i++) {
        if (i === good) opts.push(fullHtml(chosen[i], chosen[i].c));
        else { const k = wrongK(r, chosen[i]); if (k < 0) return null; opts.push(fullHtml(chosen[i], k)); }
      }
      return { use: chosen, t: "one", key: "R" + chosen.map(i => i.w).join("|"), src: S(chosen), q: chosen[0].grp.rightQ || "Укажіть варіант, написаний правильно.", opts, a: good, note: explain(chosen[good]) };
    });
    if (multiG.length && !(small && items.every(i => i.grp.lines))) gens.push(function row(r) {
      const g = pick(r, multiG), pool = byG[g];
      const cs = [...new Set(pool.map(i => i.c))], A = pick(r, cs);
      const As = pool.filter(i => i.c === A), Bs = pool.filter(i => i.c !== A);
      if (As.length < 6 || Bs.length < 3) return null;
      const used = new Set(), take = (arr, n) => { const res = sample(r, arr.filter(i => !used.has(i)), n); res.forEach(i => used.add(i)); return res; };
      const rows = [take(As, 3)];
      for (let k = 0; k < 3; k++) { const bs = take(Bs, 1 + ri(r, 2)); const as = take(As, 3 - bs.length); if (bs.length < 1 || as.length + bs.length < 3) return null; rows.push(shuffle(r, as.concat(bs))); }
      const order = shuffle(r, [0, 1, 2, 3]);
      const grp = pool[0].grp;
      return { use: [].concat(...rows), t: "one", key: "Rw" + A + rows[0].map(i => i.w).sort().join("|"), src: S([].concat(...rows)),
        q: grp.rowQ ? grp.rowQ.replace("{c}", esc(grp.cats[A])) : grp.cls ? "У якому рядку всі приклади — " + esc(grp.cats[A]) + "?" : "У якому рядку в усіх словах треба вставити " + q(esc(grp.cats[A])) + "?",
        opts: order.map(i => grp.lines ? rows[i].map(x => '<span class="ln">' + gapHtml(x) + "</span>").join("") : rows[i].map(gapHtml).join(", ")), a: order.indexOf(0), wide: true,
        note: whyList(rows[0], grp) };
    });
    /* Пояснення правила (групи з позначкою why): чому слово написано саме так. */
    const whyIt = items.filter(it => it.grp.why);
    if (whyIt.length) {
      const whyLabel = (g, k) => g.why + " — " + g.cats[k];
      const allWhy = [];
      whyIt.forEach(it => { const l = whyLabel(it.grp, it.c); if (!allWhy.includes(l)) allWhy.push(l); });
      const whyNote = it => "<b>" + esc(it.w) + "</b>: " + esc(it.n || whyLabel(it.grp, it.c)) + ".";
      gens.push(function whyMix(r) {
        const it = pick(r, whyIt), right = whyLabel(it.grp, it.c);
        const wrong = sample(r, allWhy.filter(l => l !== right), 3);
        if (wrong.length < 2) return null;
        return oneTask(r, { use: [it], key: "Y" + it.w, src: S([it]), q: "Чому так пишемо?", big: esc(it.w), note: whyNote(it) }, [right].concat(wrong).map(esc), 0);
      });
      gens.push(function whyTf(r) {
        const it = pick(r, whyIt), ok = r() < 0.5, right = whyLabel(it.grp, it.c);
        const shown = ok ? right : pick(r, allWhy.filter(l => l !== right));
        return oneTask(r, { use: [it], key: "YT" + it.w + shown, src: S([it]), q: "Чи правильно пояснено написання?", big: "<b>" + esc(it.w) + "</b><br>" + esc(shown), note: whyNote(it), keepOrder: true },
          ["Правильно", "Неправильно"], ok ? 0 : 1);
      });
    }
    return gens;
  }

  /* ───────── variants ───────── */
  function variantGens(topic) {
    const V = topic.items.map(x => ({ ok: x[0], bad: x[1], n: x[2] || "" }));
    const ex = v => "Правильно: <b>" + esc(v.ok) + "</b>" + (v.n ? " (" + esc(v.n.replace(/\.$/, "")) + ")." : ".");
    return [
      function choose(r) { const v = pick(r, V); return oneTask(r, { use: [{ w: v.ok }], key: "C" + v.ok, q: "Укажіть правильний варіант.", note: ex(v) }, [v.ok].concat(v.bad).map(esc), 0); },
      function hunt(r) {
        const ch = sample(r, V, 4), b = ri(r, 4);
        return { use: ch.map(v => ({ w: v.ok })), t: "one", key: "H" + ch.map(v => v.ok).join("|"), q: "У якому варіанті є помилка?", opts: ch.map((v, i) => esc(i === b ? pick(r, v.bad) : v.ok)), a: b, note: ex(ch[b]) };
      },
      function tf(r) {
        const v = pick(r, V), ok = r() < 0.5, s = ok ? v.ok : pick(r, v.bad);
        return oneTask(r, { use: [{ w: v.ok }], key: "T" + s, q: "Чи правильно написано?", big: esc(s), note: ex(v), keepOrder: true }, ["Правильно", "З помилкою"], ok ? 0 : 1);
      },
      function right(r) {
        const ch = sample(r, V, 4), g = ri(r, 4);
        return { use: ch.map(v => ({ w: v.ok })), t: "one", key: "R" + ch.map(v => v.ok).join("|"), q: "Укажіть варіант без помилки.", opts: ch.map((v, i) => esc(i === g ? v.ok : pick(r, v.bad))), a: g, note: ex(ch[g]) };
      },
      function multi(r) {
        const ch = sample(r, V, 6), flags = ch.map(() => r() < 0.5);
        const a = flags.map((f, i) => f ? i : -1).filter(i => i >= 0);
        if (a.length < 1 || a.length > 5) return null;
        return { use: ch.map(v => ({ w: v.ok })), t: "multi", key: "M" + ch.map((v, i) => (flags[i] ? "+" : "-") + v.ok).sort().join("|"), q: "Позначте всі варіанти без помилок.",
          opts: ch.map((v, i) => esc(flags[i] ? v.ok : pick(r, v.bad))), a, note: ch.filter((_, i) => !flags[i]).map(v => "<b>" + esc(v.ok) + "</b>").join(", ") + " — так правильно пишемо варіанти з помилками." };
      }
    ];
  }

  /* ───────── pairs ───────── */
  function pairGens(topic) {
    const P = topic.pairs.map(p => ({ a: p[0], b: p[1] }));
    const ant = !!topic.antonym, phr = !!topic.phrase, L = topic.pq || null;
    const distinctB = (r, n) => { const out = [], seen = new Set(); for (const p of shuffle(r, P)) { if (!seen.has(p.b) && !out.some(o => o.a === p.a)) { seen.add(p.b); out.push(p); } if (out.length === n) break; } return out; };
    const S = (topic.synonyms || []).map(p => ({ a: p[0], b: p[1] }));
    const gens = [
      function match(r) {
        const ch = L ? distinctB(r, 4) : sample(r, P, 4); if (ch.length < 4) return null;
        const right = shuffle(r, ch.map((p, i) => ({ html: esc(p.b), li: i })));
        return { t: "match", key: "P" + ch.map(p => p.a).sort().join("|"),
          q: L ? L.match : ant ? "Поєднайте слова-антоніми." : phr ? "Поєднайте фразеологізм з його значенням." : "Поєднайте слово з його значенням.",
          left: ch.map(p => esc(p.a)), right, note: ch.map(p => "<b>" + esc(p.a) + "</b> — " + esc(p.b)).join("; ") + "." };
      },
      function ab(r) {
        const p = pick(r, P);
        const others = L ? distinctB(r, 12).filter(x => x !== p && x.b !== p.b).slice(0, 3) : sample(r, P.filter(x => x !== p && x.b !== p.b), 3);
        if (others.length < 2) return null;
        return oneTask(r, { key: "A" + p.a, q: L ? L.ab : ant ? "Доберіть антонім до слова." : phr ? "Що означає фразеологізм?" : "Що означає слово?", big: esc(p.a),
          note: "<b>" + esc(p.a) + "</b> — " + esc(p.b) + "." }, [p.b].concat(others.map(x => x.b)).map(esc), 0);
      },
      function ba(r) {
        const p = pick(r, P), others = sample(r, P.filter(x => x !== p && x.a !== p.a && (!L || x.b !== p.b)), 3);
        return oneTask(r, { key: L ? "B" + p.b + "|" + p.a : "B" + p.b, q: L ? L.ba : ant ? "Доберіть антонім до слова." : phr ? "Який фразеологізм має таке значення?" : "Яке слово має таке значення?", big: esc(p.b),
          note: "<b>" + esc(p.a) + "</b> — " + esc(p.b) + "." }, [p.a].concat(others.map(x => x.a)).map(esc), 0);
      },
      function tf(r) {
        const p = pick(r, P), ok = r() < 0.5, b = ok ? p.b : pick(r, P.filter(x => x !== p && (!L || x.b !== p.b))).b;
        return oneTask(r, { key: "T" + p.a + b, keepOrder: true,
          q: L ? L.tf : ant ? "Чи є ці слова антонімами?" : phr ? "Чи правильно пояснено фразеологізм?" : "Чи правильно пояснено значення?",
          big: ant ? esc(p.a) + " — " + esc(b) : "<b>" + esc(p.a) + "</b> — " + esc(b), note: "<b>" + esc(p.a) + "</b> — " + esc(p.b) + "." },
          ant ? ["Так", "Ні"] : ["Правильно", "Неправильно"], ok ? 0 : 1);
      }
    ];
    if (L && L.multi) gens.push(function multiB(r) {
      const ch = sample(r, P, 6), target = pick(r, ch).b, a = ch.map((p, i) => p.b === target ? i : -1).filter(i => i >= 0);
      if (a.length < 1 || a.length > 5) return null;
      return { t: "multi", key: "MB" + target + ch.map(p => p.a).sort().join("|"), q: L.multi.replace("{b}", esc(target)),
        opts: ch.map(p => esc(p.a)), a, note: ch.map(p => "<b>" + esc(p.a) + "</b> — " + esc(p.b)).join("; ") + "." };
    });
    if (phr) gens.push(function order(r) {
      const p = pick(r, P.filter(x => x.a.split(" ").length >= 3));
      return { t: "order", key: "Or" + p.a, q: "Складіть фразеологізм зі значенням " + q(esc(p.b)) + ".", items: p.a.split(" "), note: "<b>" + esc(p.a) + "</b> — " + esc(p.b) + "." };
    });
    if (ant && S.length) {
      gens.push(function odd(r) {
        const ch = sample(r, P, 3), s = pick(r, S);
        const all = ch.concat([s]), order = shuffle(r, [0, 1, 2, 3]);
        return { t: "one", key: "O" + s.a + ch.map(p => p.a).sort().join("|"), q: "Яка пара слів НЕ є антонімами?",
          opts: order.map(i => esc(all[i].a) + " — " + esc(all[i].b)), a: order.indexOf(3),
          note: "<b>" + esc(s.a) + " — " + esc(s.b) + "</b> — це синоніми (близькі за значенням)." };
      });
      gens.push(function multi(r) {
        const na = 2 + ri(r, 3), ch = sample(r, P, na).map(p => ({ p, ant: true })).concat(sample(r, S, 6 - na).map(p => ({ p, ant: false })));
        const mix = shuffle(r, ch);
        return { t: "multi", key: "M" + mix.map(x => x.p.a).sort().join("|"), q: "Позначте всі пари антонімів.",
          opts: mix.map(x => esc(x.p.a) + " — " + esc(x.p.b)), a: mix.map((x, i) => x.ant ? i : -1).filter(i => i >= 0),
          note: "Синоніми: " + mix.filter(x => !x.ant).map(x => esc(x.p.a) + " — " + esc(x.p.b)).join("; ") + "." };
      });
    }
    return gens;
  }

  /* ───────── stress ───────── */
  function parseStress(w) {
    let pos = -1; const vs = [];
    for (let i = 0; i < w.length; i++) {
      const ch = w[i];
      if (VOW.includes(ch)) { vs.push(i); if (ch !== ch.toLowerCase() && pos < 0) pos = i; }
    }
    return { low: w.toLowerCase(), pos, vs };
  }
  const stressHtml = (low, p) => esc(low.slice(0, p)) + '<span class="st">' + esc(low[p]) + "</span>" + esc(low.slice(p + 1));
  function stressGens(topic) {
    const W = topic.words.map(parseStress).filter(x => x.pos >= 0);
    const multiVow = W.filter(x => x.vs.length >= 2);
    const wrongPos = (r, x) => pick(r, x.vs.filter(v => v !== x.pos));
    const ex = x => "Правильно: <b>" + stressHtml(x.low, x.pos) + "</b>.";
    const sylCat = n => n <= 2 ? 0 : n === 3 ? 1 : 2;
    const CATS = ["2 склади", "3 склади", "4 і більше"];
    return [
      function choose(r) {
        const x = pick(r, multiVow), wr = sample(r, x.vs.filter(v => v !== x.pos), 2);
        return oneTask(r, { key: "C" + x.low, q: "Укажіть слово з правильним наголосом.", note: ex(x) }, [x.pos].concat(wr).map(p => stressHtml(x.low, p)), 0);
      },
      function hunt(r) {
        const ch = sample(r, multiVow, 4), b = ri(r, 4);
        return { t: "one", key: "H" + ch.map(x => x.low).join("|"), q: "У якому слові наголос позначено НЕПРАВИЛЬНО?",
          opts: ch.map((x, i) => stressHtml(x.low, i === b ? wrongPos(r, x) : x.pos)), a: b, note: ex(ch[b]) };
      },
      function syl(r) {
        const x = pick(r, W), n = x.vs.length;
        const opts = [...new Set([n, n + 1, Math.max(1, n - 1), n + 2])].slice(0, 4).sort((a, b) => a - b);
        return { t: "one", key: "Y" + x.low, q: "Скільки складів у слові?", big: esc(x.low), opts: opts.map(String), a: opts.indexOf(n), note: "У слові " + n + " голосн" + (n === 1 ? "ий" : n < 5 ? "і" : "их") + ", тож і складів " + n + "." };
      },
      function tf(r) {
        const x = pick(r, multiVow), ok = r() < 0.5, p = ok ? x.pos : wrongPos(r, x);
        return oneTask(r, { key: "T" + x.low + p, q: "Чи правильно поставлено наголос?", big: stressHtml(x.low, p), note: ex(x), keepOrder: true }, ["Правильно", "Неправильно"], ok ? 0 : 1);
      },
      function right(r) {
        const ch = sample(r, multiVow, 4), g = ri(r, 4);
        return { t: "one", key: "R" + ch.map(x => x.low).join("|"), q: "У якому слові наголос позначено правильно?",
          opts: ch.map((x, i) => stressHtml(x.low, i === g ? x.pos : wrongPos(r, x))), a: g, note: ex(ch[g]) };
      },
      function pos(r) {
        const x = pick(r, multiVow), n = x.vs.indexOf(x.pos) + 1, max = Math.max(3, x.vs.length);
        const opts = []; for (let i = 1; i <= Math.min(max, 4); i++) opts.push(i + "-й");
        return { t: "one", key: "P" + x.low, q: "На який склад падає наголос?", big: esc(x.low), opts, a: n - 1, keepOrder: true, note: ex(x) + " Наголошений склад — " + n + "-й." };
      },
      function sort(r) {
        const ch = sample(r, W, 5);
        if (new Set(ch.map(x => sylCat(x.vs.length))).size < 2) return null;
        return { t: "sort", key: "S" + ch.map(x => x.low).sort().join("|"), q: "Розподіліть слова за кількістю складів.", cats: CATS,
          items: ch.map(x => ({ html: esc(x.low), c: sylCat(x.vs.length) })), note: ch.map(x => esc(x.low) + " — " + x.vs.length).join("; ") + "." };
      }
    ];
  }

  /* ───────── sounds ───────── */
  function soundGens(topic) {
    const W = topic.words.map(x => ({ w: x[0], l: x[1], s: x[2], n: x[3], c: x[2] > x[1] ? 0 : x[2] < x[1] ? 1 : 2 }));
    const CATS = ["звуків більше, ніж букв", "букв більше, ніж звуків", "звуків і букв порівну"];
    const ex = x => "<b>" + esc(x.w) + "</b>: букв — " + x.l + ", звуків — " + x.s + " (" + esc(x.n) + ").";
    const nums = (r, v) => { const s = new Set([v]); const cand = shuffle(r, [v - 1, v + 1, v + 2, v - 2].filter(n => n >= 1)); for (const c of cand) { if (s.size >= 4) break; s.add(c); } return [...s].sort((a, b) => a - b); };
    return [
      function cs(r) { const x = pick(r, W), o = nums(r, x.s); return { t: "one", key: "S" + x.w, q: "Скільки звуків у слові?", big: esc(x.w), opts: o.map(String), a: o.indexOf(x.s), note: ex(x) }; },
      function sort(r) {
        const ch = sample(r, W, 5); if (new Set(ch.map(x => x.c)).size < 2) return null;
        return { t: "sort", key: "So" + ch.map(x => x.w).sort().join("|"), q: "Розподіліть слова за співвідношенням звуків і букв.", cats: CATS, items: ch.map(x => ({ html: esc(x.w), c: x.c })), note: ch.map(ex).join(" ") };
      },
      function cl(r) { const x = pick(r, W), o = nums(r, x.l); return { t: "one", key: "L" + x.w, q: "Скільки букв у слові?", big: esc(x.w), opts: o.map(String), a: o.indexOf(x.l), note: ex(x) }; },
      function multi(r) {
        const ch = sample(r, W, 6), k = pick(r, ch).c, a = ch.map((x, i) => x.c === k ? i : -1).filter(i => i >= 0);
        if (a.length < 1 || a.length > 5) return null;
        return { t: "multi", key: "M" + k + ch.map(x => x.w).sort().join("|"), q: "Позначте всі слова, у яких " + CATS[k] + ".", opts: ch.map(x => esc(x.w)), a, note: ch.map(ex).join(" ") };
      },
      function tf(r) {
        const x = pick(r, W), ok = r() < 0.5, s = ok ? x.s : x.s + (r() < 0.5 && x.s > 2 ? -1 : 1);
        return oneTask(r, { key: "T" + x.w + s, q: "Чи правильне твердження?", big: "У слові " + q(esc(x.w)) + " букв — " + x.l + ", звуків — " + s + ".", note: ex(x), keepOrder: true }, ["Правильне", "Неправильне"], ok ? 0 : 1);
      },
      function which(r) {
        const k = ri(r, 3), A = W.filter(x => x.c === k), B = W.filter(x => x.c !== k);
        const ch = [pick(r, A)].concat(sample(r, B, 3)), order = shuffle(r, [0, 1, 2, 3]);
        return { t: "one", key: "W" + k + ch.map(x => x.w).sort().join("|"), q: "У якому слові " + CATS[k] + "?", opts: order.map(i => esc(ch[i].w)), a: order.indexOf(0), note: ch.map(ex).join(" ") };
      }
    ];
  }

  /* ───────── fixed (hand-written) ───────── */
  function fixedTask(r, f, i) {
    const base = { key: "F" + i, q: f.q, note: f.note ? esc(f.note) : "", big: f.w ? esc(f.w) : "" };
    if (f.t === "one") return oneTask(r, base, f.opts.map(esc), f.a || 0);
    if (f.t === "order") return Object.assign(base, { t: "order", items: f.items, note: f.note ? "<b>" + esc(f.note) + "</b>" : "" });
    if (f.t === "match") {
      const right = shuffle(r, f.pairs.map((p, i) => ({ html: esc(p[1]), li: i })));
      if (f.mix && right.every((x, i) => x.li === i)) right.push(right.shift()); /* не лишаємо пари одна навпроти одної */
      return Object.assign(base, { t: "match", left: f.pairs.map(p => esc(p[0])), right, note: f.pairs.map(p => "<b>" + esc(p[0]) + "</b> — " + esc(p[1])).join("; ") + "." });
    }
    return null;
  }

  function gensFor(topic) {
    let gens = [];
    if (topic.kind === "gap") gens = gapGens(normItems(topic)).concat(topic.parse ? parseGens(topic) : []);
    else if (topic.kind === "variants") gens = variantGens(topic);
    else if (topic.kind === "pairs") { gens = pairGens(topic); if (topic.items) gens = gens.concat(gapGens(normItems(topic))); }
    else if (topic.kind === "stress") gens = stressGens(topic);
    else if (topic.kind === "sounds") gens = soundGens(topic);
    return gens;
  }

  /* ───────── Кожне речення — лише в одному завданні теми ─────────
     MORE (data-more.js) — додаткові речення; UNIQ — теми, де діє це правило. Завдання зі старого набору, які не повторюють
     речень, лишаються на своїх місцях; решту замінюємо новими з іще не використаних речень. Окремі слова й короткі
     сполуки повторюватися можуть. UNIQ_AT — відколи діє: моніторингові роботи, створені раніше, лишаються старими. */
  const UNIQ_AT = Date.UTC(2026, 11, 27, 12, 15);
  const MORE = root.MORE || {}, UNIQ = {};
  (root.UNIQ_TOPICS || []).forEach(id => { UNIQ[id] = 1; });
  const letters = s => String(s).replace(/→.*$/, "").replace(/\([^)]*\)/g, " ").toLowerCase().replace(/([а-яґєії])\/(?=[а-яґєії])/g, "$1").replace(/[^а-яґєії’ʼ'0-9 ]+/g, " ").replace(/['ʼ]/g, "’").replace(/\s+/g, " ").trim().replace(/(^| )не (?=[а-яґєії])/g, "$1не");
  const same = s => letters(s).split(" ").sort().join(" "); /* ті самі слова в іншому порядку — те саме речення */
  const isSent = s => { const x = String(s).replace(/→.*$/, "").replace(/[{}]/g, "").replace(/\s*\([^)]*\)\s*\.?$/, m => /\.$/.test(m) ? "." : "").trim(), n = letters(x).split(" ").length; return n >= 5 || (n >= 3 && /^[«—]?\s*[А-ЯҐЄІЇ]/.test(x)) || (n >= 2 && /[.!?…]»?$/.test(x)); };
  /* Приклади для тем про окремі члени речення — з розібраних речень: вид визначаємо за роллю й питанням. */
  function derived(topic, d) {
    const n = {}, rows = [];
    const cls = {
      pred: p => p.r !== 1 ? null : !/роби/.test(p.q) ? ["gp", 2, "дієслово-зв’язка + іменна частина (" + p.q + ")"] : /^що (роб|зроб)/.test(p.q) ? ["gp", 0, "одне дієслово (" + p.q + ")"] : ["gp", 1, "допоміжне дієслово + інфінітив (" + p.q + ")"],
      attr: p => p.r !== 2 ? null : d.un.includes(p.t) ? ["ga", 1, "іменник у родовому відмінку: "] : ["ga", 0, "узгоджується з іменником: "],
      obj: p => p.r !== 3 || p.q === "чого?" || (/ /.test(p.q) && !/ /.test(p.t)) ? null : /^(кого|що)\?$/.test(p.q) ? ["go", 0, "знахідний відмінок без прийменника: "] : ["go", 1, ""],
      adv: p => { if (p.r !== 4) return null; const m = { "як?": ["gt", 0], "якою мірою?": ["gt", 1], "скільки разів?": ["gt", 1], "де?": ["gt", 2], "куди?": ["gt", 2], "звідки?": ["gt", 2], "коли?": ["gt", 3], "відколи?": ["gt", 3], "чому?": ["gr", 0], "навіщо?": ["gr", 1], "за якої умови?": ["gr", 2], "незважаючи на що?": ["gr", 3] }[p.q]; return m ? m.concat("") : null; }
    }[d.kind];
    d.sents.forEach(s => { const parts = parseSent(s);
      parts.forEach((p, j) => { const x = p.r == null ? null : cls(p); if (!x) return;
        const key = x[0] + x[1]; if (d.cap[x[1]] && (n[key] || 0) >= d.cap[x[1]]) return; n[key] = (n[key] || 0) + 1;
        rows.push([x[0], parts.map((y, k) => k === j ? "{" + y.t + "}" : y.t).join(""), x[1], d.kind === "pred" ? x[2] : x[2] + askFrom(parts, j)]); }); });
    return rows;
  }
  function withMore(topic) {
    const m = MORE[topic.id]; if (!m) return topic;
    const o = Object.assign({}, topic, { items: (topic.items || []).concat(m.items || []) });
    if (m.derive) o.items = o.items.concat(derived(topic, m.derive));
    if (m.sents && topic.parse) o.parse = Object.assign({}, topic.parse, { sents: topic.parse.sents.concat(m.sents) });
    return o;
  }
  /* Твердження про одне речення: «Чи правильно визначено?» — для груп, де інакше був би лише один вид завдань на речення. */
  function claimGen(items) {
    const its = items.filter(it => it.grp.cls && !it.grp.forms && it.grp.cats.length >= 2);
    return its.length ? [function claim(r) {
      const it = pick(r, its), ok = r() < 0.5, k = ok ? it.c : pick(r, it.grp.cats.map((_, i) => i).filter(i => i !== it.c));
      return oneTask(r, { use: [it], key: "Q" + it.w + k, src: S([it]), q: esc(it.grp.ask) + " Чи правильна відповідь?", big: gapHtml(it) + "<br><b>" + esc((it.grp.pre || "") + it.grp.cats[k]) + "</b>",
        note: explain(it), keepOrder: true }, ["Правильна", "Неправильна"], ok ? 0 : 1);
    }] : [];
  }
  function uniqueTasks(topic, old, fixedPos) {
    const T = withMore(topic), r = rngFrom("mg-ukr-" + topic.id + "-u1"), used = new Set(), keys = new Set(), gap = T.kind !== "variants";
    const sent = new Map(), keyOf = w => { let k = sent.get(w); if (k === undefined) { k = isSent(w) || (/(^| )_/.test(w) && /[.!?…]$/.test(w)) ? near(same(w)) : ""; sent.set(w, k); } return k; };
    const pool = gap ? normItems(T) : T.items.map(x => ({ w: x[0], raw: x }));
    const canon = new Map(), idx = {};
    const near = k => { /* майже однакові речення (спільних слів 70 % і більше) вважаємо тим самим */
      if (canon.has(k)) return canon.get(k);
      const w = [...new Set(k.split(" "))], n = {}; let c = k;
      w.forEach(x => (idx[x] || []).forEach(o => { n[o] = (n[o] || 0) + 1; }));
      if (w.length >= 3) for (const o in n) if (n[o] / (w.length + new Set(o.split(" ")).size - n[o]) >= 0.7) { c = canon.get(o); break; }
      canon.set(k, c); w.forEach(x => { (idx[x] = idx[x] || []).push(k); }); return c;
    };
    const P = T.parse, free = i => { const k = keyOf(i.w); return !k || !used.has(k); };
    const ksOf = t => (t.use || []).map(i => keyOf(i.w)).filter(Boolean);
    /* Речення з написаних уручну завдань у завданнях банку вже не використовуємо. */
    const all = new Map(); pool.forEach(i => { const k = keyOf(i.w); if (k) { all.set(k, k); if (i.f && !i.ff && !i.grp.cls) i.f.forEach((_, j) => all.set(same(full(i, j)), k)); } });
    old.forEach((t, i) => { if (!fixedPos.has(i)) return; keys.add(t.key);
      [t.big, t.q].concat(t.opts || [], t.left || [], (t.right || []).map(x => x.html)).filter(Boolean).forEach(s => { const x = String(s).replace(/<[^>]+>/g, ""); used.add(all.get(same(x)) || near(same(x))); (x.match(/«[^»]{12,}»/g) || []).forEach(y => used.add(all.get(same(y)) || near(same(y)))); }); });
    const left = () => { const x = new Set(); pool.forEach(i => { const k = keyOf(i.w); if (k && !used.has(k)) x.add(k); }); return x.size; };
    const wordy = pool.some(i => !keyOf(i.w));
    let credit = 0, miss = 0;
    const fits = (t, extra) => { if (!t || keys.has(t.key)) return false; const ks = ksOf(t); return new Set(ks).size === ks.length && !ks.some(k => used.has(k)) && ks.length - 1 <= credit + extra; };
    const take = t => { keys.add(t.key); const ks = ksOf(t); ks.forEach(k => used.add(k)); credit -= Math.max(0, ks.length - 1); return t; };
    const out = old.map((t, i) => {
      if (fixedPos.has(i)) return t;
      const rest = old.length - i - [...fixedPos].filter(p => p > i).length;
      credit = Math.min(credit + Math.max(0, left() - rest) / rest, 9);
      if (fits(t, 0)) return take(t);
      const now = pool.filter(free);
      let gens;
      if (gap) { gens = gapGens(now, true).concat(claimGen(now)); if (P) { const ss = P.sents.filter(s => free({ w: plainOf(parseSent(s)) })); if (ss.length) gens = gens.concat(parseGens(Object.assign({}, T, { parse: Object.assign({}, P, { sents: ss }) }))); } }
      else gens = variantGens({ items: now.map(x => x.raw) });
      /* Спершу пробуємо той самий вид завдання, далі — решту по колу. */
      gens = gens.filter(g => g.name === t.gen).concat(shuffle(r, gens.filter(g => g.name !== t.gen)));
      for (let k = 0; k < gens.length * 25; k++) {
        let x = null; try { x = gens[k < 12 ? 0 : k % gens.length](r); } catch (e) { x = null; }
        if (fits(x, 0)) { x.gen = x.gen || gens[k < 12 ? 0 : k % gens.length].name; return take(x); }
      }
      miss++; return t;
    });
    out.miss = miss; out.left = left(); return out;
  }

  /* Виправлення банку без зміни інших завдань: patches замінюють текст окремих речень (категорію не чіпаємо,
     тому випадковий порядок той самий). at — коли створено моніторингову роботу: старі роботи лишаються такими,
     якими їх бачили учні; тренажер і нові роботи — з виправленням. */
  function activePatches(topic, at) { return (topic.patches || []).filter(p => !at || at >= p.at); }
  const isUniq = (topic, at) => !!(topic && UNIQ[topic.id]) && (!at || at >= UNIQ_AT);
  function patchKey(topic, at) { return topic ? activePatches(topic, at).length + (isUniq(topic, at) ? "u" : "") : 0; }
  function patched(topic, at) {
    const ps = activePatches(topic, at);
    if (!ps.length || !topic.items) return topic;
    const items = topic.items.map(it => {
      const p = ps.find(x => x.from === it[1]);
      if (!p) return it;
      const out = it.slice(); out[1] = p.to; if (p.note != null) out[3] = p.note;
      return out;
    });
    return Object.assign({}, topic, { items });
  }

  function buildTasks(topic, at) {
    topic = patched(topic, at);
    const r = rngFrom("mg-ukr-" + topic.id + "-v1");
    const gens = gensFor(topic);
    const fixed = (topic.fixed || []).map((f, i) => fixedTask(r, f, i)).filter(Boolean);
    const need = TOTAL - fixed.length, out = [], seen = new Set();
    let tries = 0;
    while (out.length < need && tries < 20000) {
      const g = gens[tries % gens.length]; tries++;
      let t = null; try { t = g(r); } catch (e) { t = null; }
      if (!t || seen.has(t.key)) continue;
      seen.add(t.key); t.gen = g.name; out.push(t);
    }
    fixed.forEach((t, k) => { const pos = Math.min(out.length, Math.round((k + 0.5) * TOTAL / fixed.length)); out.splice(pos, 0, t); });
    let list = out.slice(0, TOTAL);
    if (isUniq(topic, at)) { const fx = new Set(fixed), pos = new Set(); list.forEach((t, i) => { if (fx.has(t)) pos.add(i); }); list = uniqueTasks(topic, list, pos); API.stat = { miss: list.miss, left: list.left }; }
    return list.map((t, i) => Object.assign(t, { n: i }));
  }

  function check(t, resp) {
    if (resp == null) return false;
    if (t.t === "one") return resp === t.a;
    if (t.t === "multi") { const a = [...resp].sort((x, y) => x - y); return a.length === t.a.length && a.every((v, i) => v === t.a[i]); }
    if (t.t === "sort") return t.items.every((it, i) => resp[i] === it.c);
    if (t.t === "match") return t.left.every((_, i) => resp[i] != null && t.right[resp[i]] && t.right[resp[i]].li === i);
    if (t.t === "order") return resp.length === t.items.length && resp.map(i => t.items[i]).join(" ") === t.items.join(" ");
    return false;
  }

  /* ───────── Робота над помилками ───────── */

  /* Те саме завдання з іншим порядком варіантів (щоб не відповідати «за місцем»). */
  function reshuffle(task, seed) {
    const r = rngFrom("re-" + seed), t = JSON.parse(JSON.stringify(task));
    if ((t.t === "one" && !t.keepOrder) || t.t === "multi") {
      const order = shuffle(r, t.opts.map((_, i) => i));
      t.opts = order.map(i => task.opts[i]);
      t.a = t.t === "one" ? order.indexOf(task.a) : task.a.map(a => order.indexOf(a)).sort((x, y) => x - y);
    } else if (t.t === "sort") t.items = shuffle(r, task.items);
    else if (t.t === "match") t.right = shuffle(r, task.right);
    return t;
  }

  /* Приклади, на яких учень помилився: для розподілу й «кількох відповідей» — лише хибно розв’язані. */
  function focusSrc(task, resp) {
    const src = task.src || [];
    if (!resp || !src.length) return src;
    let f = src;
    if (task.t === "sort" && src.length === task.items.length) f = src.filter((s, k) => resp[k] !== task.items[k].c);
    if (task.t === "multi" && src.length === task.opts.length) f = src.filter((s, k) => resp.includes(k) !== task.a.includes(k));
    return f.length ? f : src;
  }

  /* n схожих завдань на те саме правило з іншими прикладами. */
  function similar(topic, task, resp, seed, n) {
    const r = rngFrom("sim-" + topic.id + "-" + seed), out = [], seen = new Set([task.key]);
    const take = (gens, tries) => {
      for (let k = 0; k < tries && out.length < n && gens.length; k++) {
        let t = null; try { t = gens[k % gens.length](r); } catch (e) { t = null; }
        if (t && !seen.has(t.key)) { seen.add(t.key); out.push(t); }
      }
    };
    const want = focusSrc(task, resp);
    if (want.length && (topic.kind === "gap" || topic.items)) {
      const words = new Set((task.src || []).map(s => s.w));
      let pool = normItems(topic).filter(it => want.some(s => s.g === it.g && s.c === it.c) && !words.has(it.w));
      /* Якщо в прикладів є пояснення (причина), беремо приклади саме з такою причиною. */
      const exact = pool.filter(it => it.n && want.some(s => s.n === it.n && s.c === it.c));
      if (exact.length >= 2) pool = exact;
      const gens = gapGens(pool).filter(g => ["letter", "spell", "tf"].includes(g.name));
      take(shuffle(r, gens), 300);
    }
    if (out.length < n) {
      const all = gensFor(topic), same = all.filter(g => g.name === task.gen);
      take(same.length ? same : all, 300);
      take(all, 300);
    }
    return out.map((t, i) => Object.assign(t, { n: task.n, sim: i + 1 }));
  }

  const API = root.MGEngine = { buildTasks, uniqueInfo: () => API.stat, patchKey, check, rngFrom, shuffle, TOTAL, similar, reshuffle };
})(typeof window !== "undefined" ? window : this);
