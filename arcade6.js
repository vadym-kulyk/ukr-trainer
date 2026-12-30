/* Ігри до тем: шоста сімка видів (прожектор, караоке, дві камери, драбина знань, графіті, лабораторія, еволюція).
   Вікно гри, зірки й картки — в arcade.js, зміст — в arcade-data6.js. Правила ті самі: програти не можна,
   на сервер нічого не надсилаємо, зірки рахуємо за відповідями з першої спроби. */
(function () {
  "use strict";
  const { $, $$, stage, esc, shuffle, focus, sfx, count, note, end, state, add } = window.MGArc.kit;
  const say = h => { $(".arc-say").innerHTML = h; };
  const btn = (cls, text, alt) => `<button type="button" class="${alt ? "arc-alt" : "arc-go"} ${cls}">${text}</button>`;
  const act = h => { $(".arc-acts").innerHTML = h; };
  const go = (cls, text) => { act(btn(cls, text)); focus("." + cls); };
  const digits = sel => e => { const b = $$(sel)[+e.key - 1]; if (b && !b.disabled) { e.preventDefault(); state().act(b); } };
  const jolt = (e, c) => { e.classList.remove(c); void e.getBoundingClientRect(); e.classList.add(c); };
  const mark = s => esc(s).replace(/\{([^}]*)\}/g, "<u>$1</u>");
  const bare = s => s.replace(/[{}]/g, "");
  const cap = s => esc(s[0].toUpperCase() + s.slice(1)) + (/[.?!]$/.test(s) ? "" : ".");
  const tailp = '<p class="arc-say" aria-live="polite"></p><div class="arc-acts"></div>';

  /* ───── Прожектор ───── */
  add("beam", {
    n: "Прожектор", how: "Торкніться першого й останнього слова, які треба виділити комами, і засвітіть. Якщо виділяти нічого, так і скажіть.",
    art: '<rect width="96" height="60" fill="#2b1d4f"/><path d="M12 6L34 48h44z" fill="#ffe66b" opacity=".85"/><path d="M5 2l14-1 2 10-11 3z" fill="#f6f1ff"/><ellipse cx="56" cy="49" rx="25" ry="6" fill="#fff6bd"/><path d="M50 47V34h12v13z" fill="#e0407b"/><circle cx="56" cy="28" r="6" fill="#ffc9a3"/>',
    css: `.arc.k-beam { --bg0: #2b1d4f; --go: #ffe66b; --gofg: #241700; }
.bm { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; width: 100%; max-width: 720px; margin: auto; } .bm-l { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px 0; padding: 26px 14px; border-radius: 10px; background: #1a1033; } .bm-w { min-height: 48px; padding: 4px 6px; border: 0; background: none; color: #cfc4ef !important; font-weight: 700 !important; font-size: clamp(20px, 5vw, 27px) !important; } .bm-w:hover:not(:disabled) { color: #fff !important; } .bm-w.on { background: #ffe66b; color: #241700 !important; }
.bm-w.a { border-radius: 24px 0 0 24px; padding-left: 14px; } .bm-w.z { border-radius: 0 24px 24px 0; padding-right: 14px; } .bm-w.a.z { border-radius: 24px; } .bm-l.no { animation: bmno .4s; } .bm-l.ok { box-shadow: 0 0 0 4px #ffe66b; } .bm .arc-acts { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }
@keyframes bmno { 25% { opacity: .25; } 50% { opacity: 1; } 75% { opacity: .25; } }`,
    run(g) {
      const L = shuffle(g.items); let k = 0, W, A, Z, a, z, miss, open;
      const paint = () => $$(".bm-w").forEach((b, i) => { const on = a >= 0 && i >= a && i <= z; b.className = "bm-w" + (on ? " on" : "") + (on && i === a ? " a" : "") + (on && i === z ? " z" : ""); b.setAttribute("aria-pressed", String(on)); });
      const show = () => {
        const t = L[k][0]; miss = false; open = true; W = []; A = Z = a = z = -1; count(k + 1, L.length);
        t.split(/(\{[^}]*\})/).forEach(x => { const seg = x[0] === "{", w = (seg ? x.slice(1, -1).replace(/^,?\s*|,?\s*$/g, "") : x).split(" ").filter(Boolean); if (seg) { A = W.length; Z = A + w.length - 1; } w.forEach(y => { if (/^[.?!]+$/.test(y)) W[W.length - 1] += y; else W.push(y); }); });
        stage().innerHTML = `<div class="bm"><p class="arc-q">${esc(g.q)}</p><div class="bm-l">${W.map((w, i) => `<button type="button" class="bm-w" data-s="${i}" aria-pressed="false">${esc(w)}</button>`).join("")}</div>${tailp}</div>`; act(btn("bm-ok", "Засвітити") + btn("bm-none", "Виділяти нічого", 1));
      };
      const done = () => { const t = bare(L[k][0]); open = false; $$(".bm-w").forEach(b => { b.disabled = true; }); $(".bm-l").classList.add("ok"); sfx.ok(); note(!miss, t, L[k][1]); say(`<b>${esc(t)}</b> ${cap(L[k][1])}`); go("bm-next", k + 1 < L.length ? "Наступна сцена" : "Результат"); };
      const fail = h => { miss = true; sfx.no(); jolt($(".bm-l"), "no"); say(h); };
      state().act = b => {
        if (b.classList.contains("bm-next")) { k++; return k < L.length ? (show(), focus(".bm-w")) : end("<p>Вистава скінчилася, освітлювачам окремі оплески.</p>"); }
        if (!open) return;
        if (b.dataset.s) { const i = +b.dataset.s; if (a >= 0 && a === z && i !== a) { z = Math.max(a, i); a = Math.min(a, i); } else if (a === i && z === i) a = z = -1; else a = z = i; sfx.pop(); return paint(); }
        if (b.classList.contains("bm-none")) return A < 0 ? done() : fail("Є що виділяти. Придивіться ще раз.");
        if (!b.classList.contains("bm-ok")) return; if (a < 0) return say("Спершу торкніться слів у реченні.");
        if (a === A && z === Z) return done(); fail(A < 0 ? "Промінь блимає: ці слова виділяти не треба." : a > Z || z < A ? "Світимо не туди. Шукайте в іншому місці." : "Тепло! Межі виділених слів інші.");
      };
      show(); focus(".bm-w");
    }
  });

  /* ───── Караоке ───── */
  add("kara", {
    n: "Караоке", how: "Речення біжить слово за словом. Після кожного слова вирішуйте: співати далі чи поставити кому.",
    art: '<rect width="96" height="60" fill="#8d1458"/><rect x="8" y="34" width="60" height="6" rx="3" fill="#ffb3dc"/><rect x="8" y="34" width="34" height="6" rx="3" fill="#5ff2e6"/><rect x="8" y="45" width="44" height="6" rx="3" fill="#ffb3dc"/><circle cx="74" cy="16" r="10" fill="#f7eef3"/><path d="M68 23l-20 9 11-18z" fill="#2d0119"/><path d="M66 12h16M66 18h16" stroke="#8d1458" stroke-width="1.500"/>',
    css: `.arc.k-kara { --bg0: #8d1458; --go: #5ff2e6; --gofg: #00312d; }
.kr { display: grid; grid-template-columns: minmax(0, 1fr); gap: 18px; width: 100%; max-width: 720px; margin: auto; } .kr-t { min-height: 150px; padding: 26px 16px; border-radius: 10px; background: #4b0630; text-align: center; font: 800 clamp(22px, 5.6vw, 32px)/1.55 var(--f-poster); } .kr-t span { color: #d886b1; } .kr-t .was { color: #5ff2e6; } .kr-t .now { color: #fff; box-shadow: 0 4px #fff; } .kr-t.no { animation: krno .35s; }
.kr-o { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; } .kr-o button { min-height: 66px; border: 0; border-radius: 33px; font-weight: 800; font-size: 20px !important; background: #ffb3dc; color: #2d0119; } .kr-o button + button { background: #5ff2e6; color: #00312d; } .kr-o button:active { transform: scale(.97); }
@keyframes krno { 25% { transform: translateX(-9px); } 75% { transform: translateX(9px); } }`,
    run(g) {
      const L = shuffle(g.items); let k = 0, W, i, miss, open;
      const paint = () => { $(".kr-t").innerHTML = W.map((w, n) => `<span class="${n < i ? "was" : n === i ? "now" : ""}">${esc(n < i || !open ? w : w.replace(/,$/, ""))}</span>`).join(" "); };
      const show = () => {
        miss = false; open = true; i = 0; W = []; count(k + 1, L.length); L[k][0].split(" ").forEach(w => { if (w === "—") W[W.length - 1] += " —"; else W.push(w); });
        stage().innerHTML = `<div class="kr"><p class="arc-q">${esc(g.q)}</p><p class="kr-t"></p><div class="kr-o"><button type="button" data-o="0">Співаю далі</button><button type="button" data-o="1">Кома</button></div>${tailp}</div>`; paint();
      };
      const press = v => {
        if (!open) return; const need = /,$/.test(W[i]);
        if (v !== need) { miss = true; sfx.no(); jolt($(".kr-t"), "no"); say(need ? "Фальшива нота! Тут потрібна пауза." : "Зайва пауза. Тут коми немає."); return; }
        i++; say(""); sfx.pop(); if (i < W.length - 1) return paint();
        open = false; i = W.length; paint(); $(".kr-o").remove(); sfx.ok(); note(!miss, L[k][0], L[k][1]); say(cap(L[k][1])); go("kr-next", k + 1 < L.length ? "Наступний рядок" : "Результат");
      };
      state().act = b => { if (b.classList.contains("kr-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end("<p>Зал співає разом із вами. Сусіди теж.</p>"); } if (b.dataset.o) press(b.dataset.o === "1"); };
      state().key = e => { if (e.key === "ArrowRight" || e.key === "1") { e.preventDefault(); press(false); } if (e.key === "," || e.key === "2") { e.preventDefault(); press(true); } };
      show(); focus("[data-o]");
    }
  });

  /* ───── Дві камери ───── */
  add("cam", {
    n: "Дві камери", how: "На екранах майже однакові кадри, але під опис підходить лише один. Виберіть потрібну камеру.",
    art: '<rect width="96" height="60" fill="#26312c"/><rect x="6" y="10" width="40" height="32" fill="#0d1411"/><rect x="50" y="10" width="40" height="32" fill="#0d1411"/><circle cx="26" cy="24" r="6" fill="#b8f34a"/><path d="M15 40q11-15 22 0z" fill="#b8f34a"/><circle cx="70" cy="24" r="6" fill="#b8f34a"/><path d="M59 40q11-15 22 0z" fill="#b8f34a"/><path d="M63 21h14" stroke="#0d1411" stroke-width="3"/><circle cx="41" cy="14" r="2" fill="#ff4b3e"/><circle cx="85" cy="14" r="2" fill="#ff4b3e"/><path d="M20 50h56" stroke="#5d6f66" stroke-width="4"/>',
    css: `.arc.k-cam { --bg0: #26312c; --go: #b8f34a; --gofg: #142000; }
.cm { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; width: 100%; max-width: 820px; margin: auto; } .cm-q { text-align: center; font: 800 clamp(20px, 4.800vw, 27px)/1.3 var(--f-poster); } .cm-o { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.cm-o button { position: relative; display: grid; place-items: center; min-height: 230px; padding: 44px 18px 20px; border: 4px solid #5d6f66; border-radius: 4px; background: repeating-linear-gradient(0deg, rgb(255 255 255 / .035) 0 2px, transparent 2px 5px), #0d1411; color: #e9f7d2; font-weight: 700; font-size: clamp(18px, 4.6vw, 24px) !important; line-height: 1.4 !important; } .cm-o button:hover:not(:disabled) { border-color: #b8f34a; } .cm-o u { text-decoration-color: #b8f34a; text-decoration-thickness: 3px; text-underline-offset: 5px; } .cm-o small { position: absolute; left: 13px; top: 11px; font-size: 15px; font-weight: 600; color: #b9c9c0; } .cm-o small::before { content: ""; display: inline-block; width: 10px; height: 10px; margin-right: 7px; border-radius: 50%; background: #ff4b3e; }
.cm-o button.ok { border-color: #b8f34a; animation: cmok .35s; } .cm-o button.no { border-color: #ff4b3e; color: #a9b5ae; } @keyframes cmok { 50% { transform: scale(1.03); } } @media (max-width: 640px) { .cm-o { grid-template-columns: minmax(0, 1fr); gap: 10px; } .cm-o button { min-height: 132px; padding: 38px 14px 14px; } }`,
    run(g) {
      const L = shuffle(g.items); let k = 0, open;
      stage().innerHTML = `<div class="cm"><p class="cm-q" aria-live="polite"></p><div class="cm-o"></div>${tailp}</div>`;
      const show = () => { open = true; count(k + 1, L.length); $(".cm-q").textContent = L[k][0]; say(""); act(""); $(".cm-o").innerHTML = shuffle([[L[k][1], 1], [L[k][2], 0]]).map(([t, r], i) => `<button type="button" data-o="${r}"><small>Камера ${i + 1}</small><span>${mark(t)}</span></button>`).join(""); };
      state().act = b => {
        if (b.classList.contains("cm-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end("<p>Зміну здано. Охоронець уперше за рік допив чай гарячим.</p>"); }
        if (!b.dataset.o || !open) return; open = false; const ok = b.dataset.o === "1", [q, t, , why] = L[k]; if (!ok) b.classList.add("no"); $('[data-o="1"]').classList.add("ok"); $$("[data-o]").forEach(x => { x.disabled = true; });
        sfx[ok ? "ok" : "no"](); note(ok, `${q} ${bare(t)}`, why); say(`${ok ? "Так, саме цей кадр." : "Ні, потрібний кадр на іншій камері."} ${cap(why)}`); go("cm-next", k + 1 < L.length ? "Наступні кадри" : "Результат");
      };
      state().key = digits("[data-o]"); show(); focus("[data-o]");
    }
  });

  /* ───── Драбина знань ───── */
  add("mln", {
    n: "Драбина знань", how: "Десять запитань, щоразу складніших. Один раз можна прибрати два хибні варіанти й один раз порадитися з другом.",
    art: '<rect width="96" height="60" fill="#ffd3bd"/><path d="M8 54V47h16v7zM28 54V40h16v14zM48 54V33h16v21zM68 54V26h16v28z" fill="#1c2550"/><path d="M76 10l2.500 5 5.500.8-4 3.900 1 5.500-5-2.600-5 2.600 1-5.500-4-3.900 5.500-.8z" fill="#e8402f"/>',
    css: `.arc.k-mln { --bg0: #ffd3bd; --fg: #1c2550; --go: #1c2550; --gofg: #fff; --soft: rgb(255 255 255 / .55); }
.ld { display: grid; grid-template-columns: minmax(0, 1fr); gap: 15px; width: 100%; max-width: 720px; margin: auto; } .ld-s { display: flex; align-items: flex-end; gap: 5px; height: 64px; } .ld-s i { flex: 1; height: calc(20% + var(--n) * 8%); background: rgb(28 37 80 / .22); } .ld-s .was { background: #1c2550; } .ld-s .now { background: #e8402f; } .ld-q { background: #1c2550; color: #fff; padding: 22px 18px; border-radius: 6px; text-align: center; font: 800 clamp(19px, 4.6vw, 25px)/1.35 var(--f-poster); }
.ld-o { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; } .ld-o button { min-height: 66px; padding: 9px 14px; border: 2px solid #1c2550; border-radius: 6px; background: #fff6f1; font-weight: 700; font-size: 18px !important; line-height: 1.3 !important; overflow-wrap: break-word; } .ld-o button:hover:not(:disabled) { background: #fff; } .ld-o button:disabled { opacity: .4; } .ld-o button.no { text-decoration: line-through; } .ld-o button.ok:disabled { opacity: 1; background: #bfeec0; } .ld-o button.tip { box-shadow: 0 0 0 4px #e8402f; } .ld-h { display: flex; justify-content: center; flex-wrap: wrap; gap: 10px; } .ld-h button { min-height: 46px; padding: 6px 18px; border: 2px solid #1c2550; border-radius: 23px; background: none; font-weight: 700; } .ld-h button:disabled { opacity: .35; text-decoration: line-through; }
@media (max-width: 640px) { .ld-o { grid-template-columns: minmax(0, 1fr); gap: 8px; } .ld-o button { min-height: 52px; font-size: 16px !important; } .ld-s { height: 44px; } }`,
    run(g) {
      const L = g.items; let k = 0, miss, open;
      stage().innerHTML = `<div class="ld"><div class="ld-s" aria-hidden="true">${L.map((_, i) => `<i style="--n:${i + 1}"></i>`).join("")}</div><p class="ld-q" aria-live="polite"></p><div class="ld-o"></div><div class="ld-h"><button type="button" data-h="half">Прибрати два варіанти</button><button type="button" data-h="tip">Спитати друга</button></div>${tailp}</div>`;
      const show = () => { miss = false; open = true; count(k + 1, L.length); $$(".ld-s i").forEach((e, i) => { e.className = i < k ? "was" : i === k ? "now" : ""; }); $(".ld-q").textContent = L[k][0]; say(""); act(""); $(".ld-o").innerHTML = shuffle(L[k][1].map((x, i) => [x, !i])).map(([x, r]) => `<button type="button" data-o="${r ? 1 : 0}">${esc(x)}</button>`).join(""); };
      state().act = b => {
        if (b.classList.contains("ld-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end("<p>Ви на верхній сходинці. Краєвид чудовий, спускатися не хочеться.</p>"); }
        if (!open) return;
        if (b.dataset.h) { b.disabled = true; sfx.pop(); if (b.dataset.h === "half") { shuffle($$('[data-o="0"]:not(:disabled)')).slice(0, 2).forEach(x => { x.disabled = true; }); say("Два хибні варіанти зникли."); } else { $('[data-o="1"]').classList.add("tip"); say(`Друг каже: «Я б вибрав “${esc(L[k][1][0])}”».`); } return focus("[data-o]:not(:disabled)"); }
        if (!b.dataset.o) return; if (b.dataset.o === "0") { miss = true; b.disabled = true; b.classList.add("no"); sfx.no(); say("Сходинка рипнула. Спробуйте інший варіант."); return; }
        open = false; b.classList.add("ok"); $$("[data-o]").forEach(x => { x.disabled = true; }); sfx.ok(); const [q, o, why] = L[k]; note(!miss, `${q} — ${o[0]}`, why); say(`Правильно! ${cap(why)}`); go("ld-next", k + 1 < L.length ? "Вище" : "Результат");
      };
      state().key = digits("[data-o]"); show(); focus("[data-o]");
    }
  });

  /* ───── Графіті ───── */
  const INK = ["#ffe14d", "#6fe3ff", "#ff9fce", "#9df08a", "#ffb35c", "#cdb8ff"];
  add("spray", {
    n: "Графіті", how: "Візьміть балончик і торкайтеся слів чи частин, які треба ним зафарбувати. Перефарбувати можна будь-коли.",
    art: '<rect width="96" height="60" fill="#a34a34"/><path d="M0 15h96M0 30h96M0 45h96M24 0v15M72 0v15M48 15v15M24 30v15M72 30v15M48 45v15" stroke="#83361f" stroke-width="2"/><rect x="62" y="20" width="17" height="34" rx="3" fill="#f5f0ea"/><path d="M65 12h11v8H65z" fill="#2a120a"/><rect x="62" y="30" width="17" height="11" fill="#6fe3ff"/><circle cx="24" cy="25" r="13" fill="#ffe14d"/><circle cx="41" cy="37" r="9" fill="#ff9fce"/><path d="M58 15l-9 3M58 18l-10 7" stroke="#f5f0ea" stroke-width="2"/>',
    css: `.arc.k-spray { --bg0: #a34a34; --go: #fff3e6; --gofg: #2a120a; }
.gf { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; width: 100%; max-width: 760px; margin: auto; } .gf-t { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; } .gf-t button { min-height: 48px; padding: 6px 16px; border: 3px solid transparent; border-radius: 8px; background: var(--c); color: #2a120a; font-weight: 700; } .gf-t button[aria-pressed="true"] { border-color: #2a120a; box-shadow: 0 0 0 3px #fff3e6; }
.gf-l { display: flex; flex-wrap: wrap; justify-content: center; gap: 14px 10px; padding: 26px 12px; background: repeating-linear-gradient(0deg, transparent 0 34px, #6f2b18 34px 37px), #853821; } .gf-l.join { gap: 14px 3px; } .gf-l button { display: grid; justify-items: center; align-content: center; gap: 1px; min-width: 56px; min-height: 76px; padding: 6px 11px; border: 0; border-radius: 6px; background: #fff3e6; color: #2a120a; font: 800 clamp(20px, 5.4vw, 30px)/1.15 var(--f-poster) !important; } .gf-l small { min-height: 19px; font: 600 14px/1.3 var(--f-text); } .gf-l button.in { background: var(--c); animation: spin6 .25s; } .gf-l button.no { box-shadow: 0 0 0 5px #ff3b2e; } .gf-l.ok button { box-shadow: 0 0 0 4px #fff3e6; }
@keyframes spin6 { from { filter: blur(6px); } } @media (max-width: 640px) { .gf-t button { padding: 5px 11px; font-size: 15px !important; } .gf-l button { min-width: 44px; padding: 6px 8px; } .gf-l small { font-size: 12.500px; } }`,
    run(g) {
      const L = shuffle(g.items), T = g.tools; let k = 0, tool = 0, P, miss, open;
      const show = () => {
        miss = false; open = true; P = L[k][0].map(() => -1); count(k + 1, L.length);
        stage().innerHTML = `<div class="gf"><p class="arc-q">${esc(g.q)}</p><div class="gf-t" role="group" aria-label="Балончики">${T.map((t, i) => `<button type="button" data-h="${i}" style="--c:${INK[i]}" aria-pressed="${i === tool}">${esc(t)}</button>`).join("")}</div><div class="gf-l${g.join ? " join" : ""}">${L[k][0].map(([w], i) => `<button type="button" data-s="${i}"><span>${esc(w)}</span><small></small></button>`).join("")}</div>${tailp}</div>`; act(btn("gf-ok", "Готово"));
      };
      state().act = b => {
        if (b.classList.contains("gf-next")) { k++; return k < L.length ? (show(), focus("[data-s]")) : end("<p>Стіна готова. Навіть комендант прийшов сфотографуватися.</p>"); }
        if (!open) return;
        if (b.dataset.h) { tool = +b.dataset.h; $$("[data-h]").forEach((x, i) => x.setAttribute("aria-pressed", String(i === tool))); return; }
        if (b.dataset.s) { P[+b.dataset.s] = tool; b.style.setProperty("--c", INK[tool]); b.lastChild.textContent = T[tool]; b.classList.remove("no"); jolt(b, "in"); sfx.pop(); return; }
        if (!b.classList.contains("gf-ok")) return; if (P.includes(-1)) return say("Ще не все зафарбовано.");
        const bad = $$("[data-s]").filter((e, i) => P[i] !== L[k][0][i][1]); if (bad.length) { miss = true; sfx.no(); bad.forEach(e => e.classList.add("no")); say("Червоні контури — не той колір. Перефарбуйте."); return; }
        open = false; $(".gf-l").classList.add("ok"); $$(".gf-l button, .gf-t button").forEach(x => { x.disabled = true; }); sfx.ok(); note(!miss, L[k][0].map(x => x[0]).join(g.join ? "-" : " "), L[k][1]); say(cap(L[k][1])); go("gf-next", k + 1 < L.length ? "Наступна стіна" : "Результат");
      };
      state().key = e => { const b = $$("[data-h]")[+e.key - 1]; if (b && !b.disabled) { e.preventDefault(); state().act(b); } };
      show(); focus("[data-s]");
    }
  });

  /* ───── Лабораторія ───── */
  add("lab", {
    n: "Лабораторія", how: "Наповніть обидві колби правильними речовинами й запустіть реакцію. Якщо помилитеся, усе лише зашипить.",
    art: '<rect width="96" height="60" fill="#d8d0ff"/><path d="M20 6h12v16l12 26a5 5 0 0 1-5 7H13a5 5 0 0 1-5-7l12-26z" fill="#fff"/><path d="M15 37h22l6 12a4 4 0 0 1-4 6H13a4 4 0 0 1-4-6z" fill="#ff6f91"/><path d="M62 6h12v16l12 26a5 5 0 0 1-5 7H55a5 5 0 0 1-5-7l12-26z" fill="#fff"/><path d="M57 37h22l6 12a4 4 0 0 1-4 6H55a4 4 0 0 1-4-6z" fill="#35c9a5"/><circle cx="24" cy="46" r="3" fill="#fff"/><circle cx="70" cy="45" r="3" fill="#fff"/><path d="M44 24h8M48 20v8" stroke="#2a1c66" stroke-width="3"/>',
    css: `.arc.k-lab { --bg0: #d8d0ff; --fg: #221654; --go: #221654; --gofg: #fff; --soft: rgb(255 255 255 / .6); }
.lb { display: grid; grid-template-columns: minmax(0, 1fr); gap: 15px; width: 100%; max-width: 720px; margin: auto; } .lb-g { text-align: center; font: 800 clamp(25px, 6.6vw, 38px)/1.2 var(--f-poster); } .lb-g.boom { animation: lbb .5s; } .lb-f { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; } .lb-s { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 8px; padding: 14px; border-radius: 6px 6px 34px 34px; background: linear-gradient(0deg, var(--c) var(--h, 0%), #fff var(--h, 0%)); transition: background .3s; } .lb-s.full { --h: 100%; } .lb-s > b { text-align: center; }
.lb-s button { min-height: 52px; padding: 6px 10px; border: 2px solid #221654; border-radius: 26px; background: #fff; font-weight: 700; font-size: 17px !important; line-height: 1.2 !important; overflow-wrap: break-word; } .lb-s button[aria-pressed="true"] { background: #221654; color: #fff; } .lb-s button.no { background: #ffd6cf; color: #6b130b; border-color: #b3261b; text-decoration: line-through; } .lb-s button:disabled:not([aria-pressed="true"]) { opacity: .45; }
@keyframes lbb { 40% { transform: scale(1.16) rotate(-2deg); } } @media (max-width: 640px) { .lb-f { gap: 9px; } .lb-s { padding: 11px 8px 16px; border-radius: 6px 6px 26px 26px; } .lb-s button { font-size: 15px !important; padding: 5px 4px; } }`,
    run(g) {
      const L = shuffle(g.items); let k = 0, P, miss, open;
      const show = () => {
        miss = false; open = true; P = [null, null]; count(k + 1, L.length);
        stage().innerHTML = `<div class="lb"><p class="arc-q">${esc(g.q)}</p><p class="lb-g" aria-live="polite">${esc(L[k][0])}</p><div class="lb-f">${g.slots.map((n, f) => `<div class="lb-s" role="group" aria-label="${esc(n)}" style="--c:${["#ffb1c4", "#9fe6d2"][f]}"><b>${esc(n)}</b>${shuffle(L[k][f + 1].map((x, i) => [x, !i])).map(([x, r]) => `<button type="button" data-s="${f}" data-o="${r ? 1 : 0}" aria-pressed="false">${esc(x)}</button>`).join("")}</div>`).join("")}</div>${tailp}</div>`; act(btn("lb-ok", "Запустити реакцію"));
      };
      state().act = b => {
        if (b.classList.contains("lb-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end("<p>Дослід вдався, лабораторія ціла, брови теж.</p>"); }
        if (!open) return;
        if (b.dataset.o) { const f = +b.dataset.s; P[f] = b; $$(`[data-s="${f}"]`).forEach(x => { x.setAttribute("aria-pressed", String(x === b)); x.classList.remove("no"); }); b.parentNode.classList.add("full"); sfx.pop(); return; }
        if (!b.classList.contains("lb-ok")) return; if (P.includes(null)) return say("Одна з колб порожня.");
        const bad = P.filter(x => x.dataset.o === "0"); if (bad.length) { miss = true; sfx.no(); bad.forEach(x => { x.classList.add("no"); x.setAttribute("aria-pressed", "false"); x.parentNode.classList.remove("full"); P[+x.dataset.s] = null; }); say("Пшик! Закреслене в реакцію не вступає."); return; }
        open = false; $$("[data-o]").forEach(x => { x.disabled = true; }); const [w, , , res, why] = L[k]; $(".lb-g").textContent = res; jolt($(".lb-g"), "boom"); sfx.ok(); note(!miss, res === w ? w : `${w} — ${res}`, why); say(cap(why)); go("lb-next", k + 1 < L.length ? "Наступний дослід" : "Результат");
      };
      show(); focus("[data-o]");
    }
  });

  /* ───── Еволюція ───── */
  add("chain", {
    n: "Еволюція", how: "Торкайтеся слів у правильному порядку: від першого до останнього. Кожне стане на свою сходинку.",
    art: '<rect width="96" height="60" fill="#dbe79c"/><path d="M4 52h88" stroke="#33421a" stroke-width="3"/><g fill="#33421a"><circle cx="14" cy="44" r="6"/><path d="M28 50v-9a7 7 0 0 1 14 0v9z"/><path d="M50 50V31a7 7 0 0 1 14 0v19z"/><path d="M73 50V21a7 7 0 0 1 14 0v29z"/></g><g fill="#fff"><circle cx="16" cy="43" r="1.500"/><circle cx="38" cy="40" r="1.600"/><circle cx="60" cy="31" r="1.800"/><circle cx="83" cy="21" r="2"/></g>',
    css: `.arc.k-chain { --bg0: #dbe79c; --fg: #263311; --go: #263311; --gofg: #fff; --soft: rgb(255 255 255 / .55); }
.ev { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; width: 100%; max-width: 680px; margin: auto; } .ev-l { display: grid; gap: 7px; margin: 0; padding: 0; } .ev-l li { display: grid; align-items: center; min-height: 50px; padding: 5px 16px; margin-right: calc((var(--m) - var(--n)) * 5%); border-radius: 4px; border: 2px dashed rgb(38 51 17 / .45); list-style: none; font-weight: 700; font-size: 18px; } .ev-l li.now { border: 3px solid #263311; background: #f0f6cd; } .ev-l li.in { border: 0; background: #263311; color: #fff; animation: chin .3s; } .ev-l li.still { animation: none; } .ev-l small { font-size: 15px; font-weight: 600; } .ev-o { display: flex; flex-wrap: wrap; justify-content: center; gap: 9px; } .ev-o button { min-height: 52px; padding: 8px 18px; border: 0; border-radius: 26px; background: #fff; font-weight: 700; font-size: 18px !important; } .ev-o button:disabled { opacity: .25; } .ev-o button.no { animation: chno .35s; background: #ffd6cf; }
@keyframes chin { from { transform: translateY(24px); opacity: 0; } } @keyframes chno { 25% { transform: translateX(-7px); } 75% { transform: translateX(7px); } }`,
    run(g) {
      const L = shuffle(g.items); let k = 0, i, miss;
      const paint = () => { const W = L[k][0]; $(".ev-l").innerHTML = W.map((w, n) => `<li class="${n < i ? (n === i - 1 ? "in" : "in still") : n === i ? "now" : ""}" style="--n:${n + 1};--m:${W.length}">${n < i ? esc(w) : g.steps ? `<small>${esc(g.steps[n])}</small>` : ""}</li>`).join(""); };
      const show = () => { const W = L[k][0]; i = 0; miss = false; count(k + 1, L.length); let S; do S = shuffle(W); while (S.join() === W.join()); stage().innerHTML = `<div class="ev"><p class="arc-q">${esc(g.q)}</p><ol class="ev-l"></ol><div class="ev-o">${S.map(w => `<button type="button" data-o="${W.indexOf(w)}">${esc(w)}</button>`).join("")}</div>${tailp}</div>`; paint(); };
      state().act = b => {
        if (b.classList.contains("ev-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end("<p>Еволюцію завершено. Дарвін поставив би вподобання.</p>"); }
        if (!b.dataset.o || i >= L[k][0].length) return; if (+b.dataset.o !== i) { miss = true; sfx.no(); jolt(b, "no"); say(`«${esc(L[k][0][+b.dataset.o])}» ще зарано. Чогось бракує перед ним.`); return; }
        i++; b.disabled = true; b.classList.remove("no"); sfx.pop(); say(""); paint(); if (i < L[k][0].length) return focus("[data-o]:not(:disabled)");
        sfx.ok(); note(!miss, L[k][0].join(" → "), L[k][1]); say(cap(L[k][1])); go("ev-next", k + 1 < L.length ? "Наступний ряд" : "Результат");
      };
      state().key = digits("[data-o]"); show(); focus("[data-o]");
    }
  });
})();
