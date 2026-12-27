/* Ігри в теорії тем. Не входять в оцінювання: нічого не надсилаємо на сервер, лише рекорд зберігаємо на цьому пристрої.
   На сторінці теорії гра — це порожній блок <div class="game" data-game="<id>"></div>; дані гри лежать тут, у GAMES.
   Сторінку теорії часто перемальовуємо, тому стан гри тримаємо в пам’яті (ST) і відновлюємо блок, щойно він з’являється знову.

   Гра «Розстав коми»: речення без розділових знаків; торкання проміжку між словами перемикає: нічого → кома → тире → нічого.
   У рядку речення всі коми й тире — це знаки, які треба поставити; крапка в кінці лишається. */
(function () {
  "use strict";
  const ROUNDS = 10, BEST = "mg-game-best-v1";
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const GAMES = {
    sep_attr: {
      title: "Розстав коми",
      intro: "Приклад: торкніться проміжку після слова «яхта» — з’явиться кома.",
      items: [
        ["Гойдається яхта, зігріта сонцем.", "Поширене означення після іменника — відокремлюємо."],
        ["Зігріта сонцем яхта гойдається.", "Поширене означення перед іменником, відтінку причини немає — без ком."],
        ["Сполохані блискавкою, чайки здійнялися над урвищем.", "Відтінок причини: чайки здійнялися, бо сполохані блискавкою."],
        ["Виснажений тренуванням, хлопчик задрімав.", "Відтінок причини: задрімав, бо виснажений."],
        ["Їй, втомленій, зараз не до розмов.", "Означення стосується особового займенника — відокремлюємо, хоч би де стояло."],
        ["Сонний, дивлюся на дощ і чекаю ранку.", "Означення стосується пропущеного займенника я."],
        ["Укриті памороззю, виблискують на сонці ялинки.", "Означення віддалене від іменника ялинки — відокремлюємо."],
        ["Вимощений каменем двір поволі заростає травою.", "Означення стоїть просто перед іменником, відтінку причини немає — без ком."],
        ["Диван, накритий картатим пледом, стояв біля каміна.", "Поширене означення після іменника — виділяємо комами з обох боків."],
        ["Накритий картатим пледом диван стояв біля каміна.", "Означення перед іменником — без ком."],
        ["Озеро, оточене лісом, нагадує велике дзеркало.", "Поширене означення після іменника озеро."],
        ["Кошик, сплетений із лози, порипує.", "Дієприкметниковий зворот після іменника."],
        ["Осінні клени, багряні й золоті, милують око.", "Кілька непоширених означень після іменника, перед яким уже є означення."],
        ["Орнітологія, або наука про птахів, розкриває таємниці перельотів.", "Прикладку вводить або (= тобто) — відокремлюємо."],
        ["Новачок, на прізвище Гончаренко, стане нашим воротарем.", "Прикладку вводять слова на прізвище."],
        ["Травень, місяць цвітіння, цього року напрочуд теплий.", "Прикладка після іменника — відокремлюємо."],
        ["Дмитрик, восьмилітній хлопчик, вискочив з хати.", "Прикладка (загальна назва) після власної назви."],
        ["Соломія Крушельницька, українська співачка, виступала в Мілані.", "Загальна назва після власної — відокремлюємо."],
        ["Українська співачка Соломія Крушельницька виступала в Мілані.", "Загальна назва перед власною — не відокремлюємо."],
        ["Уважна лікарка, вона знаходила підхід до кожного пацієнта.", "Прикладка при особовому займеннику вона."],
        ["Іван Марчук як живописець відомий далеко за межами України.", "Як = «у ролі живописця» — коми не ставимо."],
        ["Сприймемо вашу усмішку як схвалення.", "Як = «на знак схвалення» — без коми."],
        ["Як справжній капітан, Андрій не розгубився у вирішальну хвилину.", "Прикладка з як має відтінок причини (= бувши капітаном) — кома."],
        ["Туристів зустрів передзвоном соборів Київ — столиця України.", "Прикладка в кінці речення — перед нею тире."],
        ["Команда мала заповітну мрію — здобути кубок.", "Неузгоджене означення-інфінітив: можна вставити «а саме» — тире."],
        ["Надійшла вказівка зачекати.", "Перед інфінітивом не вставиш «а саме» — без тире."],
        ["За вікном тихо падав сніг — лапатий, м’який, густий.", "Означення в кінці речення виділено тире; між однорідними — коми."],
        ["На сходах музею стоїть хлопець, високий, з рюкзаком за плечима, у картатій сорочці.", "Неузгоджені означення після узгодженого — відокремлюємо."]
      ]
    }
  };

  /* Речення → слова й знаки в проміжках. Тире стоїть окремим словом, кома — у кінці слова. */
  function parse(s) {
    const words = [], marks = [];
    s.split(/\s+/).forEach(tok => {
      if (tok === "—") { marks[words.length - 1] = "—"; return; }
      const m = tok.match(/^(.*?),$/);
      words.push(m ? m[1] : tok);
      marks[words.length - 1] = m ? "," : "";
    });
    marks.length = words.length - 1;
    for (let i = 0; i < marks.length; i++) marks[i] = marks[i] || "";
    return { words, marks };
  }
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function best(id) { try { return (JSON.parse(localStorage.getItem(BEST) || "{}"))[id] || 0; } catch (e) { return 0; } }
  function setBest(id, v) { try { const o = JSON.parse(localStorage.getItem(BEST) || "{}"); if (v > (o[id] || 0)) { o[id] = v; localStorage.setItem(BEST, JSON.stringify(o)); } } catch (e) { /* приватний режим */ } }

  const ST = {};
  function fresh(id) {
    const g = GAMES[id];
    const order = shuffle(g.items.map((_, i) => i)).slice(0, Math.min(ROUNDS, g.items.length));
    return ST[id] = { order, k: 0, score: 0, streak: 0, top: 0, user: null, done: false, started: false, checked: false, hist: [] };
  }
  function cur(id) {
    const s = ST[id] || fresh(id), g = GAMES[id], it = g.items[s.order[s.k]];
    const p = parse(it[0]);
    if (!s.user || s.user.length !== p.marks.length) s.user = p.marks.map(() => "");
    return { s, g, p, why: it[1] };
  }

  function html(id) {
    const g = GAMES[id]; if (!g) return "";
    const s = ST[id] || fresh(id);
    const head = `<div class="gm-head"><span class="gm-tag">без оцінювання</span>${best(id) && !s.done ? `<span class="gm-best">Рекорд: ${best(id)} з ${s.order.length}</span>` : ""}</div>`;
    if (!s.started) return head + `<p class="gm-intro">${esc(g.intro)}</p><div class="gm-demo" aria-hidden="true"><span>яхта</span><i class="gm-slot">·</i><span>зігріта</span></div>
      <div class="gm-foot"><button class="btn primary" type="button" data-gact="start" data-gid="${id}">Грати: ${s.order.length} речень</button></div>`;
    if (s.done) {
      const n = s.order.length, r = s.score, b = best(id);
      const msg = r === n ? "Бездоганно! Усі коми на місці." : r >= n * 0.8 ? "Чудово! Ще трохи — і буде ідеально." : r >= n * 0.5 ? "Непогано. Перегляньте блок-схему й спробуйте ще." : "Спробуйте ще раз: почніть із правила «після — кома, перед — ні».";
      const stars = r === n ? 3 : r >= n * 0.7 ? 2 : r >= n * 0.4 ? 1 : 0;
      return head + `<div class="gm-end"><div class="gm-stars" aria-label="${stars} з 3 зірок">${[0, 1, 2].map(i => `<span class="${i < stars ? "on" : ""}">★</span>`).join("")}</div>
        <p class="gm-res"><b>${r}</b> з ${n}</p><p>${msg}</p><p class="gm-best">Найдовша серія: ${s.top}. Рекорд: ${b} з ${n}.</p>
        <button class="btn primary" type="button" data-gact="again" data-gid="${id}">Грати ще</button></div>`;
    }
    const { p, why } = cur(id), chk = s.checked;
    let line = "";
    p.words.forEach((w, i) => {
      line += `<span class="gm-w">${esc(w)}</span>`;
      if (i < p.marks.length) {
        const u = s.user[i], r = p.marks[i];
        const cls = !chk ? (u ? " set" : "") : u === r ? (r ? " ok" : "") : " bad";
        const shown = chk && u !== r ? (r || "×") : u;
        line += `<button type="button" class="gm-slot${cls}" data-gg="${i}" data-gid="${id}" ${chk ? "disabled" : ""} aria-label="Проміжок після слова «${esc(w)}»: ${u === "," ? "кома" : u === "—" ? "тире" : "без знака"}">${shown ? esc(shown) : "·"}</button>`;
      }
    });
    const ok = chk && s.user.every((u, i) => u === p.marks[i]);
    const dots = s.order.map((_, i) => `<i class="${i < s.k ? (s.hist[i] ? "ok" : "bad") : i === s.k ? "now" : ""}"></i>`).join("");
    return head + `<div class="gm-bar"><span class="gm-dots" aria-label="Речення ${s.k + 1} з ${s.order.length}">${dots}</span><span class="gm-score">${s.score} ✓${s.streak >= 2 ? ` · серія ${s.streak} 🔥` : ""}</span></div>
      <p class="gm-line">${line}</p>
      ${chk ? `<div class="gm-fb ${ok ? "ok" : "bad"}"><p><b>${ok ? "Правильно!" : "Майже."}</b>${ok ? "" : ` Правильно так: ${right(p)}`}</p><p class="gm-why">${esc(why)}</p></div>` : ""}
      <div class="gm-foot">${chk ? `<button class="btn primary" type="button" data-gact="next" data-gid="${id}">${s.k + 1 < s.order.length ? "Далі →" : "Підсумок"}</button>`
        : `<button class="btn primary" type="button" data-gact="check" data-gid="${id}">Перевірити</button><button class="btn ghost" type="button" data-gact="none" data-gid="${id}" title="Ви вважаєте, що знаків не потрібно">Знаків не треба</button>`}</div>`;
  }

  /* Правильне речення: знаки виділено кольором. */
  function right(p) {
    return p.words.map((w, i) => esc(w) + (p.marks[i] === "," ? '<b class="sx-c">,</b>' : p.marks[i] === "—" ? ' <b class="sx-c">—</b>' : "")).join(" ");
  }

  function paint(el) { el.innerHTML = html(el.dataset.game); el.dataset.on = "1"; }
  function repaint(id) { document.querySelectorAll(`.game[data-game="${id}"]`).forEach(paint); }
  function mount(root) { (root || document).querySelectorAll(".game[data-game]:not([data-on])").forEach(el => { if (GAMES[el.dataset.game]) paint(el); }); }

  document.addEventListener("click", e => {
    const b = e.target.closest("[data-gid]"); if (!b || b.disabled) return;
    const id = b.dataset.gid; if (!GAMES[id]) return;
    e.preventDefault(); e.stopPropagation();
    const s = ST[id] || fresh(id);
    if (b.dataset.gg !== undefined) {
      const i = +b.dataset.gg, v = s.user[i];
      s.user[i] = v === "" ? "," : v === "," ? "—" : "";
    } else {
      const a = b.dataset.gact;
      if (a === "start") s.started = true;
      else if (a === "again") fresh(id).started = true;
      else if (a === "check" || a === "none") {
        const { p } = cur(id);
        if (a === "none") s.user = s.user.map(() => "");
        const ok = s.user.every((u, i) => u === p.marks[i]);
        s.checked = true; s.hist[s.k] = ok;
        if (ok) { s.score++; s.streak++; s.top = Math.max(s.top, s.streak); } else s.streak = 0;
      } else if (a === "next") {
        s.checked = false; s.user = null;
        if (s.k + 1 < s.order.length) s.k++; else { s.done = true; setBest(id, s.score); }
      }
    }
    repaint(id);
    const el = document.querySelector(`.game[data-game="${id}"]`);
    if (el && b.dataset.gact) { const r = el.getBoundingClientRect(); if (r.top < 60 || r.top > innerHeight - 120) window.scrollTo({ top: r.top + scrollY - 90 }); }
  }, true);

  new MutationObserver(() => mount()).observe(document.documentElement, { childList: true, subtree: true });
  window.MGGames = { mount, GAMES, parse };
})();
