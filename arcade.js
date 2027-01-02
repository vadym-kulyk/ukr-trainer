/* Ігри до тем: рушії семи видів і вікно гри. Зміст — у arcade-data.js.
   У теорії теми стоїть порожній блок <div data-arc="id теми"></div>: сюди вписуємо три картки ігор.
   Ігри не входять в оцінювання: на сервер нічого не надсилаємо, найкращий результат лишається на пристрої (mg-arc-v1).
   Програти не можна: після помилки гра показує пояснення й триває. Зірки рахуємо за відповідями з першої спроби. */
(function () {
  "use strict";
  const DATA = window.ARCADE || {}, KEY = "mg-arc-v1", SND = "mg-arc-snd";
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ac = s => esc(s).replace(/([а-яіїєґ’])([АЕИІОУЯЮЄЇ])/g, (m, a, v) => a + "<b class=\"ac" + (/[ІЇ]/.test(v) ? " hi" : "") + "\">" + v.toLowerCase() + "</b>");
  const plain = s => String(s).replace(/([а-яіїєґ’])([АЕИІОУЯЮЄЇ])/g, (m, a, v) => a + v.toLowerCase() + "\u0301");
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* приватний режим */ } };
  const idOf = (t, i) => t + ":" + i;

  const KIND = {
    beat: { n: "Ритм-гра", how: "Слухайте біт і торкайтеся потрібних плиток. Кожне слово вмикає нову доріжку треку." },
    swipe: { n: "Свайпи", how: "Тягніть картку вліво або вправо. Можна натискати кнопки чи стрілки на клавіатурі." },
    chat: { n: "Чат-історія", how: "Читайте повідомлення й обирайте репліку без помилки. Співрозмовники все помічають." },
    run: { n: "Перегони", how: "Кермуйте у ворота з правильною відповіддю: стрілками або дотиком. Торкніться своєї смуги ще раз, щоб додати газу." },
    conn: { n: "Зв’язки", how: "Виберіть чотири слова зі спільною ознакою й перевірте. Груп чотири." },
    spy: { n: "Знайди бота", how: "Троє відповідають правильно, а бот помиляється. Від’єднайте його від дзвінка." },
    lock: { n: "Кімната-квест", how: "Вписуйте відповіді, щоб зняти замки. Якщо застрягли, гра підкаже." }
  };

  /* ───── Звук: усе синтезуємо, файлів немає ───── */
  let AC = null, bus = null, on = get(SND, true);
  function audio() {
    if (!on) return null;
    try {
      if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); bus = AC.createGain(); bus.gain.value = .5; bus.connect(AC.destination); }
      if (AC.state === "suspended") AC.resume();
    } catch (e) { return null; }
    return AC;
  }
  function tone(f, at, len, type, vol, to) {
    const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len);
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.0001, at + len); o.connect(g).connect(bus); o.start(at); o.stop(at + len + .02);
  }
  let NB = null;
  function noise(at, len, vol, hz) {
    if (!NB) { NB = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = NB; f.type = "highpass"; f.frequency.value = hz;
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.0001, at + len); s.connect(f).connect(g).connect(bus); s.start(at, Math.random() * .5, len + .02);
  }
  const sfx = {
    ok() { if (audio()) { const t = AC.currentTime; tone(660, t, .12, "triangle", .3); tone(990, t + .08, .18, "triangle", .3); } },
    no() { if (audio()) { const t = AC.currentTime; tone(170, t, .25, "sawtooth", .16, 90); } },
    pop() { if (audio()) tone(520, AC.currentTime, .07, "sine", .2, 760); },
    win() { if (audio()) [523, 659, 784, 1047].forEach((f, i) => tone(f, AC.currentTime + i * .11, .3, "triangle", .28)); }
  };

  /* ───── Вікно гри ───── */
  let G = null; // { topic, i, g, view, log, api, off:[] }
  const box = () => document.getElementById("arc"), $ = s => box().querySelector(s), $$ = s => [...box().querySelectorAll(s)];
  const stage = () => $(".arc-stage");
  const later = (fn, ms) => { const own = G, id = setTimeout(() => { if (G === own && box()) fn(); }, ms); own.off.push(() => clearTimeout(id)); };
  const stop = () => { if (G) { G.off.forEach(f => f()); G.off = []; } };
  const focus = s => { const e = box() && $(s); if (e) e.focus({ preventScroll: true }); };

  function open(topic, i) {
    const g = (DATA[topic] || [])[i]; if (!g) return;
    let el = box();
    if (!el) {
      G = null; el = document.createElement("div"); el.id = "arc"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
      open.back = document.activeElement; document.body.appendChild(el); document.documentElement.classList.add("arc-open");
    }
    stop();
    G = { topic, i, g, view: "intro", log: [], off: [], key: null };
    el.className = "arc k-" + g.k + (g.th ? " th-" + g.th : ""); el.setAttribute("aria-label", g.t);
    const b = get(KEY, {})[idOf(topic, i)];
    el.innerHTML = `<header class="arc-top"><button type="button" class="arc-ic" data-a="close" aria-label="Закрити гру"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      <b class="arc-t">${esc(g.t)}</b><span class="arc-n" aria-live="polite"></span><button type="button" class="arc-ic" data-a="snd"></button></header>
      <main class="arc-stage"><div class="arc-intro">${art(g.k)}<p class="arc-kind">${KIND[g.k].n}</p><h2>${esc(g.t)}</h2><p class="arc-d">${esc(g.d)}</p><p>${g.how || KIND[g.k].how}</p>
      ${g.k === "run" ? `<div class="arc-pace" role="group" aria-label="Швидкість">${["Спокійно", "Швидко"].map((x, k) => `<button type="button" data-a="pace" data-i="${k}" aria-pressed="${k === pace()}">${x}</button>`).join("")}</div>` : ""}
      <button type="button" class="arc-go" data-a="start">Почати</button>${b ? `<p class="arc-best">Найкращий результат: ${b.p} %</p>` : ""}</div></main>`;
    paintSnd(); el.scrollTop = 0; focus(".arc-go");
  }
  const pace = () => get("mg-arc-pace", calm() ? 0 : 1);
  function paintSnd() {
    const b = $('[data-a="snd"]'); b.setAttribute("aria-label", on ? "Вимкнути звук" : "Увімкнути звук");
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>${on ? '<path d="M16 9q3 3 0 6M18.500 6.500q5 5.500 0 11"/>' : '<path d="M16 9l5 6M21 9l-5 6"/>'}</svg>`;
  }
  function close() {
    if (!box()) return; stop(); G = null; box().remove(); document.documentElement.classList.remove("arc-open"); cards();
    const b = open.back; if (b && b.isConnected) b.focus({ preventScroll: true });
  }
  function start() {
    stop(); G.view = "play"; G.log = []; audio(); RUN[G.g.k](G.g); box().scrollTop = 0;
  }
  const count = (a, b) => { $(".arc-n").textContent = a + " з " + b; };
  const note = (ok, label, why) => G.log.push({ ok, label, why });

  function end(extra) {
    stop(); G.view = "end"; G.key = null;
    const L = G.log, good = L.filter(x => x.ok).length, p = L.length ? Math.round(good / L.length * 100) : 100, st = p >= 90 ? 3 : p >= 65 ? 2 : 1;
    const all = get(KEY, {}), id = idOf(G.topic, G.i), was = all[id]; all[id] = { p: Math.max(p, was ? was.p : 0), n: (was ? was.n : 0) + 1 }; put(KEY, all);
    const word = p === 100 ? "Бездоганно! Правопис нервово аплодує." : p >= 90 ? "Дуже сильно! До ідеалу лишився один подих." : p >= 65 ? "Добре! Ще один захід, і буде блиск." : "Розминку завершено. Другий раз завжди легший.";
    const bad = L.filter(x => !x.ok), k = (G.i + 1) % DATA[G.topic].length, nx = DATA[G.topic][k];
    $(".arc-n").textContent = "";
    stage().innerHTML = `<div class="arc-end" tabindex="-1"><p class="arc-st" role="img" aria-label="Зірок: ${st} з 3">${[1, 2, 3].map(x => `<i class="${x <= st ? "on" : ""}">★</i>`).join("")}</p>
      <h2>${esc(word)}</h2><p>З першої спроби: <b>${good} з ${L.length}</b></p>${extra || ""}
      ${bad.length ? `<div class="arc-rev"><h3>Варто повторити</h3><ul>${bad.map(x => `<li><b>${ac(x.label)}</b><span>${ac(x.why)}</span></li>`).join("")}</ul></div>` : ""}
      <div class="arc-acts"><button type="button" class="arc-go" data-a="start">Ще раз</button><button type="button" class="arc-alt" data-a="game" data-i="${k}">Далі: ${esc(nx.t)}</button><button type="button" class="arc-alt" data-a="close">До теорії</button></div></div>`;
    if (st > 1) sfx.win(); box().scrollTop = 0; focus(".arc-end");
  }

  /* ───── Рушії ───── */
  const RUN = {};

  /* Ритм-гра: плитки + секвенсор на 16 кроків; кожне слово вмикає рядок. */
  const SEQ = [
    ["Бочка", "x...x...x...x...", t => tone(150, t, .22, "sine", .9, 42)],
    ["Хет", "..x...x...x...x.", t => noise(t, .05, .22, 8000)],
    ["Плеск", "....x.......x...", t => noise(t, .16, .4, 1500)],
    ["Бас", "x..x..x.x..x..x.", (t, i, b) => tone(b * [1, 1, 1, 1.5][(i >> 2) % 4], t, .2, "sawtooth", .2)],
    ["Акорд", "x.......x.......", (t, i, b) => [4, 4.76, 6].forEach(k => tone(b * k * (i ? .891 : 1), t, .8, "triangle", .09))],
    ["Шейкер", "xxxxxxxxxxxxxxxx", (t, i) => noise(t, .025, i % 4 ? .06 : .12, 10000)],
    ["Арпеджіо", "x.x.x.x.x.x.x.x.", (t, i, b) => tone(b * [8, 9.52, 12, 14.25][(i / 2) % 4], t, .14, "square", .05)],
    ["Конга", "...x..x....x..x.", (t, i) => tone(i % 3 ? 240 : 320, t, .12, "sine", .3, 160)],
    ["Соло", "x..x....x.x.....", (t, i, b) => tone(b * [16, 0, 0, 19.03, 0, 0, 0, 0, 24, 0, 21.36][i], t, .25, "triangle", .12)],
    ["Дзвіночки", "......x.......xx", (t, i, b) => tone(b * (i === 6 ? 24 : 32), t, .4, "sine", .1)]
  ];
  RUN.beat = g => {
    const L = shuffle(g.items).slice(0, g.n), base = g.bpm < 90 ? 49 : g.bpm < 100 ? 55 : 58.27; let k = 0, layers = 0, step = 0, next = 0, wrong = false;
    const words = () => { const raw = L[k], parts = raw.split("-"); return parts.map(x => ({ t: x.replace("*", ""), y: x[0] === "*" })); };
    const syl = g.items[0].split("-").some(x => x.replace("*", "").length > 2);
    stage().innerHTML = `<div class="bt"><div class="bt-seq" aria-hidden="true">${SEQ.map(s => `<div class="bt-row"><em>${s[0]}</em>${[...s[1]].map(c => `<i class="${c === "x" ? "x" : ""}"></i>`).join("")}</div>`).join("")}</div>
      <p class="arc-q">${esc(g.q)}</p><div class="bt-pads" role="group"></div><p class="arc-say" aria-live="polite"></p><div class="arc-acts"></div></div>`;
    const cells = $$(".bt-row").map(r => [...r.querySelectorAll("i")]), rows = $$(".bt-row"); let lit = -1;
    const iv = setInterval(() => {
      const c = audio(), len = 15 / g.bpm; if (!c) { step = (step + 1) % 16; paint(step); return; }
      if (next < c.currentTime) next = c.currentTime + .05;
      while (next < c.currentTime + .15) { for (let r = 0; r < layers; r++) if (SEQ[r][1][step] === "x") SEQ[r][2](next, step, base); paint(step); step = (step + 1) % 16; next += len; }
    }, 60);
    function paint(s) { if (calm()) return; cells.forEach(r => { if (lit >= 0) r[lit].classList.remove("now"); r[s].classList.add("now"); }); lit = s; }
    G.off.push(() => clearInterval(iv));
    let W, found;
    function show() {
      W = words(); found = new Set(); wrong = false; count(k + 1, L.length);
      const need = W.filter(x => x.y).length;
      $(".bt-pads").className = "bt-pads" + (syl ? " syl" : ""); $(".bt-pads").innerHTML = W.map((x, i) => `<button type="button" class="bt-pad c${i % 6}" data-i="${i}">${syl ? esc(x.t) : ac("’" + x.t).slice(1)}</button>`).join("");
      $(".arc-say").innerHTML = syl ? "" : `Знайдіть: <b>${need}</b>`; $(".arc-acts").innerHTML = "";
      if (k) focus(".bt-pad");
    }
    const full = () => syl ? W.map(x => x.y ? x.t.replace(/[аеиіоуяюєї]/, v => v + "\u0301") : x.t).join("") : plain(W.map(x => x.t).join(""));
    G.act = b => {
      if (b.classList.contains("bt-next")) { k++; return k < L.length ? show() : end(`<p class="bt-fin">Трек зведено: доріжок ${layers}.</p>`); }
      if (!b.classList.contains("bt-pad") || b.disabled) return;
      const x = W[+b.dataset.i];
      if (!x.y) { wrong = true; b.disabled = true; b.classList.add("no"); sfx.no(); $(".arc-say").innerHTML = syl ? "Не цей склад. Вимовте слово так, ніби гукаєте когось." : "Ця літера не підходить. " + ac(g.why()); return; }
      found.add(x); b.disabled = true; b.classList.add("ok"); sfx.pop();
      if (found.size < W.filter(y => y.y).length) { $(".arc-say").innerHTML = `Є! Лишилося: <b>${W.filter(y => y.y).length - found.size}</b>`; return; }
      layers = Math.min(SEQ.length, layers + 1); rows[layers - 1].classList.add("on");
      note(!wrong, full(), syl ? g.why(full()) : g.why()); $$(".bt-pad").forEach(p => { p.disabled = true; });
      $(".arc-say").innerHTML = `<b>${esc(full())}</b>. Нова доріжка: ${SEQ[layers - 1][0].toLowerCase()}`;
      $(".arc-acts").innerHTML = `<button type="button" class="arc-go bt-next">${k + 1 < L.length ? "Наступне слово" : "Звести трек"}</button>`; focus(".bt-next");
    };
    show(); focus(".bt-pad");
  };

  /* Свайпи */
  RUN.swipe = g => {
    const L = shuffle(g.items).slice(0, g.n).map(x => g.two ? (Math.random() < .5 ? { w: x[0], a: 0, l: x[1], r: x[2], why: x[1] + ": " + x[3], n: x[1] } : { w: x[0], a: 1, l: x[2], r: x[1], why: x[1] + ": " + x[3], n: x[1] }) : { w: x[0], a: x[1], l: g.l, r: g.r, why: x[2], n: x[0] });
    let k = 0, combo = 0, busy = false;
    stage().innerHTML = `<div class="sw"><p class="arc-q">${esc(g.q)}</p><div class="sw-deck"></div><p class="arc-say" aria-live="polite"></p><div class="sw-btns"><button type="button" data-s="0"></button><button type="button" data-s="1"></button></div></div>`;
    const deck = $(".sw-deck");
    const html = w => ac(w).replace(/\[[^\]]*\]|\([^)]*\)/g, m => `<mark>${m}</mark>`);
    function show() {
      busy = false; count(k + 1, L.length); const x = L[k];
      deck.innerHTML = `${k + 2 < L.length ? '<div class="sw-card b2"></div>' : ""}${k + 1 < L.length ? '<div class="sw-card b1"></div>' : ""}<div class="sw-card top"><span class="sw-tag l">${esc(x.l)}</span><span class="sw-tag r">${esc(x.r)}</span><b>${html(x.w)}</b></div>`;
      const [a, b] = $$(".sw-btns button"); a.innerHTML = "<i aria-hidden=\"true\">←</i> " + esc(x.l); b.innerHTML = esc(x.r) + " <i aria-hidden=\"true\">→</i>"; $(".sw-btns").hidden = false;
      drag(deck.querySelector(".top"));
    }
    function answer(s) {
      if (busy) return; busy = true; const x = L[k], ok = s === x.a, c = deck.querySelector(".top"); note(ok, x.n, x.why);
      if (ok) {
        combo++; sfx.ok(); c.style.transition = "transform .3s, opacity .3s"; c.style.transform = `translateX(${s ? 130 : -130}%) rotate(${s ? 24 : -24}deg)`; c.style.opacity = 0;
        $(".arc-say").innerHTML = `<b>${combo > 2 ? "Серія " + combo + "! " : "Так! "}</b>${ac(x.why)}`; later(step, calm() ? 0 : 280);
      } else {
        combo = 0; sfx.no(); c.style.transition = "transform .25s"; c.style.transform = ""; c.classList.add("bad"); $(".arc-say").textContent = ""; $(".sw-btns").hidden = true;
        c.innerHTML = `<b>${html(x.w)}</b><p>${ac(x.why)}</p><button type="button" class="arc-go sw-next">Зрозуміло</button>`; focus(".sw-next");
      }
    }
    function step() { k++; if (k < L.length) show(); else end(); }
    function drag(c) {
      let x0 = null, dx = 0;
      c.onpointerdown = e => { if (busy) return; x0 = e.clientX; dx = 0; c.setPointerCapture(e.pointerId); c.style.transition = "none"; };
      c.onpointermove = e => { if (x0 === null || busy) return; dx = e.clientX - x0; c.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; c.classList.toggle("tl", dx < -30); c.classList.toggle("tr", dx > 30); };
      c.onpointerup = c.onpointercancel = e => { if (x0 === null) return; x0 = null; if (busy) return; if (Math.abs(dx) > 90 && e.type === "pointerup") answer(dx > 0 ? 1 : 0); else { c.style.transition = "transform .2s"; c.style.transform = ""; c.classList.remove("tl", "tr"); } };
    }
    G.act = b => { if (b.dataset.s) answer(+b.dataset.s); else if (b.classList.contains("sw-next")) { step(); focus(".sw-btns button"); } };
    G.key = e => { if (busy) return; if (e.key === "ArrowLeft") { e.preventDefault(); answer(0); } if (e.key === "ArrowRight") { e.preventDefault(); answer(1); } };
    show(); focus(".sw-btns button");
  };

  /* Чат-історія */
  RUN.chat = g => {
    const S = g.s, total = S.filter(x => !Array.isArray(x)).length; let k = 0, n = 0, miss = false, cur = null;
    stage().innerHTML = `<div class="ch"><div class="ch-h"><span class="ch-ava g" aria-hidden="true">${esc(g.g[0] === "«" ? g.g[1] : g.g[0])}</span><span><b>${esc(g.g)}</b><small>${esc(g.who.join(", "))} і ви</small></span></div><div class="ch-log" role="log" aria-live="polite"></div><div class="ch-ans"></div></div>`;
    const log = $(".ch-log"), ans = $(".ch-ans"), hue = w => [212, 28, 150, 330][g.who.indexOf(w)] ?? 260;
    const add = (h, c) => { const d = document.createElement("div"); d.className = "ch-m " + c; d.innerHTML = h; log.appendChild(d); log.scrollTop = log.scrollHeight; return d; };
    let last = "";
    function say(w, t, then) {
      const same = last === w; last = w; ans.innerHTML = "";
      const d = add(`${same ? "" : `<b style="color:hsl(${hue(w)} 65% 34%)">${esc(w)}</b>`}<span class="dots"><i></i><i></i><i></i></span>`, "in"); d.setAttribute("aria-hidden", "true");
      later(() => { d.removeAttribute("aria-hidden"); d.querySelector(".dots").outerHTML = `<span>${ac(t)}</span>`; sfx.pop(); log.scrollTop = log.scrollHeight; later(then, calm() ? 0 : 350); }, calm() ? 0 : Math.min(1300, 350 + t.length * 11));
    }
    function go() {
      if (k >= S.length) { ans.innerHTML = '<button type="button" class="arc-go ch-end">Завершити</button>'; focus(".ch-end"); return; }
      const x = S[k++]; if (Array.isArray(x)) return say(x[0], x[1], go);
      cur = x; miss = false; n++; count(n, total); ask(shuffle(x.o.map((_, i) => i)));
    }
    function ask(order) { ans.innerHTML = `<p>${esc(cur.q)}</p>${order.map(i => `<button type="button" class="ch-o" data-o="${i}">${ac(cur.o[i])}</button>`).join("")}`; focus(".ch-o"); log.scrollTop = log.scrollHeight; }
    G.act = b => {
      if (b.classList.contains("ch-end")) return end();
      if (b.dataset.o === undefined) return;
      const i = +b.dataset.o, left = $$(".ch-o").map(x => +x.dataset.o).filter(x => x !== i), m = add(`<span>${ac(cur.o[i])}</span>`, "me"); last = "";
      if (i === 0) {
        sfx.ok(); note(!miss, cur.o[0], cur.w); add(`✓ ${ac(cur.w)}`, "tip"); const [w, t] = cur.y.split("|"); say(w, t, go);
      } else { miss = true; sfx.no(); m.classList.add("bad"); const [w, t] = cur.n.split("|"); say(w, t, () => { add(ac("Підказка. " + cur.w), "tip no"); ask(left); }); }
    };
    go();
  };

  /* Перегони: перспективна дорога на полотні; ворота з варіантами наближаються, учень кермує. */
  const TH = {
    neon: { sky: ["#1b1147", "#7a2a8c", "#ff6f91"], land: "#1a1240", road: "#241a52", line: "#5ef2ff", sun: "#ffd36e", car: "#ffd23f", side: "city" },
    sunset: { sky: ["#3a2a6b", "#d8576b", "#ffc46b"], land: "#5b3a4a", road: "#3b3047", line: "#ffe3b0", sun: "#fff1c9", car: "#2ec4b6", side: "hill" },
    day: { sky: ["#3f8fe0", "#8cc8f5", "#e6f6ff"], land: "#6fb25a", road: "#4a5162", line: "#ffffff", sun: "#fff6c2", car: "#e4472e", side: "tree" },
    space: { sky: ["#05071f", "#152a63", "#3a5fb0"], land: "#0d1740", road: "#1a2a66", line: "#a7f070", sun: "#dfe8ff", car: "#ff8fd0", side: "star" }
  };
  RUN.run = g => {
    const L = shuffle(g.items).slice(0, g.n), T = TH[g.th], lanes = L[0][1].length; let k = 0, lane = lanes === 3 ? 1 : 0, x = lane, z = 1, v = 0, boost = 0, dash = 0, halt = false, shake = 0, combo = 0, glow = 0, tm = 0;
    stage().innerHTML = `<div class="rn"><div class="rn-hud"><p class="arc-q">${esc(g.q)}</p><p class="rn-w" aria-live="polite"></p></div><canvas aria-hidden="true"></canvas><div class="rn-lanes" role="group" aria-label="Смуги"></div><div class="rn-stop" hidden></div></div>`;
    const cv = $("canvas"), c = cv.getContext("2d"); let W = 0, H = 0;
    const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); };
    const word = w => esc(w).replace(/\{([^}]*)\}/, "<mark>$1</mark>").replace("_", "<mark>?</mark>").replace("…", "<mark>…</mark>");
    const base = () => (pace() ? .24 : .13) * (1 + Math.min(.6, combo * .05));
    function next() { count(k + 1, L.length); z = 1; boost = 0; $(".rn-w").innerHTML = word(L[k][0]); $(".rn-lanes").innerHTML = L[k][1].map((o, i) => `<button type="button" data-l="${i}" aria-pressed="${i === lane}">${esc(o)}</button>`).join(""); }
    function steer(i) { if (halt) return; if (i === lane) boost = 1; else { lane = Math.max(0, Math.min(lanes - 1, i)); sfx.pop(); } $$(".rn-lanes button").forEach((b, j) => b.setAttribute("aria-pressed", j === lane)); }
    const full = q => /_/.test(q[0]) ? q[0].replace("_", q[1][q[2]]) : /…/.test(q[0]) ? q[0].replace("…", q[1][q[2]].replace("-", "")) : q[0].replace(/[{}]/g, "") + " — " + q[1][q[2]];
    function pass() {
      const q = L[k], ok = lane === q[2]; note(ok, full(q), q[3]);
      if (ok) { combo++; glow = 1; sfx.ok(); k++; if (k < L.length) next(); else { halt = true; later(end, 350); } return; }
      combo = 0; halt = true; shake = 1; sfx.no();
      const s = $(".rn-stop"); s.hidden = false; s.innerHTML = `<p><b>${ac(full(q))}</b></p><p>${ac(q[3])}</p><button type="button" class="arc-go rn-next">Їхати далі</button>`; focus(".rn-next");
    }
    /* t: 0 — обрій, 1 — авто */
    const hy = () => H * .36, py = t => hy() + (H * .9 - hy()) * t, half = t => 8 + (Math.min(W * .46, 420) - 8) * t, lx = (i, t) => W / 2 + ((i + .5) / lanes * 2 - 1) * half(t);
    const pr = d => { const a = 1 - d; return a * a * a * .94 + a * .06; };
    function draw() {
      const y0 = hy(); c.save(); if (shake > 0 && !calm()) c.translate(Math.sin(tm * 60) * shake * 7, 0);
      let gr = c.createLinearGradient(0, 0, 0, y0); T.sky.forEach((s, i) => gr.addColorStop(i / 2, s)); c.fillStyle = gr; c.fillRect(-20, 0, W + 40, y0 + 1);
      c.fillStyle = T.sun; c.beginPath(); c.arc(W * .5, y0 - H * .05, H * .1, 0, 7); c.fill();
      c.fillStyle = T.land;
      if (T.side === "city") { for (let i = 0; i < 26; i++) { const w = W / 24, h = 18 + (i * 37 % 60) * H / 620; if (Math.abs(i - 12.5) > 2.2) { c.fillRect(i * w - 10, y0 - h, w - 3, h + 2); } } c.fillStyle = "#ffd36e"; for (let i = 0; i < 60; i++) { const a = i * 71 % 97 / 97 * W; if (Math.abs(a - W / 2) > W * .12) c.fillRect(a, y0 - 6 - i * 13 % 22, 2, 3); } }
      else if (T.side === "star") { c.fillStyle = "#fff"; for (let i = 0; i < 70; i++) c.fillRect(i * 137 % 997 / 997 * W, i * 61 % 389 / 389 * y0, i % 5 ? 1.5 : 3, i % 5 ? 1.5 : 3); }
      else { c.beginPath(); c.moveTo(-20, y0 + 2); for (let i = 0; i <= 12; i++) c.quadraticCurveTo((i - .5) * W / 12, y0 - (T.side === "hill" ? 20 + i * 47 % 50 : 8 + i * 29 % 16), i * W / 12, y0 - 4); c.lineTo(W + 20, y0 + 2); c.fill(); }
      c.fillStyle = T.land; c.fillRect(-20, y0, W + 40, H - y0);
      c.fillStyle = T.road; c.beginPath(); c.moveTo(W / 2 - half(0), y0); c.lineTo(W / 2 + half(0), y0); c.lineTo(W / 2 + half(1.25), py(1.25)); c.lineTo(W / 2 - half(1.25), py(1.25)); c.fill();
      c.strokeStyle = T.line; c.lineWidth = 3; [-1, 1].forEach(s => { c.beginPath(); c.moveTo(W / 2 + s * half(0), y0); c.lineTo(W / 2 + s * half(1.25), py(1.25)); c.stroke(); });
      for (let l = 1; l < lanes; l++) for (let i = 0; i < 9; i++) { const a = pr(1 - ((i + dash) % 9) / 9), b = Math.min(1.25, a * 1.16 + .008), q = l / lanes * 2 - 1; c.lineWidth = 1 + 4 * a; c.globalAlpha = .8; c.beginPath(); c.moveTo(W / 2 + q * half(a), py(a)); c.lineTo(W / 2 + q * half(b), py(b)); c.stroke(); } c.globalAlpha = 1;
      for (let i = 0; i < 6; i++) { const t = pr(1 - ((i + dash * .66) % 6) / 6); if (t < .02) continue; [-1, 1].forEach(s => side(W / 2 + s * (half(t) * 1.22 + 10 * t), py(t), t)); }
      if (k < L.length && z < 1) gate(pr(z)); else if (k < L.length) gate(0);
      if (glow > 0) { c.globalAlpha = glow * .3; c.fillStyle = T.line; c.fillRect(-20, 0, W + 40, H); c.globalAlpha = 1; }
      car(); c.restore();
    }
    function side(px, y, t) {
      const s = t * Math.min(W, 700) / 700; c.save(); c.translate(px, y); c.scale(s, s);
      if (T.side === "tree") { c.fillStyle = "#6b4a2e"; c.fillRect(-6, -50, 12, 50); c.fillStyle = "#2f7d43"; c.beginPath(); c.arc(0, -90, 48, 0, 7); c.fill(); }
      else if (T.side === "hill") { c.fillStyle = "#7c5560"; c.beginPath(); c.moveTo(-46, 0); c.lineTo(-20, -56); c.lineTo(16, -38); c.lineTo(48, 0); c.fill(); }
      else { c.fillStyle = T.line; c.fillRect(-3, -150, 6, 150); c.beginPath(); c.arc(0, -156, 13, 0, 7); c.fill(); }
      c.restore();
    }
    function gate(t) {
      if (t < .004) return; const w = half(t) * 2 / lanes, y = py(t), h = Math.min(w * .62, H * .34 * (.25 + t));
      L[k][1].forEach((o, i) => { const X = lx(i, t); c.fillStyle = "#fffdf6"; c.strokeStyle = i === lane ? T.car : "#1d2140"; c.lineWidth = Math.max(1, 7 * t); const a = w * .9; c.beginPath(); c.rect(X - a / 2, y - h * 1.25, a, h * .72); c.fill(); c.stroke();
        c.fillStyle = "#1d2140"; c.fillRect(X - a / 2, y - h * .55, Math.max(1, 7 * t), h * .55); c.fillRect(X + a / 2 - Math.max(1, 7 * t), y - h * .55, Math.max(1, 7 * t), h * .55);
        let f = h * .5; c.font = `800 ${f}px Onest, sans-serif`; const m = c.measureText(o).width; if (m > a * .86) { f *= a * .86 / m; c.font = `800 ${f}px Onest, sans-serif`; } c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(o, X, y - h * .88); });
    }
    function car() {
      const X = lx(x, .93), Y = py(.95), s = Math.min(1.15, W / 620 + .25) * (lanes === 3 ? .9 : 1), tilt = (lane - x) * .16; c.save(); c.translate(X, Y); c.rotate(tilt); c.scale(s, s);
      c.fillStyle = "rgb(0 0 0 / .3)"; c.beginPath(); c.ellipse(0, 4, 62, 12, 0, 0, 7); c.fill();
      if (T.side === "star") { c.fillStyle = T.line; c.globalAlpha = .7; c.beginPath(); c.ellipse(-30, 0, 12, 7 + Math.sin(tm * 30) * 3, 0, 0, 7); c.ellipse(30, 0, 12, 7 + Math.cos(tm * 30) * 3, 0, 0, 7); c.fill(); c.globalAlpha = 1; } else { c.fillStyle = "#15151f"; c.fillRect(-54, -20, 20, 26); c.fillRect(34, -20, 20, 26); }
      c.fillStyle = T.car; c.beginPath(); c.moveTo(-58, -10); c.lineTo(-54, -40); c.lineTo(-36, -46); c.lineTo(-24, -72); c.lineTo(24, -72); c.lineTo(36, -46); c.lineTo(54, -40); c.lineTo(58, -10); c.closePath(); c.fill();
      c.fillStyle = "#1c2446"; c.beginPath(); c.moveTo(-28, -47); c.lineTo(-19, -66); c.lineTo(19, -66); c.lineTo(28, -47); c.fill();
      c.fillStyle = "#ff3b30"; c.fillRect(-52, -34, 18, 9); c.fillRect(34, -34, 18, 9); c.fillStyle = "#fff"; c.fillRect(-20, -29, 40, 14); c.fillStyle = "#1c2446"; c.font = "800 11px Onest, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("НМТ", 0, -21.5);
      c.restore();
    }
    function tick(dt) {
      tm += dt; x += (lane - x) * Math.min(1, dt * 11); shake = Math.max(0, shake - dt * 2.2); glow = Math.max(0, glow - dt * 3);
      v += ((halt ? 0 : base() * (boost ? 3.4 : 1)) - v) * Math.min(1, dt * 7); dash = (dash + dt * v * 16) % 9;
      if (!halt) { z -= dt * v; if (z <= 0) pass(); }
    }
    let t0 = performance.now(), raf = 0; const loop = t => { if (!cv.isConnected) return; const dt = Math.min(.1, (t - t0) / 1000); t0 = t; tick(dt); draw(); raf = requestAnimationFrame(loop); };
    G.tick = s => { for (let i = 0; i < s * 30; i++) tick(1 / 30); draw(); }; // для перевірки
    addEventListener("resize", size); G.off.push(() => { cancelAnimationFrame(raf); removeEventListener("resize", size); });
    G.act = b => { if (b.dataset.l) return steer(+b.dataset.l); if (b.classList.contains("rn-next")) { $(".rn-stop").hidden = true; halt = false; k++; if (k < L.length) { next(); focus(".rn-lanes button"); } else end(); } };
    G.key = e => { const m = { ArrowLeft: lane - 1, ArrowRight: lane + 1, ArrowUp: lane }[e.key]; if (m !== undefined && !halt) { e.preventDefault(); steer(Math.max(0, Math.min(lanes - 1, m))); } if (/^[1-3]$/.test(e.key) && +e.key <= lanes) steer(+e.key - 1); };
    cv.onpointerdown = e => { const r = cv.getBoundingClientRect(), q = Math.floor(((e.clientX - r.left - W / 2) / half(.95) + 1) / 2 * lanes); steer(Math.max(0, Math.min(lanes - 1, q))); };
    next(); size(); raf = requestAnimationFrame(loop); focus(".rn-lanes button");
  };

  /* Зв’язки */
  RUN.conn = g => {
    let s = 0, set, words, sel, done, errs, dirty; const total = g.sets.length * 4;
    function show() {
      set = g.sets[s]; words = shuffle(set.flatMap((x, i) => x[1].map(w => ({ w, g: i })))); sel = new Set(); done = []; errs = 0; dirty = false; paint("Знайдіть четвірку слів зі спільною ознакою.");
    }
    function paint(msg, cls) {
      count(s * 4 + done.length, total); const left = words.filter(x => !done.includes(x.g));
      stage().innerHTML = `<div class="cn"><p class="arc-q">Раунд ${s + 1} з ${g.sets.length}</p>${done.map(i => `<div class="cn-row g${i}"><b>${esc(set[i][0])}</b><span>${set[i][1].map(ac).join(", ")}</span><small>${esc(set[i][2])}</small></div>`).join("")}
        <div class="cn-grid ${cls || ""}">${left.map(x => `<button type="button" class="cn-w${x.w.length > 11 ? " s" : ""}" data-w="${words.indexOf(x)}" aria-pressed="${sel.has(x)}">${ac(x.w)}</button>`).join("")}</div>
        <p class="arc-say" aria-live="polite">${msg || ""}</p><div class="arc-acts">${left.length ? `<button type="button" class="arc-go" data-c="check" ${sel.size === 4 ? "" : "disabled"}>Перевірити</button><button type="button" class="arc-alt" data-c="mix">Перемішати</button>${errs > 1 ? '<button type="button" class="arc-alt" data-c="hint">Підказка</button>' : ""}` : `<button type="button" class="arc-go" data-c="next">${s + 1 < g.sets.length ? "Другий раунд" : "Результат"}</button>`}</div></div>`;
    }
    G.act = b => {
      if (b.dataset.w) { const x = words[+b.dataset.w]; if (sel.has(x)) sel.delete(x); else if (sel.size < 4) sel.add(x); sfx.pop(); paint(""); return focus(`[data-w="${b.dataset.w}"]`); }
      const c = b.dataset.c; if (c === "mix") { words = shuffle(words); paint(""); return focus('[data-c="mix"]'); }
      if (c === "hint") { const i = [0, 1, 2, 3].find(x => !done.includes(x)); dirty = true; paint(`Шукайте групу <b>${esc(set[i][0])}</b>: ${esc(set[i][2])}.`); return focus(".cn-w"); }
      if (c === "next") { s++; if (s < g.sets.length) { show(); return focus(".cn-w"); } return end(); }
      if (c === "check" && sel.size === 4) {
        const n = [0, 0, 0, 0]; sel.forEach(x => n[x.g]++); const m = Math.max(...n), i = n.indexOf(m);
        if (m === 4) { done.push(i); note(!dirty, set[i][0], set[i][1].map(plain).join(", ") + ": " + set[i][2]); dirty = false; sel.clear(); sfx.ok();
          if (done.length === 3) { const r = [0, 1, 2, 3].find(x => !done.includes(x)); done.push(r); note(true, set[r][0], set[r][2]); paint("Остання група склалася сама. Усі зв’язки знайдено!"); } else paint("Є зв’язок!"); focus(done.length === 4 ? '[data-c="next"]' : ".cn-w"); }
        else { errs++; dirty = true; sfx.no(); paint(m === 3 ? "Майже! Три слова з однієї групи, одне зайве." : "Ні, ці слова з різних груп.", "bad"); focus('[data-c="check"]'); }
      }
    };
    show(); focus(".cn-w");
  };

  /* Знайди бота: відеодзвінок на чотирьох */
  const PPL = [["Дана", 12, "#5b2e1c"], ["Лев", 200, "#22263a"], ["Устя", 330, "#c9702b"], ["Гліб", 95, "#6b4a2e"], ["Мія", 265, "#141414"], ["Орест", 45, "#8a5a2b"], ["Ніка", 170, "#b23a48"], ["Захар", 225, "#3a2a1c"]];
  const face = ([, h, hair], i) => `<svg viewBox="0 0 120 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="120" height="90" fill="hsl(${h} 45% 62%)"/><circle cx="${20 + i % 4 * 23}" cy="20" r="26" fill="hsl(${h} 50% 70%)"/><path d="M22 90 Q24 66 60 64 Q96 66 98 90 Z" fill="hsl(${(h + 150) % 360} 45% 40%)"/><rect x="52" y="52" width="16" height="16" fill="#e2ad86"/><circle cx="60" cy="40" r="20" fill="#f0c09a"/>${i % 2 ? `<path d="M39 40 Q36 14 60 15 Q85 14 81 40 Q78 27 66 27 Q50 29 42 27 Z" fill="${hair}"/>` : `<path d="M38 62 Q32 16 60 15 Q88 16 82 62 Q76 60 78 36 Q62 34 54 25 Q48 34 42 36 Q44 60 38 62 Z" fill="${hair}"/>`}<circle cx="53" cy="40" r="2.300" fill="#222"/><circle cx="67" cy="40" r="2.300" fill="#222"/><ellipse class="mo" cx="60" cy="50" rx="5" ry="2.500" fill="#8c3b3b"/></svg>`;
  RUN.spy = g => {
    const L = shuffle(g.items); let k = 0, miss, bot, out;
    function show() {
      count(k + 1, L.length); const q = L[k], ws = shuffle(q[0].map(w => [w, 0]).concat([[q[1], 1]])), ps = shuffle(PPL).slice(0, 4); miss = false; out = false; bot = ws.findIndex(x => x[1]);
      stage().innerHTML = `<div class="sp"><p class="arc-q">${esc(g.q)}</p><div class="sp-grid">${ws.map((x, i) => `<button type="button" class="sp-tile" data-v="${i}" style="--d:${i * .35}s">${face(ps[i], PPL.indexOf(ps[i]))}<span class="sp-w">${ac(x[0]).replace(/ — /, "<br>")}</span><span class="sp-n">${ps[i][0]}</span></button>`).join("")}</div><p class="arc-say" aria-live="polite">Послухайте всіх і від’єднайте бота.</p><div class="arc-acts"></div></div>`;
    }
    G.act = b => {
      if (b.classList.contains("sp-next")) { k++; if (k < L.length) { show(); focus(".sp-tile"); } else end(`<p>Ботів від’єднано: ${L.length}.</p>`); return; }
      if (!b.dataset.v || out) return;
      const nm = b.querySelector(".sp-n").textContent;
      if (+b.dataset.v !== bot) { miss = true; b.disabled = true; b.classList.add("hum"); sfx.no(); $(".arc-say").innerHTML = `${nm}: «Гей, я жива людина!» Тут усе правильно, шукайте далі.`; return; }
      out = true; note(!miss, L[k][1], L[k][2]); sfx.ok(); $$(".sp-tile").forEach(x => { x.disabled = true; }); b.classList.add("bot");
      $(".arc-say").innerHTML = `<b>Бота від’єднано.</b> ${ac(L[k][2])}`; $(".arc-acts").innerHTML = `<button type="button" class="arc-go sp-next">${k + 1 < L.length ? "Наступний дзвінок" : "Результат"}</button>`; focus(".sp-next");
    };
    show(); focus(".sp-tile");
  };

  /* Кімната-квест */
  RUN.lock = g => {
    const total = g.rooms.reduce((a, r) => a + r.i.length, 0); let r = 0, i = 0, n = 0, tries = 0;
    const norm = s => s.trim().toLowerCase().replace(/['`ʼ′]/g, "’").replace(/\u0301/g, "").replace(/\s+/g, " ");
    function show(opened) {
      const R = g.rooms[r]; tries = 0; count(n + 1, total); const q = R.i[i];
      stage().innerHTML = `<div class="lk"><div class="lk-door"><div class="lk-sign">${esc(R.n)}</div><div class="lk-bolts" role="img" aria-label="Відчинено замків: ${i} з ${R.i.length}">${R.i.map((_, j) => `<i class="${j < i ? "on" : j === i ? "now" : ""}"></i>`).join("")}</div><div class="lk-knob"></div></div>
        <div class="lk-pan">${opened ? `<p class="lk-ok">${opened}</p>` : ""}<p class="lk-s">${esc(R.s)}</p><form class="lk-f" autocomplete="off"><label for="lk-in">${esc(g.q)}</label><b class="lk-q">${esc(q[0])}</b><div class="lk-row"><input id="lk-in" ${g.num ? 'inputmode="numeric" maxlength="2"' : 'maxlength="24" autocapitalize="none"'} autocorrect="off" spellcheck="false" enterkeyhint="go"><button type="submit" class="arc-go">Відімкнути</button></div></form><p class="arc-say" aria-live="polite"></p></div></div>`;
      focus("#lk-in");
    }
    function open1(ok, v) {
      const R = g.rooms[r], q = R.i[i]; note(ok, g.num ? q[0] + " — " + q[1] : q[1], q[2]); n++; i++;
      const txt = `${ok ? "Клац! " : ""}<b>${esc(g.num ? q[0] + ": " + q[1] : q[1])}</b>. ${esc(q[2])}`;
      if (i < R.i.length) { sfx.pop(); return show(txt); }
      sfx.ok(); r++; i = 0; const fin = r >= g.rooms.length;
      stage().innerHTML = `<div class="lk"><div class="lk-door open"><div class="lk-sign">${esc(R.n)}</div><div class="lk-light"></div></div><div class="lk-pan"><p class="lk-ok">${txt}</p><p class="lk-s">${fin ? "Останні двері відчинено. Ви на волі!" : `Двері відчинено. Далі: ${esc(g.rooms[r].n.toLowerCase())}.`}</p><button type="button" class="arc-go lk-go">${fin ? "Вийти" : "Зайти"}</button></div></div>`; focus(".lk-go");
    }
    G.act = b => { if (b.classList.contains("lk-go")) { if (r < g.rooms.length) show(); else end(); } if (b.classList.contains("lk-give")) open1(false); };
    G.submit = () => {
      const inp = $("#lk-in"), v = norm(inp.value), q = g.rooms[r].i[i], a = String(q[1]); if (!v) return focus("#lk-in");
      if (v === norm(a)) return open1(tries === 0, v);
      tries++; sfx.no(); inp.classList.remove("bad"); void inp.offsetWidth; inp.classList.add("bad"); inp.select();
      $(".arc-say").innerHTML = tries === 1 ? "Замок не піддався. Перевірте ще раз." : `Підказка: ${esc(q[2].replace(g.num ? /^\[[^\]]*\]: / : /^$/, ""))}.${g.num ? "" : ` Слово починається на «${esc(a.slice(0, 2))}…», літер: ${a.length}.`} <button type="button" class="arc-link lk-give">Показати відповідь</button>`;
    };
    show();
  };

  /* ───── Картки в теорії ───── */
  const ART = {
    beat: '<rect width="96" height="60" fill="#2a1238"/>' + [[8, 0], [30, 1], [52, 2], [74, 3], [8, 4], [30, 5], [52, 0], [74, 1]].map((p, i) => `<rect x="${p[0]}" y="${i < 4 ? 9 : 33}" width="16" height="18" rx="3" fill="${["#ff5d73", "#ffc145", "#3ddbc0", "#7d8bff", "#ff9150", "#d977ff"][p[1]]}" opacity="${i % 3 ? 1 : .45}"/>`).join(""),
    swipe: '<rect width="96" height="60" fill="#f2674a"/><g transform="rotate(-9 40 40)"><rect x="26" y="10" width="30" height="40" rx="4" fill="#ffd9c9"/></g><g transform="rotate(8 56 40)"><rect x="38" y="9" width="30" height="42" rx="4" fill="#fff"/><path d="M45 32h14m-5-5 5 5-5 5" stroke="#f2674a" stroke-width="3" fill="none"/></g>',
    chat: '<rect width="96" height="60" fill="#cfd5ff"/><path d="M10 10h46v17H16l-6 6z" fill="#fff"/><path d="M86 34H38v16h42l6 5z" fill="#2f3bd0"/><path d="M17 18h30M45 42h28" stroke-width="3" stroke="#8d97dd"/>',
    run: '<rect width="96" height="60" fill="#7a2a8c"/><circle cx="48" cy="24" r="12" fill="#ffd36e"/><path d="M0 26h96v34H0z" fill="#1a1240"/><path d="M44 26h8l34 34H10z" fill="#3a2c78"/><path d="M48 28v5m0 5v7m0 6v9" stroke="#5ef2ff" stroke-width="2.500"/>',
    conn: '<rect width="96" height="60" fill="#e9edf7"/>' + ["#ffc145", "#4bb98a", "#5b8def", "#c06ad6"].map((f, r) => [0, 1, 2, 3].map(x => `<rect x="${14 + x * 18}" y="${7 + r * 12}" width="15" height="9" rx="2" fill="${f}" opacity="${(x + r) % 4 ? 1 : .4}"/>`).join("")).join(""),
    spy: '<rect width="96" height="60" fill="#1d2b3a"/>' + [["#e8a87c", 12, 6], ["#7fb7e6", 50, 6], ["#9bd08a", 12, 32], ["#ff5d73", 50, 32]].map((p, i) => `<rect x="${p[1]}" y="${p[2]}" width="34" height="22" rx="3" fill="${p[0]}"/>${i === 3 ? '<path d="M61 38l12 10m0-10L61 48" stroke="#fff" stroke-width="3"/>' : `<circle cx="${p[1] + 17}" cy="${p[2] + 9}" r="5" fill="#fff"/><path d="M${p[1] + 8} ${p[2] + 22}q9-12 18 0z" fill="#fff"/>`}`).join(""),
    lock: '<rect width="96" height="60" fill="#0f4a46"/><path d="M38 28v-8a10 10 0 0 1 20 0v8" fill="none" stroke="#e9f3ee" stroke-width="5"/><rect x="30" y="27" width="36" height="25" rx="4" fill="#f0b64a"/><circle cx="48" cy="37" r="4" fill="#0f4a46"/><path d="M48 38v8" stroke="#0f4a46" stroke-width="3"/>'
  };
  const art = k => `<svg class="arc-art" viewBox="0 0 96 60" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${ART[k]}</svg>`;
  function fill(el) {
    const t = el.dataset.arc, S = get(KEY, {}); if (!DATA[t]) return;
    el.innerHTML = `<p class="ac-lead">Три різні гри з новими завданнями. В оцінювання вони не входять, тож помиляйтеся сміливо.</p><div class="ac-list">${DATA[t].map((g, i) => { const b = S[idOf(t, i)]; return `<article class="ac-card">${art(g.k)}<div><small>${KIND[g.k].n}</small><b>${esc(g.t)}</b><p>${esc(g.d)}</p><span class="ac-foot"><button type="button" class="btn primary" data-arc-open="${t}:${i}" aria-label="Грати: ${esc(g.t)}">Грати</button>${b ? `<span>Рекорд: ${b.p} %</span>` : ""}</span></div></article>`; }).join("")}</div>`;
    el.dataset.on = "1";
  }
  const cards = () => document.querySelectorAll("[data-arc]").forEach(fill), mount = () => document.querySelectorAll("[data-arc]:not([data-on])").forEach(fill);

  /* ───── Події ───── */
  document.addEventListener("click", e => {
    if (!e.target.closest) return;
    const o = e.target.closest("[data-arc-open]"); if (o) { e.preventDefault(); const [t, i] = o.dataset.arcOpen.split(":"); return open(t, +i); }
    const b = G && e.target.closest("#arc button"); if (!b || b.disabled) return;
    const a = b.dataset.a;
    if (a === "close") return close();
    if (a === "snd") { on = !on; put(SND, on); if (!on && AC) AC.suspend(); else audio(); return paintSnd(); }
    if (a === "start") return start();
    if (a === "game") return open(G.topic, +b.dataset.i);
    if (a === "pace") { put("mg-arc-pace", +b.dataset.i); return $$('[data-a="pace"]').forEach(x => x.setAttribute("aria-pressed", x === b)); }
    if (G.view === "play" && G.act) G.act(b);
  });
  document.addEventListener("submit", e => { if (G && e.target.closest("#arc")) { e.preventDefault(); if (G.view === "play" && G.submit) G.submit(); } });
  document.addEventListener("keydown", e => {
    if (!G || !box()) return;
    if (e.key === "Escape") { e.preventDefault(); return close(); }
    if (e.key === "Tab") {
      const f = [...box().querySelectorAll("button:not([disabled]), input")].filter(x => x.getClientRects().length); if (!f.length) return;
      const a = document.activeElement; if (!box().contains(a)) { e.preventDefault(); f[0].focus(); } else if (e.shiftKey && a === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      return;
    }
    if (G.view === "play" && G.key) G.key(e);
  });
  document.addEventListener("visibilitychange", () => { if (AC) { if (document.hidden) AC.suspend(); else if (on && G) AC.resume(); } });

  const CSS = `
html.arc-open, html.arc-open body { overflow: hidden; }
.ac-lead { margin: 0 0 14px; } .ac-list { margin-top: 16px; display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; }
.ac-card { display: flex; flex-direction: column; border: 1px solid var(--line); border-radius: 12px; overflow: hidden; background: var(--bg); }
.ac-card .arc-art { width: 100%; aspect-ratio: 96/44; display: block; }
.ac-card > div { flex: 1; display: flex; flex-direction: column; gap: 6px; padding: 12px 14px 14px; } .ac-card small { color: var(--muted); font-size: 14px; } .ac-card b { font: 800 17px/1.25 var(--f-poster); } .ac-card p { margin: 0; font-size: 15px; line-height: 1.45; }
.ac-foot { margin-top: auto; padding-top: 6px; display: flex; align-items: center; gap: 12px; font-size: 14px; color: var(--muted); }
@media (max-width: 620px) { .ac-card { flex-direction: row; } .ac-card .arc-art { width: 84px; aspect-ratio: auto; object-fit: cover; flex: none; align-self: stretch; } }
.arc { --bg0: #20264d; --fg: #fff; --go: #ffd23f; --gofg: #1a1c33; --soft: rgb(255 255 255 / .16); position: fixed; inset: 0; z-index: 2000; overflow-y: auto; display: flex; flex-direction: column; background: var(--bg0); color: var(--fg); font-family: var(--f-display); font-size: 17px; line-height: 1.45; }
.arc.k-beat { --bg0: #2a1238; --go: #ffc145; } .arc.k-swipe { --bg0: #f2674a; --fg: #2b0f08; --go: #2b0f08; --gofg: #fff; --soft: rgb(255 255 255 / .38); }
.arc.k-chat { --bg0: #cfd5ff; --fg: #171b4a; --go: #2f3bd0; --gofg: #fff; --soft: #fff; } .arc.k-conn { --bg0: #e9edf7; --fg: #1a2140; --go: #1a2140; --gofg: #fff; --soft: #fff; }
.arc.k-spy { --bg0: #1d2b3a; --go: #ff7a59; --gofg: #24100a; } .arc.k-lock { --bg0: #0f4a46; --go: #f0b64a; --gofg: #1f1703; } .arc.k-run { --bg0: #171334; --go: #ffd23f; } .arc.th-day { --bg0: #24538a; } .arc.th-sunset { --bg0: #3a2a6b; } .arc.th-space { --bg0: #080c2c; --go: #a7f070; }
.arc button { font: inherit; color: inherit; cursor: pointer; touch-action: manipulation; } .arc button:disabled { cursor: default; } .arc :focus-visible { outline: 3px solid var(--go); outline-offset: 3px; } .arc h2, .arc h3, .arc p { margin: 0; } .arc [hidden] { display: none !important; }
.arc .ac { display: inline !important; position: relative; color: inherit; font: inherit; font-weight: 900; } .arc .ac::after { content: ""; position: absolute; left: 50%; bottom: calc(100% - .36em); width: .09em; min-width: 1.5px; height: .24em; margin-left: -.02em; border-radius: 1px; background: currentColor; rotate: 28deg; } .arc .ac.hi::after { bottom: calc(100% - .2em); } .arc mark { background: none; color: #c4361a; font-weight: 900; }
.arc-top { display: flex; align-items: center; gap: 12px; width: 100%; max-width: 1000px; margin: 0 auto; padding: 10px 16px; } .arc-t { flex: 1; font: 800 17px/1.2 var(--f-poster); } .arc-n { font-weight: 700; white-space: nowrap; font-variant-numeric: tabular-nums; }
.arc-ic { width: 44px; height: 44px; flex: none; border: 0; border-radius: 10px; background: var(--soft); display: grid; place-items: center; } .arc-ic svg { width: 24px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; }
.arc-stage { flex: 1; width: 100%; max-width: 1000px; margin: 0 auto; padding: 8px 16px 28px; display: flex; flex-direction: column; }
.arc-intro, .arc-end { margin: auto; max-width: 560px; display: grid; gap: 14px; justify-items: center; text-align: center; } .arc-intro .arc-art { width: min(320px, 74vw); border-radius: 14px; box-shadow: 0 0 0 4px var(--soft); }
.arc-kind { font-weight: 700; } .arc-intro h2 { font: 800 clamp(26px, 5vw, 40px)/1.12 var(--f-poster); } .arc-d { font-size: 19px; } .arc-best { font-weight: 700; }
.arc-go { min-height: 50px; padding: 10px 26px; border: 0; border-radius: 10px; background: var(--go); color: var(--gofg) !important; font-weight: 800 !important; } .arc-go:hover:not(:disabled) { filter: brightness(1.08); } .arc-go:disabled { opacity: .4; }
.arc-alt { min-height: 50px; padding: 10px 18px; border: 2px solid currentColor; border-radius: 10px; background: none; font-weight: 700 !important; } .arc-link { min-height: 44px; border: 0; background: none; text-decoration: underline; font-weight: 700 !important; }
.arc-acts { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; min-height: 50px; } .arc-q { text-align: center; font-size: 18px; font-weight: 600; } .arc-say { text-align: center; min-height: 3em; max-width: 620px; margin-inline: auto !important; }
.arc-pace { display: flex; gap: 6px; padding: 5px; border-radius: 12px; background: var(--soft); } .arc-pace button { min-height: 44px; padding: 6px 18px; border: 0; border-radius: 8px; background: none; } .arc-pace [aria-pressed="true"] { background: #fff; color: #1a1c33; font-weight: 800; }
.arc-end:focus { outline: 0; } .arc-st i { font-style: normal; font-size: 58px; line-height: 1; opacity: .25; } .arc-st i.on { opacity: 1; color: var(--go); } .arc-st i.on:nth-child(2) { font-size: 74px; } .arc-end h2 { font: 800 clamp(22px, 4vw, 30px)/1.2 var(--f-poster); }
.arc-rev { width: 100%; text-align: left; background: #fffdf6; color: #1d2140; border-radius: 12px; padding: 14px 18px; } .arc-rev h3 { font-size: 18px; } .arc-rev ul { list-style: none; margin: 8px 0 0; padding: 0; display: grid; gap: 10px; max-height: 40vh; overflow-y: auto; } .arc-rev li { display: grid; } .arc-rev span { font-size: 15px; }
.bt { margin: auto; width: 100%; max-width: 760px; display: grid; gap: 18px; } .bt-row { display: grid; grid-template-columns: 82px repeat(16, 1fr); gap: 3px; align-items: center; height: 16px; opacity: .35; } .bt-row em { font-style: normal; font-size: 12px; line-height: 1; } .bt-row i { height: 11px; border-radius: 2px; background: #47285a; } .bt-row.on { opacity: 1; }
.bt-row.on i.x { background: var(--c); } .bt-row i.now { box-shadow: 0 0 0 1px #fff6; } .bt-row.on i.x.now { background: #fff; } ${["#ff5d73", "#ffc145", "#3ddbc0", "#7d8bff", "#ff9150", "#d977ff", "#8ee35b", "#ff8fd0", "#5cc8ff", "#fff08a"].map((c, i) => `.bt-row:nth-child(${i + 1}) { --c: ${c}; }`).join(" ")}
.bt-pads { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; } .bt-pad { min-width: 52px; min-height: 66px; padding: 8px 10px; border: 0; border-radius: 10px; background: var(--c); color: #21102c !important; font: 800 26px/1 var(--f-poster) !important; box-shadow: 0 5px 0 rgb(0 0 0 / .4); } .bt-pads.syl .bt-pad { min-width: 92px; min-height: 92px; } .bt-pad:active, .bt-pad.ok { transform: translateY(4px); box-shadow: 0 1px 0 rgb(0 0 0 / .4); }
.bt-pad.ok { background: #fff; } .bt-pad.no { opacity: .35; text-decoration: line-through; } .bt-pad:disabled:not(.ok):not(.no) { opacity: .6; } .c0 { --c: #ff7386; } .c1 { --c: #ffc145; } .c2 { --c: #3ddbc0; } .c3 { --c: #98a3ff; } .c4 { --c: #ff9f66; } .c5 { --c: #e094ff; }
.sw { margin: auto; width: 100%; max-width: 440px; display: grid; gap: 16px; } .sw-deck { position: relative; height: min(46vh, 360px); } .sw-card { position: absolute; inset: 0; border-radius: 18px; background: #fff; color: #2b0f08; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; padding: 20px; text-align: center; box-shadow: 0 8px 24px rgb(90 20 5 / .25); } .sw-card.b1 { transform: translateY(10px) scale(.96); background: #ffe9e0; } .sw-card.b2 { transform: translateY(20px) scale(.92); background: #ffd0bf; }
.sw-card.top { touch-action: pan-y; cursor: grab; user-select: none; } .sw-card b { font: 800 clamp(25px, 7vw, 36px)/1.2 var(--f-poster); overflow-wrap: anywhere; } .sw-card.bad { background: #fff4c9; cursor: default; } .sw-tag { position: absolute; top: 16px; max-width: 62%; padding: 6px 12px; border-radius: 8px; background: #2b0f08; color: #fff; font-weight: 800; opacity: 0; } .sw-tag.l { left: 16px; } .sw-tag.r { right: 16px; } .tl .sw-tag.l, .tr .sw-tag.r { opacity: 1; }
.sw .arc-say { min-height: 3em; order: 3; } .sw-btns { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; } .sw-btns button { min-height: 60px; padding: 8px 10px; border: 0; border-radius: 12px; background: #2b0f08; color: #fff; font-weight: 700; overflow-wrap: anywhere; } .sw-btns i { font-style: normal; }
.ch { flex: 1; width: 100%; max-width: 560px; height: calc(100dvh - 104px); min-height: 420px; margin: 0 auto; display: flex; flex-direction: column; background: #eef0ff; border-radius: 18px; overflow: hidden; } .ch-h { display: flex; gap: 12px; align-items: center; padding: 12px 16px; background: #fff; } .ch-h small { display: block; font-size: 14px; color: #555b8a; } .ch-ava { width: 42px; height: 42px; border-radius: 50%; background: #2f3bd0; color: #fff; display: grid; place-items: center; font-weight: 800; }
.ch-log { flex: 1; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 8px; } .ch-log > :first-child { margin-top: auto; } .ch-m { max-width: 84%; padding: 9px 14px; border-radius: 16px; font-size: 16px; } .ch-m > b { display: block; font-size: 14px; } .ch-m.in { align-self: flex-start; background: #fff; border-bottom-left-radius: 4px; } .ch-m.me { align-self: flex-end; background: #2f3bd0; color: #fff; border-bottom-right-radius: 4px; } .ch-m.me.bad { background: #a9aed6; color: #171b4a; } .ch-m.tip { align-self: center; max-width: 94%; background: #d5f0e0; color: #0d4a2b; font-size: 15px; border-radius: 10px; } .ch-m.tip.no { background: #ffe3b3; color: #4d2f00; }
.dots { display: inline-flex; gap: 4px; padding: 6px 0; } .dots i { width: 7px; height: 7px; border-radius: 50%; background: #8d97dd; animation: arc-dot 1s infinite alternate; } .dots i:nth-child(2) { animation-delay: .2s; } .dots i:nth-child(3) { animation-delay: .4s; } @keyframes arc-dot { to { opacity: .2; transform: translateY(-3px); } }
.ch-ans { padding: 12px 14px; background: #fff; display: grid; gap: 8px; min-height: 60px; } .ch-ans p { font-weight: 700; font-size: 16px; } .ch-o { min-height: 48px; padding: 9px 14px; text-align: left; border: 2px solid #2f3bd0; border-radius: 14px; background: #fff; color: #171b4a; } .ch-o:hover { background: #e4e7ff; }
.rn { flex: 1; position: relative; width: 100%; display: flex; flex-direction: column; gap: 10px; min-height: 420px; max-height: 760px; } .rn-hud { text-align: center; } .rn-w { font: 800 clamp(26px, 6vw, 42px)/1.2 var(--f-poster); } .rn-w mark { color: var(--go); } .rn canvas { flex: 1; width: 100%; min-height: 230px; height: 0; border-radius: 16px; touch-action: manipulation; }
.rn-lanes { display: flex; gap: 8px; } .rn-lanes button { flex: 1; min-height: 58px; border: 2px solid rgb(255 255 255 / .5); border-radius: 12px; background: rgb(255 255 255 / .1); color: #fff; font-size: 21px; font-weight: 800; } .rn-lanes [aria-pressed="true"] { background: var(--go); color: var(--gofg); border-color: var(--go); }
.rn-stop { position: absolute; left: 50%; top: 50%; translate: -50% -50%; width: min(440px, 92%); padding: 20px; border-radius: 16px; background: #fffdf6; color: #1d2140; text-align: center; display: grid; gap: 10px; justify-items: center; } .rn-stop b { font-size: 22px; }
.cn { margin: auto; width: 100%; max-width: 760px; display: grid; gap: 10px; } .cn-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; } .cn-w { min-height: 74px; padding: 6px 4px; border: 0; border-radius: 8px; background: #fff; font-weight: 700 !important; font-size: 18px !important; line-height: 1.2 !important; overflow-wrap: anywhere; hyphens: manual; box-shadow: 0 2px 0 #c5cde2; } .cn-w:hover { background: #f7f9ff; } .cn-w[aria-pressed="true"] { background: #1a2140; color: #fff; }
.cn-row { padding: 10px 14px; border-radius: 8px; display: grid; gap: 2px; text-align: center; color: #14182e; } .cn-row small { font-size: 14px; } .g0 { background: #ffc94f; } .g1 { background: #7fd3ab; } .g2 { background: #9dbcf8; } .g3 { background: #dda2ec; } .cn-grid.bad { animation: arc-shk .35s; } @keyframes arc-shk { 25% { transform: translateX(-7px); } 60% { transform: translateX(7px); } }
.sp { margin: auto; width: 100%; max-width: 760px; display: grid; gap: 14px; } .sp-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; } .sp-tile { position: relative; padding: 0; border: 3px solid transparent; border-radius: 14px; overflow: hidden; background: #0e1721; } .sp-tile svg { width: 100%; display: block; max-height: 25vh; } .sp-tile:hover:not(:disabled) { border-color: #ff7a59; } .sp-w { display: block; padding: 10px 6px; font-size: clamp(17px, 3.4vw, 23px); font-weight: 800; line-height: 1.25; overflow-wrap: anywhere; } .sp-n { position: absolute; left: 8px; top: 8px; padding: 2px 9px; border-radius: 6px; background: rgb(0 0 0 / .6); font-size: 14px; }
.sp-tile .mo { animation: arc-mo .5s var(--d) infinite alternate; transform-origin: 60px 50px; } @keyframes arc-mo { to { transform: scaleY(2.1); } } .sp-tile:disabled .mo { animation: none; } .sp-tile.hum { border-color: #6fd39c; opacity: .75; } .sp-tile.bot { border-color: #ff5d73; } .sp-tile.bot svg { filter: grayscale(1) contrast(1.6); animation: arc-gl .5s steps(4); } .sp-tile.bot .sp-w { text-decoration: line-through; } .sp-tile.bot::after { content: "БОТ"; position: absolute; left: 50%; top: 24%; translate: -50% 0; rotate: -8deg; padding: 4px 16px; border: 4px solid #ff5d73; border-radius: 8px; background: #0e1721; font: 900 24px/1.2 var(--f-poster); color: #ff5d73; } @keyframes arc-gl { 25% { transform: translate(6px, -3px) skewX(9deg); } 50% { transform: translate(-7px, 2px); } 75% { transform: translate(4px, 3px) skewX(-7deg); } }
.lk { margin: auto; width: 100%; max-width: 820px; display: grid; grid-template-columns: 240px 1fr; gap: 34px; align-items: center; } .lk-door { position: relative; height: 380px; border-radius: 8px 8px 0 0; background: #7a4a2b; box-shadow: inset 0 0 0 10px #5d3720, inset 0 0 0 14px #8f5a36, 0 6px 0 #0a3431; } .lk-sign { position: absolute; top: 34px; left: 28px; right: 28px; padding: 8px; background: #f0b64a; color: #1f1703; border-radius: 4px; text-align: center; font-weight: 800; font-size: 16px; line-height: 1.2; } .lk-bolts { position: absolute; left: 0; right: 0; top: 128px; display: grid; gap: 18px; justify-items: center; } .lk-bolts i { width: 120px; height: 26px; border-radius: 13px; background: #33201a; position: relative; } .lk-bolts i::after { content: ""; position: absolute; left: 4px; top: 4px; width: 62px; height: 18px; border-radius: 9px; background: #c9c4b6; transition: transform .3s; } .lk-bolts i.now::after { background: #ff7a59; } .lk-bolts i.on::after { transform: translateX(50px); background: #7fe0a8; } .lk-knob { position: absolute; right: 26px; bottom: 76px; width: 24px; height: 24px; border-radius: 50%; background: #f0b64a; }
.lk-door.open { background: #fff0bd; box-shadow: inset 0 0 0 10px #5d3720, 0 6px 0 #0a3431; } .lk-pan { display: grid; gap: 14px; justify-items: start; } .lk-pan .arc-say { text-align: left; margin-inline: 0 !important; } .lk-s { font-size: 18px; } .lk-ok { padding: 8px 14px; border-radius: 8px; background: #17635d; } .lk-f { display: grid; gap: 8px; width: 100%; } .lk-q { font: 800 clamp(22px, 4.5vw, 32px)/1.2 var(--f-poster); } .lk-row { display: flex; gap: 10px; flex-wrap: wrap; } .lk-row input { flex: 1 1 190px; min-width: 0; min-height: 52px; padding: 8px 14px; border: 3px solid #f0b64a; border-radius: 10px; background: #fffdf6; color: #1f1703; font: 700 21px var(--f-display); } .lk-row input.bad { animation: arc-shk .35s; border-color: #ff7a59; }
@media (max-width: 640px) { .arc-stage { padding: 4px 12px 20px; } .arc-top { padding: 8px 12px; } .cn-grid { gap: 6px; } .cn-w { font-size: 14px !important; min-height: 64px; padding: 4px 2px; } .cn-w.s { font-size: 12.5px !important; } .lk { grid-template-columns: 1fr; gap: 16px; margin-top: 0; } .lk-door { height: 118px; border-radius: 8px; } .lk-sign { top: 22px; left: 22px; right: auto; max-width: 150px; } .lk-bolts { left: auto; right: 58px; top: 20px; gap: 8px; } .lk-bolts i { width: 90px; height: 20px; } .lk-bolts i::after { width: 40px; height: 12px; } .lk-knob { right: 22px; bottom: 47px; } .bt-pads.syl .bt-pad { min-width: 74px; min-height: 76px; } .bt-pad { font-size: 21px !important; min-width: 46px; min-height: 56px; } .bt-row { grid-template-columns: 74px repeat(16, 1fr); height: 14px; } .rn-lanes button { font-size: 18px; } .ch { height: calc(100dvh - 86px); } .arc-acts > .arc-go, .arc-acts > .arc-alt { flex: 1 1 auto; } }
@media (max-height: 620px) { .bt-row { height: 10px; } .bt-row i { height: 7px; } .bt { gap: 10px; } }
@media (prefers-reduced-motion: reduce) { .arc *, .arc *::after { animation: none !important; transition: none !important; } }`;
  const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);

  /* Для arcade2.js: додати вид гри (назва, пояснення, малюнок, стилі, рушій). */
  const add = (k, o) => { KIND[k] = { n: o.n, how: o.how }; ART[k] = o.art; RUN[k] = o.run; const e = document.createElement("style"); e.textContent = o.css; document.head.appendChild(e); };
  window.MGArc = { open, close, get state() { return G; }, DATA, kit: { $, $$, stage, esc, ac, shuffle, calm, later, focus, sfx, count, note, end, state: () => G, add } };
  new MutationObserver(mount).observe(document.documentElement, { childList: true, subtree: true });
  mount();
})();
