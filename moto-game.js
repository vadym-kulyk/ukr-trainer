/* Гра «Мотозбір» у теорії теми «Розбір речення за членами» (theory/cr_all.html: <div class="moto-card" data-moto></div>).
   П’ять трас: на кожній — 5 речень і бос. За перемогу над босом — деталь мотоцикла; після фіналу мотоцикл зібрано.
   Бонуси: фара (показує питання до кожного слова), ключ (виправляє одне слово), шолом (захищає від однієї помилки),
   серії правильних відповідей множать монети, за монети в гаражі можна купити бонуси.
   Гра не входить в оцінювання: нічого не надсилаємо на сервер, прогрес лише на цьому пристрої (localStorage). */
(function () {
  "use strict";
  const KEY = "mg-moto-v1";
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = a => a[Math.floor(Math.random() * a.length)];

  const RN = ["підмет", "присудок", "означення", "додаток", "обставина"];
  const RS = ["підмет", "присудок", "означ.", "додаток", "обстав."];

  /* Довші речення для босів і фіналу. Формат той самий, що в data-syntax.js: [член]цифра{питання}. */
  const EXTRA = [
    "[Високі]2{які?} [тополі]0{що?} [тихо]4{як?} [шелестять]1{що роблять?} [зеленим]2{яким?} [листям]3{чим?}.",
    "[Наш]2{чий?} [клас]0{що?} [восени]4{коли?} [посадив]1{що зробив?} [молоді]2{які?} [яблуні]3{що?} [біля школи]4{де?}.",
    "[Маленька]2{яка?} [Марійка]0{хто?} [старанно]4{як?} [малювала]1{що робила?} [мамі]3{кому?} [святкову]2{яку?} [листівку]3{що?}.",
    "[Учора]4{коли?} [наша]2{чия?} [команда]0{що?} [упевнено]4{як?} [перемогла]1{що зробила?} [сильного]2{якого?} [суперника]3{кого?}.",
    "[Уранці]4{коли?} [дідусь]0{хто?} [розповів]1{що зробив?} [онукам]3{кому?} [смішну]2{яку?} [казку]3{що?}.",
    "[Золоте]2{яке?} [листя]0{що?} [повільно]4{як?} [кружляло]1{що робило?} [над стежкою]4{де?}.",
    "[Ми]0{хто?} [радісно]4{як?} [зустріли]1{що зробили?} [нового]2{якого?} [вчителя]3{кого?}.",
    "[Зимового]2{якого?} [вечора]4{коли?} [бабуся]0{хто?} [в’язала]1{що робила?} [онукові]3{кому?} [теплі]2{які?} [рукавиці]3{що?}.",
    "[Яскраве]2{яке?} [сонце]0{що?} [швидко]4{як?} [розтопило]1{що зробило?} [весняний]2{який?} [сніг]3{що?}.",
    "[Мій]2{чий?} [старший]2{який?} [брат]0{хто?} [щовечора]4{коли?} [читає]1{що робить?} [цікаві]2{які?} [книжки]3{що?}.",
    "[На галявині]4{де?} [діти]0{хто?} [швидко]4{як?} [розпалили]1{що зробили?} [невелике]2{яке?} [багаття]3{що?}."
  ];

  const LV = [
    { name: "Траса «Основа»", tools: [0, 1], need: 0, part: "колеса", road: 5, bt: 45,
      task: "Підкресліть граматичну основу: підмет і присудок.",
      tip: "Спершу знайдіть присудок (що робить? який? хто він?), а від нього спитайте: хто? що?",
      boss: { n: "Безпідметник", a: "👾", say: ["Я сховав підмет у кінець речення. Шукай!", "Присудок буває з двох слів — не загуби половину!", "«Учора» на початку — це ж підмет, правда? Хе-хе."], ouch: ["Ой! Знайшов…", "Не може бути!", "Ти бачиш мене наскрізь!"] },
      trick: s => { const u = s.filter(x => x.r != null), i0 = u.findIndex(x => x.r === 0), i1 = u.findIndex(x => x.r === 1); return i0 > i1 || / /.test(u[i1] ? u[i1].t : "") || s.some(x => x.r == null && /—/.test(x.t)); } },
    { name: "Хвиляста траса", tools: [0, 1, 2], need: 2, part: "раму", road: 5, bt: 45,
      task: "Підкресліть підмет, присудок і означення.",
      tip: "Означення залежить від іменника й відповідає на питання який? чий? котрий?",
      boss: { n: "Хвиляста Змія", a: "🐍", say: ["Ш-ш-ш… «до школи» — теж означення? Перевір!", "Не кожне слово при іменнику — означення, ш-ш-ш…", "Я обвилася навколо підмета. Знайдеш?"], ouch: ["Ш-ш-ш! Боляче!", "Моя хвиля збилася!", "Ш-ш… влучно."] } },
    { name: "Пунктирний тунель", tools: [0, 1, 2, 3], need: 3, part: "двигун", road: 5, bt: 50,
      task: "Підкресліть підмет, присудок, означення й додаток.",
      tip: "Додаток залежить від дієслова й відповідає на питання непрямих відмінків: кого? чого? кому? чим? про що?",
      boss: { n: "Пунктирний Привид", a: "👻", say: ["У-у-у! «Нас» — це підмет чи додаток?", "Підмет завжди в називному відмінку… а може, ні? У-у-у!", "Я ховаюся між пунктирами!"], ouch: ["У-у-у… мене видно!", "Ай! Пунктир розірвався!", "Ти не боїшся привидів?!"] } },
    { name: "Перевал обставин", tools: [0, 1, 2, 3, 4], need: 4, part: "бак і сидіння", road: 5, bt: 55,
      task: "Розберіть речення за членами.",
      tip: "Обставина відповідає на питання де? куди? коли? як? чому? навіщо?",
      boss: { n: "Граф Обставин", a: "🦇", say: ["Де? Коли? Як? Я заплутаю тебе в питаннях!", "«На автобус» — обставина місця? Ха-ха!", "Ніч, перевал і я — тікай!"], ouch: ["Аргх! Влучно!", "Моє крило!", "Ти знаєш усі питання?!"] } },
    { name: "Гран-прі «Повний розбір»", tools: [0, 1, 2, 3, 4], need: null, part: "кермо й фару", road: 5, bt: 40, rt: 75, final: true,
      task: "Розберіть речення за членами. Пальне обмежене!",
      tip: "Порядок: присудок → підмет → другорядні при підметі → другорядні при присудку.",
      boss: { n: "Король Плутанини", a: "👑", say: ["Усі члени речення разом — і всі проти тебе!", "Мій трон стоїть на помилках учнів!", "Ніхто ще не забрав у мене кермо!"], ouch: ["Що?! Моя корона!", "Неможливо!", "Ти справжній майстер розбору?!"] } }
  ];
  const PAINT = [["#e63946", "червоний"], ["#2f6bff", "синій"], ["#13a36b", "зелений"], ["#ff9f1c", "помаранчевий"], ["#8338ec", "фіолетовий"], ["#d4a514", "золотий"]];
  const SHOP = { lamp: ["🔦", "Фара", 30, "показує питання до кожного слова"], key: ["🔧", "Ключ", 40, "правильно підкреслює одне слово"], helmet: ["🪖", "Шолом", 50, "захищає від однієї помилки"] };
  const PRAISE = ["Чисто!", "Як по маслу!", "Повний газ!", "Ідеальний поворот!", "Двигун співає!", "Без жодної подряпини!"];

  function load() {
    const d = { lvl: 0, stars: [], coins: 0, paint: 0, inv: { lamp: 2, key: 1, helmet: 0 } };
    try { const o = JSON.parse(localStorage.getItem(KEY) || "null"); if (o) { Object.assign(d, o); d.inv = Object.assign({ lamp: 0, key: 0, helmet: 0 }, o.inv); } } catch (e) { /* приватний режим */ }
    return d;
  }
  let SV = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(SV)); } catch (e) { /* приватний режим */ } }

  function parse(s) {
    const re = /\[([^\]]+)\](\d)\{([^}]*)\}/g, out = []; let last = 0, m;
    while ((m = re.exec(s))) {
      if (m.index > last && s.slice(last, m.index).trim()) out.push({ t: s.slice(last, m.index).trim() });
      out.push({ t: m[1], r: +m[2], q: m[3] }); last = re.lastIndex;
    }
    if (s.slice(last).trim()) out.push({ t: s.slice(last).trim() });
    return out;
  }
  let POOL = null;
  function pool() {
    if (POOL) return POOL;
    const t = (window.TOPICS || []).find(x => x.id === "cr_all");
    return POOL = ((t && t.parse && t.parse.sents) || []).concat(EXTRA).map(parse);
  }

  /* ───── Мотоцикл: деталі з’являються в порядку колеса → рама → двигун → бак → кермо ───── */
  function bike(n, paint, cls) {
    const on = i => n > i ? "" : " ghost";
    const wheel = cx => `<g class="wh"><circle cx="${cx}" cy="140" r="34" class="tire"/><circle cx="${cx}" cy="140" r="23" class="rim"/><g class="spk" style="transform-origin:${cx}px 140px">${[0, 45, 90, 135].map(a => `<line x1="${cx}" y1="117" x2="${cx}" y2="163" transform="rotate(${a} ${cx} 140)"/>`).join("")}</g><circle cx="${cx}" cy="140" r="5" class="hub"/></g>`;
    return `<svg class="bike ${cls || ""}" viewBox="0 0 330 190" style="--paint:${paint}" role="img" aria-label="Мотоцикл: зібрано деталей ${Math.min(n, 5)} з 5">
      <g class="pt${on(2)}"><path d="M140 136 Q118 158 40 150" class="pipe"/><rect x="126" y="104" width="56" height="34" rx="7" class="eng"/><path d="M134 112 H174 M134 120 H174 M134 128 H174" class="fin"/></g>
      <g class="pt${on(1)}"><path d="M75 140 L128 100 L204 96 L248 140 M128 100 L152 140 L75 140 M226 64 L248 140" class="fr"/></g>
      <g class="pt${on(3)}"><path d="M148 97 Q158 70 196 72 Q214 76 210 97 Z" class="tank"/><path d="M88 93 Q116 80 150 89 L148 99 L92 101 Z" class="seat"/></g>
      <g class="pt${on(4)}"><path d="M226 64 L214 46 L200 44" class="bar"/><circle cx="240" cy="80" r="10" class="lamp"/>${n > 4 ? '<path d="M252 74 L320 58 L320 104 L252 88 Z" class="beam"/>' : ""}</g>
      <g class="pt${on(0)}">${wheel(75)}${wheel(248)}</g></svg>`;
  }

  /* ───── Стан гри ───── */
  let G = { view: "garage" }, tick = null;
  const paintC = () => PAINT[Math.min(SV.paint, PAINT.length - 1)][0];
  const stopT = () => { if (tick) { clearInterval(tick); tick = null; } };

  function startLevel(i) {
    const L = LV[i], all = pool().filter(s => L.need == null || s.some(u => u.r === L.need));
    const units = s => s.filter(u => u.r != null && L.tools.includes(u.r)).length;
    let bossPool = L.trick ? all.filter(L.trick) : shuffle(all).sort((a, b) => units(b) - units(a)).slice(0, 9);
    if (bossPool.length < 3) bossPool = all;
    const boss = shuffle(bossPool).slice(0, 3);
    let rest = all.filter(s => !boss.includes(s));
    if (L.final) rest = rest.sort((a, b) => units(b) - units(a)).slice(0, 14);
    const road = shuffle(rest).slice(0, L.road);
    G = { view: "play", li: i, L, road, boss, phase: "road", k: 0, hearts: 3, earned: 0, streak: 0, best: 0, shield: false,
      gold: Math.floor(Math.random() * road.length), hp: 0, hpMax: boss.reduce((n, s) => n + units(s), 0), say: pick(L.boss.say) };
    G.hp = G.hpMax;
    newSent();
  }
  const sent = () => G.phase === "road" ? G.road[G.k] : G.boss[G.k];
  const expect = u => u.r != null && G.L.tools.includes(u.r) ? u.r : null;
  function newSent() {
    const s = sent();
    G.marks = s.map(() => null); G.bad = new Set(); G.hint = false; G.done = false; G.tries = 0; G.msg = null; G.hitDone = new Set();
    G.tool = G.L.tools[0];
    stopT();
    const t = G.phase === "boss" ? G.L.bt : G.L.rt;
    if (t) { G.tmax = t; G.time = t; tick = setInterval(timerStep, 250); }
  }
  function timerStep() {
    if (G.view !== "play" || G.done) return;
    G.time -= 0.25;
    const f = document.querySelector(".mt-fuel");
    if (f) { f.querySelector("i").style.width = Math.max(0, G.time / G.tmax * 100) + "%"; f.classList.toggle("low", G.time < 10); f.querySelector("b").textContent = Math.max(0, Math.ceil(G.time)) + " с"; }
    if (G.time <= 0) {
      G.time = Math.round(G.tmax / 2);
      hurt("Пальне скінчилося! " + (G.phase === "boss" ? G.L.boss.n + " атакує." : ""));
      render();
    }
  }
  function hurt(why) {
    G.streak = 0;
    if (G.shield) { G.shield = false; G.msg = { k: "warn", h: "Шолом урятував!", t: why }; return; }
    G.hearts--; G.fx = "hurt";
    if (G.hearts <= 0) { stopT(); G.view = "lose"; return; }
    G.msg = { k: "bad", h: why.split("!")[0] + "!", t: why.split("!").slice(1).join("!") };
  }
  const mult = () => G.streak >= 5 ? 3 : G.streak >= 3 ? 2 : 1;

  function check() {
    const s = sent(); G.tries++;
    G.bad = new Set(); let fresh = 0;
    s.forEach((u, i) => {
      if (u.r == null) return;
      const e = expect(u);
      if (G.marks[i] !== e) G.bad.add(i);
      else if (e != null && !G.hitDone.has(i)) { G.hitDone.add(i); fresh++; }
    });
    if (G.phase === "boss" && fresh) { G.hp = Math.max(0, G.hp - fresh); G.fx = "hit"; G.say = pick(G.L.boss.ouch); }
    if (!G.bad.size) {
      G.done = true; stopT();
      if (G.tries === 1) G.streak++; else G.streak = 0;
      G.best = Math.max(G.best, G.streak);
      let c = (G.tries === 1 ? 10 : 4) * mult();
      const gold = G.phase === "road" && G.k === G.gold;
      if (gold) c *= 2;
      if (G.phase === "boss") c += 5;
      G.earned += c;
      let extra = "";
      if (G.tries === 1 && G.streak === 3) { SV.inv.lamp++; extra = " Серія 3: +1 фара 🔦"; }
      if (G.tries === 1 && G.streak === 5) { SV.inv.helmet++; extra = " Серія 5: +1 шолом 🪖"; }
      if (G.tries === 1 && G.streak === 8) { SV.inv.key++; extra = " Серія 8: +1 ключ 🔧"; }
      save();
      G.msg = { k: "ok", h: (G.tries === 1 ? pick(PRAISE) : "Виправлено!") + ` +${c} 🪙`, t: (gold ? "Золоте речення: монети ×2. " : "") + (mult() > 1 ? `Нітро ×${mult()}! ` : "") + extra };
      return;
    }
    const w = [...G.bad].slice(0, 2).map(i => `«${esc(s[i].t)}» — спитайте від головного слова: <b>${esc(s[i].q)}</b>`).join("<br>");
    hurt(G.phase === "boss" ? `Мимо! ${G.L.boss.n} б’є у відповідь.` : "Занос!");
    if (G.view === "play" && G.msg) G.msg.t = (G.msg.t ? G.msg.t + "<br>" : "") + `Помилок: ${G.bad.size}. Виправте червоні слова.<br>${w}`;
  }
  function next() {
    const list = G.phase === "road" ? G.road : G.boss;
    if (G.k + 1 < list.length) { G.k++; newSent(); return; }
    if (G.phase === "road") { G.phase = "boss"; G.k = 0; G.view = "bossIntro"; stopT(); return; }
    finishLevel();
  }
  function finishLevel() {
    stopT();
    const i = G.li, st = G.hearts;
    const first = SV.lvl <= i;
    SV.stars[i] = Math.max(SV.stars[i] || 0, st);
    SV.lvl = Math.max(SV.lvl, i + 1);
    SV.coins += G.earned + 20 * st;
    save();
    G.view = i === LV.length - 1 && first ? "prize" : "part"; G.first = first; G.st = st;
  }
  function useItem(k) {
    if (!SV.inv[k] || G.done) return;
    const s = sent();
    if (k === "lamp") { if (G.hint) return; G.hint = true; }
    if (k === "helmet") { if (G.shield) return; G.shield = true; }
    if (k === "key") {
      const i = s.findIndex((u, j) => u.r != null && G.marks[j] !== expect(u) && expect(u) != null);
      const j = i >= 0 ? i : s.findIndex((u, j2) => u.r != null && G.marks[j2] !== expect(u));
      if (j < 0) return;
      G.marks[j] = expect(s[j]); G.bad.delete(j); G.fixed = j;
    }
    SV.inv[k]--; save();
  }

  /* ───── Екрани ───── */
  const hearts = () => [0, 1, 2].map(i => `<span class="${i < G.hearts ? "on" : ""}">❤</span>`).join("");
  const starsHtml = n => [0, 1, 2].map(i => `<span class="${i < n ? "on" : ""}">★</span>`).join("");
  const confetti = () => `<div class="mt-conf" aria-hidden="true">${Array.from({ length: 36 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${PAINT[i % PAINT.length][0]};animation-delay:${(Math.random() * 1.2).toFixed(2)}s;animation-duration:${(2 + Math.random() * 1.5).toFixed(2)}s"></i>`).join("")}</div>`;

  function garage() {
    const n = SV.lvl, won = n >= LV.length;
    const map = LV.map((L, i) => {
      const lock = i > n, cur = i === n;
      return `<button type="button" class="mt-lv${lock ? " lock" : ""}${cur ? " cur" : ""}" data-m="lv" data-i="${i}" ${lock ? "disabled" : ""}>
        <span class="mt-lv-ava">${lock ? "🔒" : L.boss.a}</span><span class="mt-lv-t"><b>${i + 1}. ${esc(L.name)}</b><small>${esc(RN.filter((_, r) => L.tools.includes(r)).join(", "))} · бос ${esc(L.boss.n)}</small></span>
        <span class="mt-lv-s">${SV.stars[i] ? `<span class="mt-st">${starsHtml(SV.stars[i])}</span>` : cur ? "Грати" : ""}</span></button>`;
    }).join("");
    const unlocked = won ? Math.min(PAINT.length, 1 + Math.floor(SV.stars.reduce((a, b) => a + (b || 0), 0) / 3)) : 0;
    const paints = won ? `<div class="mt-paint"><b>Фарба для мотоцикла</b><div>${PAINT.map((p, i) => `<button type="button" data-m="paint" data-i="${i}" class="${SV.paint === i ? "on" : ""}" style="--c:${p[0]}" ${i >= unlocked ? "disabled" : ""} aria-label="${p[1]}${i >= unlocked ? " (закрито)" : ""}">${i >= unlocked ? "🔒" : ""}</button>`).join("")}</div><small>Нові кольори відкриваються за зірки: кожні 3 ★ — новий колір.</small></div>` : "";
    const shop = Object.keys(SHOP).map(k => `<button type="button" class="mt-shop-i" data-m="buy" data-k="${k}" ${SV.coins < SHOP[k][2] ? "disabled" : ""}><span>${SHOP[k][0]}</span><b>${SHOP[k][1]} · ${SV.inv[k]} шт.</b><small>${SHOP[k][3]}</small><em>${SHOP[k][2]} 🪙</em></button>`).join("");
    return `<div class="mt-top"><button type="button" class="mt-x" data-m="close" aria-label="Закрити гру">✕</button><b class="mt-logo">Мотозбір</b><span class="mt-coins">🪙 ${SV.coins}</span></div>
      <div class="mt-garage">
        <div class="mt-show">${bike(n, paintC(), won ? "won" : "")}<p>${won ? "Мотоцикл зібрано! Ви — майстер розбору речення." : `Зібрано деталей: <b>${n} з 5</b>. Наступна — ${esc(LV[n].part)}.`}</p></div>
        <div class="mt-map">${map}</div>
        ${paints}
        <div class="mt-shop"><b>Магазин бонусів</b><div>${shop}</div></div>
        <p class="mt-note">Гра не входить в оцінювання. Прогрес зберігається лише на цьому пристрої. <button type="button" class="mt-link" data-m="reset">Почати з нуля</button></p>
      </div>`;
  }

  function play() {
    const L = G.L, s = sent(), boss = G.phase === "boss";
    const list = G.phase === "road" ? G.road : G.boss;
    const track = G.road.map((_, i) => `<i class="${G.phase === "boss" || i < G.k ? "ok" : i === G.k ? "now" : ""}${i === G.gold ? " gold" : ""}"></i>`).join("") + `<span class="${boss ? "now" : ""}">${L.boss.a}</span>`;
    const chips = s.map((u, i) => {
      if (u.r == null) return `<span class="mt-p">${esc(u.t)}</span>`;
      const m = G.marks[i], bad = G.bad.has(i), ok = G.done && expect(u) != null;
      return `<button type="button" class="mt-u${m != null ? " m" + m : ""}${bad ? " bad" : ""}${ok ? " ok" : ""}${G.fixed === i ? " fix" : ""}" data-m="u" data-i="${i}" ${G.done ? "disabled" : ""} data-r="${m != null ? m : ""}">
        ${G.hint ? `<small class="mt-q">${esc(u.q)}</small>` : ""}<span>${esc(u.t)}</span><em>${m != null ? RS[m] : "&nbsp;"}</em></button>`;
    }).join(" ");
    G.fixed = null;
    const tools = L.tools.map(r => `<button type="button" class="mt-tool${G.tool === r ? " on" : ""}" data-m="tool" data-r="${r}" aria-pressed="${G.tool === r}"><span class="m${r}" data-r="${r}">${RN[r]}</span><kbd>${L.tools.indexOf(r) + 1}</kbd></button>`).join("");
    const items = Object.keys(SHOP).map(k => {
      const active = (k === "lamp" && G.hint) || (k === "helmet" && G.shield);
      return `<button type="button" class="mt-item${active ? " on" : ""}" data-m="item" data-k="${k}" ${!SV.inv[k] || G.done || active ? "disabled" : ""} title="${SHOP[k][3]}">${SHOP[k][0]} ${SHOP[k][1]} <b>${SV.inv[k]}</b></button>`;
    }).join("");
    const msg = G.msg ? `<div class="mt-fb ${G.msg.k}"><b>${G.msg.h}</b>${G.msg.t ? `<span>${G.msg.t}</span>` : ""}</div>` : "";
    const fx = G.fx; G.fx = null;
    return `<div class="mt-top${fx === "hurt" ? " hurt" : ""}"><button type="button" class="mt-x" data-m="garage" aria-label="До гаража">✕</button><b class="mt-lvname">${esc(L.name)}</b>
        <span class="mt-hearts" aria-label="Життів: ${G.hearts}">${hearts()}</span>${G.shield ? '<span title="Шолом">🪖</span>' : ""}<span class="mt-coins">🪙 ${G.earned}${mult() > 1 ? ` <i class="mt-nitro">🔥×${mult()}</i>` : ""}</span></div>
      <div class="mt-track">${track}</div>
      ${boss ? `<div class="mt-boss${fx === "hit" ? " hit" : ""}"><span class="mt-ava">${L.boss.a}</span><div><b>${esc(L.boss.n)}</b><div class="mt-hp" aria-label="Сила боса: ${G.hp} з ${G.hpMax}"><i style="width:${G.hp / G.hpMax * 100}%"></i></div><p class="mt-say">${esc(G.say)}</p></div></div>` : ""}
      ${G.tmax ? `<div class="mt-fuel${G.time < 10 ? " low" : ""}"><span>⛽</span><div><i style="width:${Math.max(0, G.time / G.tmax * 100)}%"></i></div><b>${Math.ceil(G.time)} с</b></div>` : ""}
      <div class="mt-card">
        <p class="mt-task">${G.phase === "road" && G.k === G.gold ? "⭐ <b>Золоте речення!</b> " : ""}${boss ? `Бій з босом: речення ${G.k + 1} з ${list.length}. ` : `Речення ${G.k + 1} з ${list.length}. `}${esc(L.task)}</p>
        <div class="mt-sent">${chips}</div>
        ${msg}
      </div>
      ${G.done ? "" : `<div class="mt-tools" role="group" aria-label="Чим підкреслюємо">${tools}</div><div class="mt-items">${items}</div>`}
      <div class="mt-foot">${G.done ? `<button type="button" class="mt-go" data-m="next">${(G.k + 1 < list.length) ? "Далі" : boss ? "Забрати деталь" : `До боса ${L.boss.a}`}</button>` : `<button type="button" class="mt-go" data-m="check">Перевірити</button>`}</div>
      <p class="mt-tip">💡 ${esc(L.tip)} Торкніться інструмента, потім слова; ще одне торкання знімає підкреслення.</p>`;
  }

  function bossIntro() {
    const L = G.L;
    return `<div class="mt-top"><button type="button" class="mt-x" data-m="garage" aria-label="До гаража">✕</button><b class="mt-lvname">${esc(L.name)}</b><span class="mt-hearts">${hearts()}</span><span class="mt-coins">🪙 ${G.earned}</span></div>
      <div class="mt-scene boss-in"><span class="mt-big">${L.boss.a}</span><h2>${esc(L.boss.n)} перегородив дорогу!</h2><p class="mt-say">«${esc(pick(L.boss.say))}»</p>
      <p>Розберіть 3 складніші речення. Кожне правильне слово забирає в боса силу. На кожне речення — ${L.bt} секунд пального.</p>
      <button type="button" class="mt-go" data-m="fight">До бою!</button></div>`;
  }
  function partView() {
    const i = G.li, L = LV[i];
    return `<div class="mt-top"><b class="mt-logo">Мотозбір</b><span class="mt-coins">🪙 ${SV.coins}</span></div>
      <div class="mt-scene">${confetti()}<h2>Перемога над босом «${esc(L.boss.n)}»!</h2>
      ${bike(SV.lvl, paintC(), "new p" + i)}
      <p class="mt-gain">${G.first ? `Ви здобули: <b>${esc(L.part)}</b>` : "Трасу пройдено ще раз!"}</p>
      <div class="mt-st mt-big-st">${starsHtml(G.st)}</div>
      <p>Монети за трасу: ${G.earned} + бонус за життя ${20 * G.st} 🪙. Найдовша серія: ${G.best}.</p>
      <div class="mt-foot">${i + 1 < LV.length ? `<button type="button" class="mt-go" data-m="lv" data-i="${i + 1}">Наступна траса</button>` : ""}<button type="button" class="mt-ghost" data-m="garage">У гараж</button></div></div>`;
  }
  function prize() {
    return `<div class="mt-top"><b class="mt-logo">Мотозбір</b><span class="mt-coins">🪙 ${SV.coins}</span></div>
      <div class="mt-scene prize">${confetti()}<span class="mt-big">👑💥</span><h2>Король Плутанини переможений!</h2>
      <p class="mt-gain">Ваш приз — <b>мотоцикл</b>! Усі п’ять деталей на місці.</p>
      <div class="mt-road">${bike(5, paintC(), "ride")}</div>
      <p>Тепер ви вмієте розбирати речення за членами: підмет, присудок, означення, додаток, обставина.</p>
      <div class="mt-st mt-big-st">${starsHtml(G.st)}</div>
      <p class="mt-note">У гаражі можна пофарбувати мотоцикл і перепройти траси на 3 зірки — за них відкриваються нові кольори.</p>
      <div class="mt-foot"><button type="button" class="mt-go" data-m="garage">У гараж</button></div></div>`;
  }
  function lose() {
    return `<div class="mt-top"><b class="mt-logo">Мотозбір</b></div>
      <div class="mt-scene"><span class="mt-big">💨</span><h2>Мотор заглух!</h2><p>Життя скінчилися. ${esc(G.L.name)}. ${G.phase === "boss" ? esc(G.L.boss.n) + " цього разу сильніший." : ""}</p>
      <p>💡 ${esc(G.L.tip)}</p><p>Монети, зароблені на цій трасі, згоріли, але бонуси лишаються у вас.</p>
      <div class="mt-foot"><button type="button" class="mt-go" data-m="lv" data-i="${G.li}">Ще раз</button><button type="button" class="mt-ghost" data-m="theory">Повторити теорію</button></div></div>`;
  }

  function root() {
    let el = document.getElementById("moto");
    if (!el) { el = document.createElement("div"); el.id = "moto"; el.className = "mt"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Гра «Мотозбір»"); document.body.appendChild(el); }
    return el;
  }
  function render() {
    const el = root();
    const v = G.view;
    el.dataset.view = v;
    el.innerHTML = `<div class="mt-in">${v === "play" ? play() : v === "bossIntro" ? bossIntro() : v === "part" ? partView() : v === "prize" ? prize() : v === "lose" ? lose() : garage()}</div>`;
    cards();
  }
  function open() { G = { view: "garage" }; render(); document.documentElement.classList.add("mt-open"); const x = root().querySelector(".mt-x"); if (x) x.focus(); }
  function close() { stopT(); const el = document.getElementById("moto"); if (el) el.remove(); document.documentElement.classList.remove("mt-open"); }

  /* Картка в теорії */
  function card() {
    const n = SV.lvl;
    return `<div class="mc-art">${bike(n, paintC())}</div><div class="mc-txt"><b>Гра «Мотозбір»</b>
      <p>Розбирайте речення, перемагайте босів і збирайте мотоцикл: 5 трас, бонуси, монети й магазин.</p>
      <p class="mc-prog">${n >= LV.length ? "🏆 Мотоцикл зібрано!" : `Зібрано деталей: ${n} з 5`}${SV.coins ? ` · 🪙 ${SV.coins}` : ""}</p>
      <button type="button" class="btn primary" data-moto-open>${n ? (n >= LV.length ? "У гараж" : "Продовжити") : "Грати"}</button></div>`;
  }
  function cards() { document.querySelectorAll("[data-moto]").forEach(el => { el.innerHTML = card(); el.dataset.on = "1"; }); }
  function mount() { document.querySelectorAll("[data-moto]:not([data-on])").forEach(el => { el.innerHTML = card(); el.dataset.on = "1"; }); }

  document.addEventListener("click", e => {
    if (e.target.closest("[data-moto-open]")) { e.preventDefault(); open(); return; }
    const b = e.target.closest("#moto [data-m]"); if (!b || b.disabled) return;
    const a = b.dataset.m;
    if (a === "close") return close();
    if (a === "garage") { stopT(); G = { view: "garage" }; }
    else if (a === "lv") startLevel(+b.dataset.i);
    else if (a === "reset") { if (!confirm("Почати гру з нуля? Деталі, зірки й монети зникнуть.")) return; SV = { lvl: 0, stars: [], coins: 0, paint: 0, inv: { lamp: 2, key: 1, helmet: 0 } }; save(); }
    else if (a === "buy") { const k = b.dataset.k; if (SV.coins >= SHOP[k][2]) { SV.coins -= SHOP[k][2]; SV.inv[k]++; save(); } }
    else if (a === "paint") { SV.paint = +b.dataset.i; save(); }
    else if (a === "tool") G.tool = +b.dataset.r;
    else if (a === "u") {
      const i = +b.dataset.i;
      G.marks[i] = G.marks[i] === G.tool ? null : G.tool; G.bad.delete(i);
    }
    else if (a === "item") useItem(b.dataset.k);
    else if (a === "check") { G.msg = null; check(); }
    else if (a === "next") next();
    else if (a === "fight") { G.view = "play"; G.say = pick(G.L.boss.say); newSent(); }
    else if (a === "theory") { close(); const t = document.querySelector("[data-moto]"); if (t) { const r = t.closest(".tbody") || document.body; window.scrollTo({ top: r.getBoundingClientRect().top + scrollY - 80 }); } return; }
    render();
    if (a === "check" || a === "next" || a === "lv" || a === "fight") { const el = document.getElementById("moto"); if (el && a !== "check") el.scrollTop = 0; }
  });
  document.addEventListener("keydown", e => {
    if (!document.getElementById("moto")) return;
    if (e.key === "Escape") { close(); return; }
    if (G.view !== "play" || G.done && e.key !== "Enter") return;
    if (/^[1-5]$/.test(e.key) && G.L.tools[+e.key - 1] != null) { G.tool = G.L.tools[+e.key - 1]; render(); }
    else if (e.key === "Enter" && !e.target.closest("button")) { e.preventDefault(); if (G.done) next(); else { G.msg = null; check(); } render(); }
  });

  new MutationObserver(() => mount()).observe(document.documentElement, { childList: true, subtree: true });
  mount();
  window.MGMoto = { open, close, parse, pool, LV };
})();
