/* Ігри до тем: дев’ять нових видів (кросворд, скляний міст, історія-хамелеон, три барабани, дженга, боулінг, піксель-арт, астероїди, вгадай слово).
   Вікно гри, зірки й картки — в arcade.js, зміст — в arcade-data9.js і arcade-data10.js. Правила ті самі: програти не можна,
   на сервер нічого не надсилаємо, зірки рахуємо за відповідями з першої спроби. */
(function () {
  "use strict";
  const { $, $$, stage, esc, shuffle, focus, sfx, count, note, end, state, add } = window.MGArc.kit;
  const say = h => { $(".arc-say").innerHTML = h; };
  const btn = (cls, text) => `<button type="button" class="arc-go ${cls}">${text}</button>`;
  const act = h => { $(".arc-acts").innerHTML = h; };
  const go = (cls, text) => { act(btn(cls, text)); focus("." + cls); };
  const digits = sel => e => { const b = $$(sel)[+e.key - 1]; if (b && !b.disabled) { e.preventDefault(); state().act(b); } };
  const jolt = (e, c) => { e.classList.remove(c); void e.getBoundingClientRect(); e.classList.add(c); };
  const cap = s => esc(s[0].toUpperCase() + s.slice(1)) + (/[.?!]$/.test(s) ? "" : ".");
  const up = s => s[0].toUpperCase() + s.slice(1);
  const fill = (s, x) => up(s.replace("_", x));
  const gap = s => esc(s.replace(/_\.$/, "…").replace("_", "…"));
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (fn, ms) => { const id = setTimeout(fn, still() ? 0 : ms); state().off.push(() => clearTimeout(id)); };
  const tailp = '<p class="arc-say" aria-live="polite"></p><div class="arc-acts"></div>';

  /* ───── Кросворд із ключем ───── */
  add("krs", {
    n: "Кросворд із ключем", how: "Вписуйте слова в рядки. У виділеному стовпці згори вниз складеться ключове слово.",
    art: '<rect width="96" height="60" fill="#ffd93d"/><g fill="#fff" stroke="#241d00" stroke-width="2"><path d="M18 5h12v12H18zM30 5h12v12H30zM42 5h12v12H42zM54 5h12v12H54zM30 17h12v12H30zM42 17h12v12H42zM54 17h12v12H54zM66 17h12v12H66zM18 29h12v12H18zM30 29h12v12H30zM42 29h12v12H42zM42 41h12v12H42zM54 41h12v12H54zM66 41h12v12H66z"/></g><path d="M42 5h12v48H42z" fill="#ff5d5d" stroke="#241d00" stroke-width="2"/><path d="M42 17h12M42 29h12M42 41h12" stroke="#241d00" stroke-width="2"/>',
    css: `.arc.k-krs { --bg0: #ffd93d; --fg: #241d00; --go: #241d00; --gofg: #fff; --soft: rgb(255 255 255 / .55); }
.kq { display: grid; grid-template-columns: minmax(0, 1fr); gap: 13px; width: 100%; max-width: 640px; margin: auto; } .kq-g { display: grid; gap: 3px; justify-self: center; width: 100%; max-width: calc(var(--n) * 38px); } .kq-g button { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 2px; padding: 0; border: 0; background: none; } .kq-g i { display: grid; place-items: center; aspect-ratio: 1; font-style: normal; font-weight: 800; font-size: clamp(14px, 4vw, 20px); line-height: 1; } .kq-g .c { background: #fff; } .kq-g .on .c { background: #fff2ad; box-shadow: inset 0 0 0 2px #241d00; } .kq-g .ok .c { background: #cdf5c8; } .kq-g .key.c { background: #ffb3b3; } .kq-g .on .key.c { background: #ff9191; } .kq-g .ok .key.c { background: #c62828; color: #fff; }
.kq-c { padding: 13px 16px; background: #fff; font-weight: 700; font-size: 18px; } .kq-c small { display: block; font-weight: 500; font-size: 15px; } .kq-f { display: flex; gap: 8px; } .kq-f input { flex: 1; min-width: 0; min-height: 50px; padding: 6px 14px; border: 3px solid #241d00; border-radius: 10px; background: #fff; color: #241d00; font: 800 19px var(--f-display); } .kq-f .arc-go { padding: 10px 16px; }`,
    run(g) {
      const K = [...g.key], R = g.items.map((x, i) => { const a = x[1].toUpperCase(), P = [...a].map((c, j) => c === K[i] ? j : -1).filter(j => j >= 0); return { a, p: P.sort((x, y) => Math.abs(x - a.length / 2) - Math.abs(y - a.length / 2))[0] }; });
      const L = Math.max(...R.map(r => r.p)), n = L + Math.max(...R.map(r => r.a.length - r.p)), D = R.map(() => 0), miss = R.map(() => 0), tip = R.map(() => 0); let s = 0;
      stage().innerHTML = `<div class="kq"><div class="kq-g" style="--n:${n}"></div><p class="kq-c" aria-live="polite"></p><form class="kq-f" autocomplete="off"><input id="kq-in" aria-label="Відповідь" autocapitalize="off" autocorrect="off" spellcheck="false">${btn("kq-ok", "Вписати")}</form>${tailp}</div>`;
      const paint = () => {
        $(".kq-g").innerHTML = R.map((r, i) => `<button type="button" data-s="${i}" class="${D[i] ? "ok" : i === s ? "on" : ""}" aria-label="Рядок ${i + 1}${D[i] ? ": " + r.a.toLowerCase() : ", літер: " + r.a.length}">${Array.from({ length: n }, (_, c) => { const j = c - L + r.p; return j < 0 || j >= r.a.length ? "<i></i>" : `<i class="c${j === r.p ? " key" : ""}">${D[i] || j < tip[i] ? r.a[j] : ""}</i>`; }).join("")}</button>`).join("");
        if (D[s]) return; $(".kq-c").innerHTML = `${s + 1}. ${esc(g.items[s][0])}<small>Літер: ${R[s].a.length}</small>`; count(D.filter(Boolean).length + 1, R.length);
      };
      const pick = i => { s = i; $("#kq-in").value = ""; paint(); };
      const check = () => {
        const v = $("#kq-in").value.trim().replace(/['`ʼ′"]/g, "’").toUpperCase(), a = R[s].a; if (D[s]) return; if (!v) return say("Впишіть слово в поле.");
        if (v !== a) { miss[s] = 1; sfx.no(); const hit = [...v].filter((c, i) => c === a[i]).length; return say(v.length !== a.length ? `Літер має бути ${a.length}, а у вас ${v.length}.` : `Не те слово. Літер на своїх місцях: ${hit} з ${a.length}.`); }
        D[s] = 1; sfx.ok(); const [c, w, why] = g.items[s]; note(!miss[s], `${c} — ${w}`, why); say(`<b>${esc(up(w))}</b>. ${cap(why)}`); const nx = D.indexOf(0, s) >= 0 ? D.indexOf(0, s) : D.indexOf(0);
        if (nx >= 0) { pick(nx); return focus("#kq-in"); } paint(); $(".kq-f").hidden = true; $(".kq-c").innerHTML = `Ключове слово: ${esc(g.key.toLowerCase())}`; go("kq-next", "Результат");
      };
      $(".kq-f").addEventListener("submit", e => { e.preventDefault(); check(); }); act('<button type="button" class="arc-alt kq-tip">Відкрити літеру</button>');
      state().act = b => {
        if (b.classList.contains("kq-next")) return end(`<p>Ключове слово: <b>${esc(g.key.toLowerCase())}</b>. Жодної порожньої клітинки!</p>`);
        if (b.classList.contains("kq-ok")) return check();
        if (b.classList.contains("kq-tip")) { if (tip[s] < R[s].a.length - 1) tip[s]++; miss[s] = 1; paint(); say(`Відкрито літер: ${tip[s]}.`); return focus("#kq-in"); }
        if (b.dataset.s && !D[+b.dataset.s]) { pick(+b.dataset.s); say(""); focus("#kq-in"); }
      };
      pick(0); focus("#kq-in");
    }
  });

  /* ───── Скляний міст ───── */
  add("glass", {
    n: "Скляний міст", how: "Перед вами дві шибки. Правильна витримає, хибна трісне. Дійдіть до іншого берега.",
    art: '<rect width="96" height="60" fill="#0b2d4d"/><path d="M8 60L36 6h24l28 54z" fill="#123f68"/><g stroke="#0b2d4d" stroke-width="2"><path d="M36 8h11v9H33z" fill="#8fe3ff"/><path d="M49 8h11l3 9H49z" fill="#8fe3ff"/><path d="M31 20h16v12H26z" fill="#ffe066"/><path d="M49 20h16l5 12H49z" fill="#2b5f8a"/><path d="M24 36h23v18H15z" fill="#8fe3ff"/><path d="M49 36h23l9 18H49z" fill="#8fe3ff"/></g><path d="M56 20l3 6-5 2 4 4" stroke="#fff" fill="none" stroke-width="1.500"/><circle cx="36" cy="18" r="4" fill="#ff7a59"/><path d="M33 22h6v7h-6z" fill="#ff7a59"/>',
    css: `.arc.k-glass { --bg0: #0b2d4d; --go: #ffe066; --gofg: #1d1700; }
.gq { display: grid; grid-template-columns: minmax(0, 1fr); gap: 15px; width: 100%; max-width: 680px; margin: auto; } .gq-r { display: flex; justify-content: center; gap: 5px; } .gq-r span { display: grid; gap: 3px; flex: 1; max-width: 34px; } .gq-r i { height: 11px; border-radius: 3px; background: rgb(143 227 255 / .25); } .gq-r .ok { background: #ffe066; } .gq-r .br { background: none; box-shadow: inset 0 0 0 2px #ff7a59; } .gq-t { text-align: center; font: 800 clamp(20px, 5.200vw, 27px)/1.35 var(--f-poster); }
.gq-p { position: relative; display: grid; grid-template-columns: 1fr 1fr; gap: 12px; padding-bottom: 60px; } .gq-p button { min-height: 150px; padding: 12px 10px 56px; border: 3px solid #d6f6ff; border-radius: 8px; background: linear-gradient(135deg, #8fe3ff 0 30%, #b9efff 30% 42%, #8fe3ff 42%); color: #06263f; font-weight: 800; font-size: clamp(16px, 4.300vw, 21px) !important; line-height: 1.3; overflow-wrap: anywhere; } .gq-p button:hover:not(:disabled) { border-color: #ffe066; } .gq-p .ok { background: #ffe066; border-color: #fff; } .gq-p .no { background: repeating-conic-gradient(from 10deg at 45% 55%, #1a4a72 0 17deg, #235b88 17deg 31deg); border-color: #ff7a59; color: #fff; text-decoration: line-through; }
.gq-h { position: absolute; width: 38px; height: 52px; left: calc(var(--x, 50%) - 19px); bottom: var(--y, 0px); transition: left .3s, bottom .3s; pointer-events: none; }`,
    run(g) {
      const L = shuffle(g.items).slice(0, 10), S = L.map(() => ["", ""]); let k = 0, miss, open, side;
      const road = () => { $(".gq-r").innerHTML = S.map(s => `<span><i class="${s[0]}"></i><i class="${s[1]}"></i></span>`).join(""); };
      const show = () => {
        miss = false; open = true; side = Math.random() < .5 ? 0 : 1; const x = L[k], o = [`<button type="button" data-o="1">${esc(x[1])}</button>`, `<button type="button" data-o="0">${esc(x[2])}</button>`]; if (side) o.reverse(); count(k + 1, L.length);
        stage().innerHTML = `<div class="gq"><div class="gq-r" aria-hidden="true"></div><p class="gq-t" aria-live="polite">${gap(x[0])}</p><div class="gq-p">${o.join("")}<svg class="gq-h" viewBox="0 0 38 52" aria-hidden="true"><circle cx="19" cy="10" r="9" fill="#ff7a59"/><path d="M8 21h22l3 15h-6v15h-7V38h-2v13h-7V36H5z" fill="#ff7a59"/><path d="M15 9h2v3h-2zM21 9h2v3h-2z" fill="#0b2d4d"/></svg></div>${tailp}</div>`; road();
      };
      state().act = b => {
        if (b.classList.contains("gq-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end(`<p>Берег! Тріснуло шибок: ${S.filter(s => s.includes("br")).length}.</p>`); }
        if (!b.dataset.o || !open) return; b.disabled = true;
        if (b.dataset.o === "0") { miss = true; b.classList.add("no"); S[k][1 - side] = "br"; road(); sfx.no(); say("Хрусь! Ця шибка не витримала. Добре, що є страхувальний трос."); return focus("[data-o]:not(:disabled)"); }
        open = false; b.classList.add("ok"); $$("[data-o]").forEach(x => { x.disabled = true; }); S[k][side] = "ok"; road(); const h = $(".gq-h"); h.style.setProperty("--x", side ? "75%" : "25%"); h.style.setProperty("--y", "64px"); sfx.ok(); note(!miss, fill(L[k][0], L[k][1]), L[k][3]); say(cap(L[k][3])); go("gq-next", k + 1 < L.length ? "Крок уперед" : "Результат");
      };
      state().key = e => { const d = { ArrowLeft: 0, ArrowRight: 1 }[e.key]; if (d === undefined) return digits("[data-o]")(e); const b = $$("[data-o]")[d]; if (b && !b.disabled) { e.preventDefault(); state().act(b); } };
      show(); focus("[data-o]");
    }
  });

  /* ───── Історія-хамелеон ───── */
  add("tale", {
    n: "Історія-хамелеон", how: "Торкайтеся пропусків, і слова в них змінюватимуться. Коли історія стане бездоганною, перевірте її.",
    art: '<rect width="96" height="60" fill="#d9c8f5"/><path d="M10 6h76v48H10z" fill="#fff"/><path d="M17 15h26M17 26h12M57 26h22M17 37h34M17 47h20" stroke="#2d1650" stroke-width="3"/><rect x="47" y="10" width="30" height="10" rx="5" fill="#6d28d9"/><rect x="32" y="21" width="22" height="10" rx="5" fill="#0f9d76"/><rect x="55" y="32" width="24" height="10" rx="5" fill="#e0457b"/>',
    css: `.arc.k-tale { --bg0: #d9c8f5; --fg: #2d1650; --go: #2d1650; --gofg: #fff; --soft: rgb(255 255 255 / .6); }
.hq { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; width: 100%; max-width: 720px; margin: auto; } .hq h2 { text-align: center; font: 800 clamp(22px, 5.500vw, 30px)/1.2 var(--f-poster); } .hq-x { padding: 18px 18px 20px; background: #fff; font-size: 18px; line-height: 2.250; } .hq-g { display: inline-block; min-height: 38px; margin: 4px 0; padding: 4px 11px; border: 0; border-radius: 9px; background: #6d28d9; color: #fff !important; font-weight: 800 !important; line-height: 1.5; box-decoration-break: clone; -webkit-box-decoration-break: clone; } .hq-g:hover:not(:disabled) { background: #5418b0; } .hq-g.no { background: #b3164f; text-decoration: underline wavy 1.500px; text-underline-offset: 4px; } .hq-g.ok { background: #0b6e52; } .hq-y { display: grid; gap: 6px; margin: 0; padding: 0; list-style: none; font-size: 16px; } .hq-y li { padding: 8px 12px; background: rgb(255 255 255 / .6); }`,
    run(g) {
      const L = g.items, all = L.reduce((s, x) => s + x[2].length, 0); let k = 0, seen = 0, T, O, V, miss, D;
      const face = i => V[i] < 0 ? "обрати" : O[i][V[i]];
      const text = () => { $(".hq-x").innerHTML = T.map((s, j) => { if (j % 2 === 0) return esc(s); const i = (j - 1) / 2; return `<button type="button" class="hq-g${D[i] === 1 ? " ok" : D[i] === 2 ? " no" : ""}" data-o="${i}" ${D[i] === 1 ? "disabled" : ""}>${esc(face(i))}</button>`; }).join(""); };
      const show = () => { T = L[k][1].split(/\{([^}]+)\}/); O = T.filter((_, j) => j % 2).map(s => shuffle(s.split("|"))); V = O.map(() => -1); D = O.map(() => 0); miss = O.map(() => 0); count(seen + 1, all); stage().innerHTML = `<div class="hq"><h2>${esc(L[k][0])}</h2><p class="hq-x"></p>${tailp}</div>`; text(); act(btn("hq-ok", "Перевірити історію")); };
      const right = i => T[i * 2 + 1].split("|")[0];
      const near = i => { const a = T[i * 2].trim().split(/\s+/).slice(-3).join(" ").replace(/^.*[.!?»]\s/, ""), b = (T[i * 2 + 2] || "").split(/[.!?]/)[0].trim().split(/\s+/).slice(0, 3).join(" "), glue = /^[\s]/.test(T[i * 2 + 2] || "") ? " " : ""; return `${/[.!?]\s*$/.test(T[i * 2]) ? "" : a + " "}${right(i)}${glue}${b}`.trim().replace(/[,:;—]$/, ""); };
      state().act = b => {
        if (b.classList.contains("hq-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end("<p>Обидві історії бездоганні. Редактор плаче від щастя.</p>"); }
        if (b.dataset.o) { const i = +b.dataset.o; V[i] = (V[i] + 1) % O[i].length; D[i] = 0; b.textContent = face(i); b.classList.remove("no"); sfx.pop(); return say(""); }
        if (!b.classList.contains("hq-ok")) return; const e = V.filter(v => v < 0).length; if (e) { say(`Заповніть усі пропуски. Лишилося: ${e}.`); return; }
        V.forEach((v, i) => { if (O[i][v] === right(i)) D[i] = 1; else { D[i] = 2; miss[i] = 1; } }); text(); const bad = D.filter(d => d === 2).length;
        if (bad) { sfx.no(); say(`Помилок: ${bad}. Червоні пропуски ще треба змінити.`); return focus(".hq-g.no"); }
        sfx.ok(); L[k][2].forEach((why, i) => note(!miss[i], near(i), why)); seen += D.length; say(""); $(".arc-say").insertAdjacentHTML("beforebegin", `<ul class="hq-y">${L[k][2].map((why, i) => `<li><b>${esc(right(i))}</b>: ${esc(why)}</li>`).join("")}</ul>`); go("hq-next", k + 1 < L.length ? "Наступна історія" : "Результат");
      };
      show(); focus("[data-o]");
    }
  });

  /* ───── Три барабани ───── */
  add("reel", {
    n: "Барабани", how: "Прокручуйте барабани, доки в середньому рядку не складеться правильний вислів. Потім смикніть важіль.",
    art: '<rect width="96" height="60" fill="#a30f3a"/><rect x="8" y="8" width="70" height="44" rx="6" fill="#ffcf40"/><g fill="#fff"><path d="M13 13h18v34H13zM34 13h18v34H34zM55 13h18v34H55z"/></g><path d="M10 24h66v12H10z" fill="#a30f3a" opacity=".25"/><path d="M16 30h12M37 30h12M58 30h12" stroke="#4a0319" stroke-width="4"/><path d="M17 18h10M38 18h10M59 18h10M17 42h10M38 42h10M59 42h10" stroke="#c9a3ae" stroke-width="3"/><path d="M80 32h6V14" stroke="#ddd" stroke-width="3" fill="none"/><circle cx="86" cy="12" r="5" fill="#ffcf40"/>',
    css: `.arc.k-reel { --bg0: #a30f3a; --go: #ffcf40; --gofg: #2b0410; }
.rl { display: grid; grid-template-columns: minmax(0, 1fr); gap: 15px; width: 100%; max-width: 700px; margin: auto; } .rl-t { text-align: center; font: 800 clamp(20px, 5.200vw, 27px)/1.35 var(--f-poster); } .rl-m { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 6px; padding: 9px; border-radius: 14px; background: #ffcf40; } .rl-c { display: grid; gap: 4px; } .rl-c button { min-height: 44px; border: 0; border-radius: 8px; background: #4a0319; color: #fff; } .rl-c button:hover:not(:disabled) { background: #6e0a29; } .rl-c button:disabled { opacity: .25; } .rl-c svg { width: 20px; vertical-align: middle; fill: none; stroke: currentColor; stroke-width: 4; }
.rl-w { overflow: hidden; border-radius: 8px; background: #fff; color: #2b0410; text-align: center; } .rl-w span, .rl-w b { display: grid; place-items: center; min-height: 44px; padding: 2px 3px; font-size: clamp(11.500px, 3.200vw, 19px); line-height: 1.2; } .rl-w span { opacity: .4; } .rl-w b { min-height: 62px; background: #ffe9a8; font-weight: 800; box-shadow: inset 0 3px 0 #a30f3a, inset 0 -3px 0 #a30f3a; } .rl-c.ok .rl-w b { background: #bdf0c5; } .rl-w.dn { animation: rl-dn .16s; } .rl-w.up { animation: rl-up .16s; } @keyframes rl-dn { from { transform: translateY(-14px); } } @keyframes rl-up { from { transform: translateY(14px); } } @media (prefers-reduced-motion: reduce) { .rl-w { animation: none !important; } }`,
    run(g) {
      const L = shuffle(g.items); let k = 0, O, P, F, miss, open;
      const word = (c, d) => O[c][(P[c] + d + O[c].length) % O[c].length], good = c => word(c, 0) === L[k][1][c][0];
      const drum = c => { $$(".rl-w")[c].innerHTML = `<span aria-hidden="true">${esc(word(c, -1))}</span><b>${esc(word(c, 0))}</b><span aria-hidden="true">${esc(word(c, 1))}</span>`; };
      const show = () => {
        miss = false; open = true; O = L[k][1].map(shuffle); F = O.map(() => false); do { P = O.map(o => Math.floor(Math.random() * o.length)); } while (O.every((_, c) => good(c))); count(k + 1, L.length);
        stage().innerHTML = `<div class="rl"><p class="arc-q">${esc(g.q)}</p><p class="rl-t">${esc(L[k][0])}</p><div class="rl-m" style="--n:${O.length}">${O.map((_, c) => `<div class="rl-c"><button type="button" data-o="${c}" data-d="-1" aria-label="Барабан ${c + 1}: попереднє слово"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 15l7-7 7 7"/></svg></button><div class="rl-w" aria-live="polite"></div><button type="button" data-o="${c}" data-d="1" aria-label="Барабан ${c + 1}: наступне слово"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg></button></div>`).join("")}</div>${tailp}</div>`; O.forEach((_, c) => drum(c)); act(btn("rl-ok", "Смикнути важіль"));
      };
      state().act = b => {
        if (b.classList.contains("rl-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end("<p>Джекпот! Автомат видає не монети, а грамотність.</p>"); }
        if (!open) return;
        if (b.dataset.o) { const c = +b.dataset.o, d = +b.dataset.d; if (F[c]) return; P[c] = (P[c] + d + O[c].length) % O[c].length; drum(c); jolt($$(".rl-w")[c], d > 0 ? "up" : "dn"); $$(".rl-w")[c].classList.remove(d > 0 ? "dn" : "up"); sfx.pop(); return; }
        if (!b.classList.contains("rl-ok")) return; O.forEach((_, c) => { if (good(c)) { F[c] = true; const e = $$(".rl-c")[c]; e.classList.add("ok"); e.querySelectorAll("button").forEach(x => { x.disabled = true; }); } }); const n = F.filter(Boolean).length;
        if (n < O.length) { miss = true; sfx.no(); return say(`Збіглося барабанів: ${n} з ${O.length}. ${n ? "Правильні вже закріплено, крутіть решту." : "Крутіть ще."}`); }
        open = false; sfx.ok(); const w = O.map((_, c) => word(c, 0)).join(" "); note(!miss, `${L[k][0]} — ${w}`, L[k][2]); say(`<b>${esc(up(w))}</b>. ${cap(L[k][2])}`); go("rl-next", k + 1 < L.length ? "Наступний вислів" : "Результат");
      };
      show(); focus("[data-o]");
    }
  });

  /* ───── Дженга ───── */
  add("jenga", {
    n: "Дженга", how: "На кожному поверсі один блок із помилкою. Витягніть усі хибні блоки, а правильні не чіпайте: на них тримається вежа.",
    art: '<rect width="96" height="60" fill="#79c2c9"/><g fill="#edb96a" stroke="#6b3e12" stroke-width="1.500"><path d="M26 47h14v9H26zM41 47h14v9H41zM56 47h14v9H56zM28 37h14v9H28zM58 37h14v9H58zM25 27h14v9H25zM40 27h14v9H40zM55 27h14v9H55zM27 17h14v9H27zM42 17h14v9H42zM29 7h14v9H29zM44 7h14v9H44zM59 7h14v9H59z"/></g><path d="M76 17h14v9H76z" fill="#e4572e" stroke="#6b3e12" stroke-width="1.500"/><path d="M60 21h12" stroke="#fff" stroke-width="2" stroke-dasharray="3 3"/>',
    css: `.arc.k-jenga { --bg0: #79c2c9; --fg: #0d2b2f; --go: #0d2b2f; --gofg: #fff; --soft: rgb(255 255 255 / .55); }
.jg { box-sizing: border-box; padding: 0 9px; overflow-x: clip; display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; width: 100%; max-width: 680px; margin: auto; } .jg-t { display: grid; gap: 4px; transform-origin: 50% 100%; transform: rotate(var(--w, 0deg)); transition: transform .3s; } .jg-r { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 3px; } .jg-r:nth-child(odd) { margin-right: 5px; } .jg-r:nth-child(even) { margin-left: 5px; }
.jg-r button, .jg-r span { display: grid; place-items: center; min-height: 50px; padding: 4px 3px; border: 0; border-radius: 5px; text-align: center; font-weight: 700; font-size: clamp(13.500px, 3.700vw, 18px) !important; line-height: 1.2; overflow-wrap: anywhere; } .jg-r button { background: repeating-linear-gradient(2deg, #edb96a 0 7px, #e6ae5b 7px 10px); color: #2f1903; box-shadow: inset 0 -4px 0 #bd8335; } .jg-r button:hover:not(:disabled) { background: #f7cd8a; } .jg-r .no { background: #d5c4a4; box-shadow: none; } .jg-r .no.jolt { animation: jg-j .3s; } .jg-r span { border: 2px dashed #0d2b2f; background: rgb(255 255 255 / .45); font-weight: 800; animation: jg-i .3s; } @keyframes jg-j { 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } } @keyframes jg-i { from { transform: translateX(50px); opacity: 0; } } @media (prefers-reduced-motion: reduce) { .jg-r * { animation: none !important; } .jg-t { transition: none; } }`,
    run(g) {
      const L = shuffle(g.items), miss = L.map(() => 0), D = L.map(() => 0); let bad = 0;
      stage().innerHTML = `<div class="jg"><p class="arc-q">${esc(g.q || "Знайдіть блок із помилкою на кожному поверсі")}</p><div class="jg-t">${L.map((x, r) => `<div class="jg-r" role="group" aria-label="Поверх ${L.length - r}">${shuffle(x[0].map((w, i) => [w, i ? 0 : 1])).map(([w, o]) => `<button type="button" data-o="${o}" data-s="${r}">${esc(w)}</button>`).join("")}</div>`).join("")}</div>${tailp}</div>`; count(1, L.length);
      state().act = b => {
        if (b.classList.contains("jg-next")) return end(`<p>${bad ? `Вежа хиталася, але встояла. Зайвих рухів: ${bad}.` : "Вежа навіть не здригнулася!"}</p>`);
        if (!b.dataset.o) return; const r = +b.dataset.s; if (D[r]) return;
        if (b.dataset.o === "0") { miss[r] = 1; bad++; b.disabled = true; b.classList.add("no"); jolt(b, "jolt"); $(".jg-t").style.setProperty("--w", `${(bad % 2 ? 1 : -1) * Math.min(.8, bad * .2)}deg`); sfx.no(); say(`Обережно, вежа хитається! Тут усе правильно: «${esc(b.textContent)}».`); return focus(`[data-s="${r}"]:not(:disabled)`); }
        D[r] = 1; sfx.ok(); const s = document.createElement("span"); s.textContent = L[r][1]; b.replaceWith(s); $$(`[data-s="${r}"]`).forEach(x => { x.disabled = true; }); note(!miss[r], L[r][1], L[r][2]); say(`<b>${esc(up(L[r][1]))}</b>. ${cap(L[r][2])}`); const n = D.filter(Boolean).length; count(Math.min(n + 1, L.length), L.length);
        if (n === L.length) go("jg-next", "Результат"); else focus("[data-o]:not(:disabled)");
      };
      focus("[data-o]");
    }
  });

  /* ───── Боулінг ───── */
  add("bowl", {
    n: "Боулінг", how: "Позначте всі кеглі, які підходять під завдання, і кидайте кулю. Збили все з першого кидка — страйк!",
    art: '<rect width="96" height="60" fill="#8f3214"/><path d="M26 60L40 8h16l14 52z" fill="#f0c27b"/><g fill="#fff"><path d="M38 6q3-5 6 0l-1 6q3 6 0 13h-4q-3-7 0-13zM46 9q3-5 6 0l-1 6q3 6 0 13h-4q-3-7 0-13zM54 6q3-5 6 0l-1 6q3 6 0 13h-4q-3-7 0-13z"/></g><path d="M38 11h6M46 14h6M54 11h6" stroke="#d62828" stroke-width="2"/><circle cx="46" cy="47" r="9" fill="#1d3557"/><g fill="#fff"><circle cx="43" cy="44" r="1.500"/><circle cx="48" cy="43" r="1.500"/><circle cx="46" cy="48" r="1.500"/></g>',
    css: `.arc.k-bowl { --bg0: #8f3214; --go: #ffd166; --gofg: #2b0e02; }
.bq { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; width: 100%; max-width: 720px; margin: auto; } .bq-q { text-align: center; font: 800 clamp(19px, 5vw, 26px)/1.35 var(--f-poster); } .bq-l { position: relative; overflow: hidden; padding: 14px 10px 62px; border-left: 9px solid #4a1606; border-right: 9px solid #4a1606; background: repeating-linear-gradient(90deg, #f0c27b 0 38px, #e8b567 38px 40px); } .bq-g { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; } @media (min-width: 641px) { .bq-g { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
.bq-g button { display: grid; grid-template-columns: 22px minmax(0, 1fr); align-items: center; gap: 7px; min-height: 66px; padding: 6px 8px; border: 3px solid transparent; border-radius: 12px; background: #fff; color: #2b0e02; text-align: left; font-weight: 800; font-size: clamp(14px, 3.900vw, 18px) !important; line-height: 1.2; overflow-wrap: anywhere; transition: transform .35s; } .bq-g svg { width: 22px; } .bq-g button:hover:not(:disabled) { border-color: #1d3557; } .bq-g [aria-pressed="true"] { background: #1d3557; color: #fff; border-color: #1d3557; } .bq-g .dn { background: #c9efc4; } .bq-g .dn svg { transform: rotate(82deg); } .bq-g .no { background: #dcc3a4; text-decoration: line-through; }
.bq-b { position: absolute; left: calc(50% - 23px); bottom: 8px; width: 46px; height: 46px; } .bq-b.go { animation: bq-r .45s ease-in; } @keyframes bq-r { to { transform: translateY(-260px) rotate(500deg) scale(.6); } } @media (prefers-reduced-motion: reduce) { .bq-b.go { animation: none; } }`,
    run(g) {
      const L = shuffle(g.items); let k = 0, st = 0, miss, open; const pin = '<svg viewBox="0 0 22 46" aria-hidden="true"><path d="M6 5q5-8 10 0 1 4-1 9 7 14 1 30H6Q0 28 7 14 5 9 6 5z" fill="#fff" stroke="#2b0e02" stroke-width="1.500"/><path d="M6 11h10" stroke="#d62828" stroke-width="3"/></svg>';
      const show = () => { miss = false; open = true; count(k + 1, L.length); const [q, a, z] = L[k]; stage().innerHTML = `<div class="bq"><p class="bq-q" aria-live="polite">${esc(q)}</p><div class="bq-l"><div class="bq-g">${shuffle([...a.map(w => [w, 1]), ...z.map(w => [w, 0])]).map(([w, o]) => `<button type="button" data-o="${o}" aria-pressed="false">${pin}<span>${esc(w)}</span></button>`).join("")}</div><svg class="bq-b" viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="21" fill="#1d3557"/><g fill="#fff"><circle cx="16" cy="15" r="3"/><circle cx="27" cy="13" r="3"/><circle cx="23" cy="23" r="3"/></g></svg></div>${tailp}</div>`; act(btn("bq-ok", "Кинути кулю")); };
      state().act = b => {
        if (b.classList.contains("bq-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end(`<p>Страйків: ${st} з ${L.length}.</p>`); }
        if (!open) return; if (b.dataset.o) { b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true"); sfx.pop(); return; }
        if (!b.classList.contains("bq-ok")) return; const B = $$("[data-o]"), on = B.filter(x => x.getAttribute("aria-pressed") === "true"); if (!on.length) return say("Спершу позначте кеглі.");
        jolt($(".bq-b"), "go"); on.forEach(x => { x.setAttribute("aria-pressed", "false"); x.disabled = true; x.classList.add(x.dataset.o === "1" ? "dn" : "no"); }); const bad = on.filter(x => x.dataset.o === "0").length, left = B.filter(x => x.dataset.o === "1" && !x.disabled).length; if (bad || left) miss = true;
        if (left) { sfx.no(); say(`${bad ? `Зайвих кеглів: ${bad}. ` : ""}Ще не збито потрібних: ${left}. Другий кидок!`); return focus("[data-o]:not(:disabled)"); }
        open = false; B.forEach(x => { x.disabled = true; }); if (!miss) st++; const [q, a, , why] = L[k]; if (bad) sfx.no(); else sfx.ok(); note(!miss, `${q.replace(/[.?]$/, "")}: ${a.map(x => x.replace(/\.$/, "")).join("; ")}`, why); say(`${miss ? "Усі потрібні кеглі збито. " : "<b>Страйк!</b> "}${cap(why)}`); go("bq-next", k + 1 < L.length ? "Наступна доріжка" : "Результат");
      };
      state().key = digits("[data-o]"); show(); focus("[data-o]");
    }
  });

  /* ───── Піксель-арт ───── */
  const PIC = {
    melon: ["кавун", ["#ff5a6e", "#35c26b", "#ffd447"], "........................100000000001100200002001110000000011.1002002001..1100000011...11020011.....110011.......1111............................"],
    rocket: ["ракета", ["#f4f6ff", "#ff5a5f", "#4db8ff", "#ff9f1c", "#ffe066"], "4....11....4.....11.........0000....4...0220..4.....0220........0000.......100001.....11000011..4.1.0000.1.4....3333.........33...4.4....33....."],
    cake: ["торт", ["#b9713f", "#ffb3d1", "#5cc8ff", "#ffb703", "#cfd6e6", "#ff4d5e"], "...............3..3..3.....2..2..2.....2..2..2....11111111....15115115....00000000...1111111111..1511551151..0000000000..0000000000.444444444444"],
    robot: ["робот", ["#cfd6e6", "#5ef2ff", "#ff5a5f", "#7d8bff", "#ffd447"], ".....22..........00.......00000000....01100110....01100110....00000000.....222222.....33333333...3333333333..3.333333.3....44..44.....444..444.."],
    shroom: ["мухомор", ["#ff4d4d", "#ffffff", "#43c465", "#ffd9a0"], "................0000......00110000...0011000110..0000000110.001100000000001100110000000000110000....3333........3333......2.3333.2..222222222222"],
    balloon: ["повітряна куля", ["#ff5a5f", "#ffd447", "#4db8ff", "#c98a4b", "#b8c0d6", "#ffffff"], "....1122......00112200...0001122000..0001122000..0001122000...00112200..55..1122....555.4..4..55....4..4.555....3333........3333................"],
    house: ["будинок", ["#ff5a5f", "#ffd88a", "#4db8ff", "#b5713c", "#b8c0d6", "#43c465"], ".....00.........0000.44....00000044...000000004..0000000000.000000000000.1111111111..1221331221..1221331221..1111331111..1111331111.555555555555"]
  };
  add("pixel", {
    n: "Піксель-арт", how: "Кожна група слів — це колір. Визначайте групу, і пікселі самі складуться в малюнок.",
    art: '<rect width="96" height="60" fill="#191a35"/><g fill="#ff5a5f"><path d="M30 12h8v8h-8zM54 12h8v8h-8zM22 20h48v8H22zM22 28h48v8H22zM30 36h32v8H30zM38 44h16v8H38z"/></g><path d="M30 20h8v8h-8z" fill="#fff"/><path d="M62 28h8v8h-8zM54 36h8v8h-8zM46 44h8v8h-8z" fill="#c2304a"/><path d="M78 8h8v8h-8zM8 44h8v8H8z" fill="#5ef2b0"/>',
    css: `.arc.k-pixel { --bg0: #191a35; --go: #5ef2b0; --gofg: #04261a; }
.pq { display: grid; grid-template-columns: minmax(0, 1fr); gap: 13px; width: 100%; max-width: 760px; margin: auto; } .pq-p { align-self: start; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 2px; width: min(56vw, 230px); margin: 0 auto; padding: 8px; box-sizing: border-box; border-radius: 10px; background: #0d0e20; } .pq-p i { aspect-ratio: 1; border-radius: 2px; background: #23254a; transition: background .3s; } .pq-w { padding: 14px 10px; border-radius: 10px; background: #fff; color: #14152d; text-align: center; font: 800 clamp(20px, 5.400vw, 28px)/1.25 var(--f-poster); overflow-wrap: anywhere; }
.pq-s { display: grid; grid-template-columns: minmax(0, 1fr); gap: 13px; align-content: start; } .pq-c { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; } .pq-c button { display: flex; align-items: center; gap: 9px; min-height: 52px; padding: 5px 10px; border: 0; border-radius: 10px; background: #2d2f5c; color: #fff; text-align: left; font-weight: 700; font-size: 16px !important; line-height: 1.2; } .pq-c button:hover:not(:disabled) { background: #40437e; } .pq-c i { flex: none; width: 24px; height: 24px; border-radius: 4px; background: var(--c); } .pq-c .no { opacity: .4; text-decoration: line-through; } @media (min-width: 700px) { .pq { grid-template-columns: 290px minmax(0, 1fr); column-gap: 24px; } .pq > .arc-q { grid-column: 1 / -1; } .pq-p { width: 290px; } }`,
    run(g) {
      const [name, C, map] = PIC[g.pic], L = shuffle(g.items), at = g.cats.map((_, c) => shuffle([...map].map((x, i) => x === String(c) ? i : -1).filter(i => i >= 0))), num = g.cats.map((_, c) => L.filter(x => x[1] === c).length), done = g.cats.map(() => 0); let k = 0, miss = false, open = true;
      stage().innerHTML = `<div class="pq"><p class="arc-q">${esc(g.q)}</p><div class="pq-p" aria-hidden="true">${"<i></i>".repeat(144)}</div><div class="pq-s"><p class="pq-w" aria-live="polite"></p><div class="pq-c">${g.cats.map((c, i) => `<button type="button" data-o="${i}" style="--c:${C[i]}"><i></i>${esc(c)}</button>`).join("")}</div>${tailp}</div></div>`;
      const show = () => { miss = false; count(k + 1, L.length); $(".pq-w").textContent = L[k][0]; $$("[data-o]").forEach(b => { b.disabled = false; b.classList.remove("no"); }); };
      state().act = b => {
        if (b.classList.contains("pq-next")) return end(`<p>На картині — ${esc(name)}. Можна вішати в галереї.</p>`);
        if (!b.dataset.o || !open) return; const [w, c, why] = L[k];
        if (+b.dataset.o !== c) { miss = true; b.disabled = true; b.classList.add("no"); sfx.no(); say(`Для «${esc(w.replace(/[.!?]$/, ""))}» цей колір не підходить.`); return focus("[data-o]:not(:disabled)"); }
        const P = $$(".pq-p i"), a = at[c], from = Math.round(a.length * done[c] / num[c]), to = Math.round(a.length * ++done[c] / num[c]); a.slice(from, to).forEach(i => { P[i].style.background = C[c]; }); sfx.ok(); note(!miss, `${w.replace(/[.!?]$/, "")} — ${g.cats[c]}`, why); say(`<b>${esc(w)}</b> ${/[.!?]$/.test(w) ? esc(up(g.cats[c])) : "— " + esc(g.cats[c])}. ${cap(why)}`); k++;
        if (k < L.length) return show(); open = false; $$("[data-o]").forEach(x => { x.disabled = true; }); $(".pq-w").textContent = up(name) + "!"; go("pq-next", "Результат");
      };
      state().key = digits("[data-o]"); show(); focus("[data-o]");
    }
  });

  /* ───── Астероїди ───── */
  add("astro", {
    n: "Астероїди", how: "На станцію летять слова. Збивайте кожне лазером потрібної групи. Не встигли — щит притримає слово, скільки треба.",
    art: '<rect width="96" height="60" fill="#070b2b"/><g fill="#fff"><path d="M10 8h2v2h-2zM84 14h2v2h-2zM70 6h2v2h-2zM20 30h2v2h-2zM88 38h2v2h-2z"/></g><path d="M36 10l12-5 13 4 5 9-5 10-13 4-13-6-3-9z" fill="#9b7b62"/><circle cx="45" cy="14" r="3" fill="#7a5d47"/><circle cx="56" cy="21" r="4" fill="#7a5d47"/><path d="M48 50V32" stroke="#ff4d8d" stroke-width="4"/><path d="M38 60l5-12h10l5 12z" fill="#dfe5ff"/><path d="M0 54q48-14 96 0" fill="none" stroke="#5ef2ff" stroke-width="2"/>',
    css: `.arc.k-astro { --bg0: #070b2b; --go: #ffb703; --gofg: #231700; }
.az { display: grid; grid-template-columns: minmax(0, 1fr); gap: 13px; width: 100%; max-width: 680px; margin: auto; } .az-s { position: relative; overflow: hidden; height: min(38vh, 290px); border-radius: 12px; border-bottom: 5px solid #5ef2ff; background: radial-gradient(1.500px 1.500px at 12% 20%, #fff, transparent), radial-gradient(1.500px 1.500px at 80% 14%, #fff, transparent), radial-gradient(2px 2px at 62% 48%, #fff, transparent), radial-gradient(1.500px 1.500px at 25% 70%, #fff, transparent), radial-gradient(2px 2px at 90% 76%, #fff, transparent), #101749; }
.az-a { position: absolute; left: var(--x, 20%); right: var(--r, 20%); top: 0; display: grid; place-items: center; min-height: 92px; padding: 12px; border-radius: 47% 53% 44% 56% / 55% 46% 54% 45%; background: radial-gradient(circle at 24% 28%, #7a5d47 0 9px, transparent 10px), radial-gradient(circle at 80% 74%, #7a5d47 0 12px, transparent 13px), #b08d70; color: #1c0f05; text-align: center; font-weight: 800; font-size: clamp(17px, 4.700vw, 23px); line-height: 1.2; animation: az-f 11s linear forwards; } .az-a.boom { animation: az-b .32s forwards; } .az-z { position: absolute; left: calc(50% - 3px); bottom: 0; width: 6px; height: 100%; background: var(--c); opacity: 0; } .az-z.on { animation: az-l .3s; } @keyframes az-f { from { top: -20px; } to { top: calc(100% - 96px); } } @keyframes az-b { to { transform: scale(1.500); opacity: 0; } } @keyframes az-l { 0%, 60% { opacity: 1; } 100% { opacity: 0; } }
.az-o { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 8px; } .az-o button { min-height: 66px; padding: 5px 3px; border: 0; border-radius: 10px; background: var(--c); color: #12091f; font-weight: 800; font-size: clamp(13px, 3.700vw, 18px) !important; line-height: 1.2; } .az-o button:hover:not(:disabled) { filter: brightness(1.120); } .az-o .no { background: #4b5078; color: #fff; text-decoration: line-through; } @media (prefers-reduced-motion: reduce) { .az-a { animation: none; top: calc(50% - 46px); } .az-a.boom { visibility: hidden; } .az-z.on { animation: none; } }`,
    run(g) {
      const C = ["#ff7eb0", "#5ef2ff", "#ffd447"], L = shuffle(g.items); let k = 0, miss, open;
      stage().innerHTML = `<div class="az"><p class="arc-q">${esc(g.q)}</p><div class="az-s"><div class="az-z" aria-hidden="true"></div><div class="az-a" aria-live="polite"></div></div><div class="az-o" style="--n:${g.sec.length}">${g.sec.map((s, i) => `<button type="button" data-o="${i}" style="--c:${C[i]}">${esc(s)}</button>`).join("")}</div>${tailp}</div>`;
      const show = () => { miss = false; open = true; count(k + 1, L.length); const a = $(".az-a"), n = a.cloneNode(false), x = Math.floor(Math.random() * 25); n.className = "az-a"; n.textContent = L[k][0]; n.style.setProperty("--x", x + "%"); n.style.setProperty("--r", 25 - x + "%"); a.replaceWith(n); $$("[data-o]").forEach(b => { b.disabled = false; b.classList.remove("no"); }); };
      state().act = b => {
        if (b.classList.contains("az-next")) return end("<p>Небо чисте. Станція «Правопис» передає подяку.</p>");
        if (!b.dataset.o || !open) return; const [w, s, why, full] = L[k];
        if (+b.dataset.o !== s) { miss = true; b.disabled = true; b.classList.add("no"); sfx.no(); say("Цей лазер слова не бере. Спробуйте інший."); return focus("[data-o]:not(:disabled)"); }
        open = false; $(".az-a").classList.add("boom"); const z = $(".az-z"); z.style.setProperty("--c", C[s]); jolt(z, "on"); sfx.ok(); note(!miss, `${full || w} — ${g.sec[s]}`, why); say(`<b>${esc(up(full || w))}</b> — ${esc(g.sec[s])}. ${cap(why)}`); k++;
        if (k < L.length) return wait(show, 380); $$("[data-o]").forEach(x => { x.disabled = true; }); go("az-next", "Результат");
      };
      state().key = digits("[data-o]"); show(); focus("[data-o]");
    }
  });

  /* ───── Вгадай слово ───── */
  add("five", {
    n: "Вгадай слово", how: "Є підказка й шість спроб. Зелена літера стоїть на своєму місці, жовта є в слові, але деінде. Зірки — за слова, вгадані до четвертої спроби.",
    art: '<rect width="96" height="60" fill="#cfeaff"/><g stroke="#0b2540" stroke-width="1.500"><path d="M13 6h13v13H13zM55 6h13v13H55zM13 23h13v13H13z" fill="#fff"/><path d="M27 6h13v13H27zM69 6h13v13H69zM55 23h13v13H55z" fill="#ffd447"/><path d="M41 6h13v13H41zM27 23h13v13H27zM41 23h13v13H41zM69 23h13v13H69zM13 40h13v13H13zM27 40h13v13H27zM41 40h13v13H41zM55 40h13v13H55zM69 40h13v13H69z" fill="#2fae62"/></g>',
    css: `.arc.k-five { --bg0: #cfeaff; --fg: #0b2540; --go: #0b2540; --gofg: #fff; --soft: rgb(255 255 255 / .65); }
.fv { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; width: 100%; max-width: 560px; margin: auto; } .fv-c { padding: 12px 16px; background: #fff; text-align: center; font-weight: 700; font-size: 18px; } .fv-b { display: grid; gap: 5px; justify-content: center; } .fv-b div { display: grid; grid-template-columns: repeat(var(--n), 38px); gap: 5px; } .fv-b i { display: grid; place-items: center; height: 38px; border: 2px solid #7ea3c4; background: #fff; font-style: normal; font-weight: 800; font-size: 21px; } .fv-b .g { background: #1f8a4c; border-color: #1f8a4c; color: #fff; } .fv-b .y { background: #ffd447; border-color: #d9a900; } .fv-b .x { background: #9fb4c7; border-color: #9fb4c7; }
.fv-k { display: grid; gap: 5px; } .fv-k div { display: flex; justify-content: center; gap: 3px; } .fv-k button { flex: 1; max-width: 42px; min-width: 0; min-height: 46px; padding: 0; border: 0; border-radius: 6px; background: #fff; font-weight: 700; font-size: 17px !important; } .fv-k .w { flex: 1.800; max-width: 74px; } .fv-k button:hover { background: #ffeeb0; } .fv-k .x { background: #9fb4c7; } .fv-k .y { background: #ffd447; } .fv-k .g { background: #1f8a4c; color: #fff; } .fv-k svg { width: 24px; vertical-align: middle; fill: none; stroke: currentColor; stroke-width: 2.500; }`,
    run(g) {
      const L = shuffle(g.items), M = 6, ROWS = ["ЙЦУКЕНГШЩЗХЇ", "ФІВАПРОЛДЖЄ", "ҐЯЧСМИТЬБЮ"], ABC = ROWS.join(""); let k = 0, T, cur, open, K;
      const mark = (v, w) => { const r = [...v].map((c, i) => c === w[i] ? "g" : "x"), left = [...w].filter((_, i) => r[i] !== "g"); [...v].forEach((c, i) => { const j = left.indexOf(c); if (r[i] !== "g" && j >= 0) { r[i] = "y"; left.splice(j, 1); } }); return r; };
      const paint = () => { const n = L[k][1].length; $(".fv-b").innerHTML = Array.from({ length: M }, (_, r) => { const v = T[r] ? T[r][0] : r === T.length ? cur : ""; return `<div style="--n:${n}">${Array.from({ length: n }, (_, i) => `<i class="${T[r] ? T[r][1][i] : ""}">${v[i] || ""}</i>`).join("")}</div>`; }).join(""); $$(".fv-k [data-o]").forEach(b => { b.className = K[b.dataset.o] || ""; }); };
      const show = () => { T = []; cur = ""; K = {}; open = true; count(k + 1, L.length); stage().innerHTML = `<div class="fv"><p class="fv-c">${esc(L[k][0])}</p><div class="fv-b" aria-hidden="true"></div><div class="fv-k">${ROWS.map((r, i) => `<div>${[...r].map(c => `<button type="button" data-o="${c}">${c}</button>`).join("")}${i === 2 ? '<button type="button" class="w fv-del" aria-label="Стерти літеру"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h12v14H9l-6-7zM12 9l6 6M18 9l-6 6"/></svg></button>' : ""}</div>`).join("")}</div>${tailp}</div>`; paint(); act(btn("fv-ok", "Перевірити")); };
      const type = c => { if (open && cur.length < L[k][1].length) { cur += c; paint(); } }, del = () => { if (open) { cur = cur.slice(0, -1); paint(); } };
      const check = () => {
        if (!open) return; const [c, w, why] = L[k]; if (cur.length < w.length) return say(`Літер має бути ${w.length}, а у вас ${cur.length}.`);
        const v = cur, r = mark(v, w); T.push([v, r]); cur = ""; [...v].forEach((x, i) => { const o = K[x]; if (r[i] === "g" || r[i] === "y" && o !== "g" || !o) K[x] = r[i]; }); const won = v === w; paint();
        if (!won && T.length < M) { sfx.pop(); return say(`На місці: ${r.filter(x => x === "g").length}. Є в слові, але деінде: ${r.filter(x => x === "y").length}. Лишилося спроб: ${M - T.length}.`); }
        open = false; if (won) sfx.ok(); else sfx.no(); note(won && T.length <= 4, `${c} — ${w.toLowerCase()}`, why); say(`${won ? `Вгадано! Спроб: ${T.length}. ` : "Спроби скінчилися. "}<b>${esc(up(w.toLowerCase()))}</b>: ${esc(why)}.`); go("fv-next", k + 1 < L.length ? "Наступне слово" : "Результат");
      };
      state().act = b => { if (b.classList.contains("fv-next")) { k++; return k < L.length ? (show(), focus(".fv-k button")) : end("<p>Літери вишикувалися. Словниковий запас поповнено.</p>"); } if (b.classList.contains("fv-ok")) return check(); if (b.classList.contains("fv-del")) return del(); if (b.dataset.o) type(b.dataset.o); };
      state().key = e => { if (!open || e.ctrlKey || e.metaKey || e.altKey) return; const c = e.key.toUpperCase(); if (c.length === 1 && ABC.includes(c)) { e.preventDefault(); type(c); } else if (e.key === "Backspace") { e.preventDefault(); del(); } else if (e.key === "Enter" && cur.length === L[k][1].length) { e.preventDefault(); check(); } };
      show(); focus(".fv-k button");
    }
  });
})();
