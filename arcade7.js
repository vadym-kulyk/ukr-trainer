/* Ігри до тем: сьома сімка видів (ліфт, друкарка, терези, кроти, телесуфлер, тир, скелелаз).
   Вікно гри, зірки й картки — в arcade.js, зміст — в arcade-data7.js. Правила ті самі: програти не можна,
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
  const fill = (s, x) => { const t = s.replace("_", x); return t[0].toUpperCase() + t.slice(1); };
  const tailp = '<p class="arc-say" aria-live="polite"></p><div class="arc-acts"></div>';

  /* ───── Ліфт ───── */
  add("lift", {
    n: "Ліфт", how: "У кабіну заходить слово. Натисніть поверх, на якому воно живе.",
    art: '<rect width="96" height="60" fill="#0f5e63"/><path d="M14 4h30v56H14z" fill="#0a3c40"/><path d="M29 4v20" stroke="#ffcf5c" stroke-width="2"/><rect x="18" y="24" width="22" height="26" fill="#ffcf5c"/><path d="M29 24v26" stroke="#0a3c40" stroke-width="2"/><g fill="#ffcf5c"><circle cx="66" cy="14" r="6"/><circle cx="82" cy="14" r="6"/><circle cx="66" cy="46" r="6"/><circle cx="82" cy="46" r="6"/><circle cx="82" cy="30" r="6"/></g><circle cx="66" cy="30" r="6" fill="#ff7a59"/>',
    css: `.arc.k-lift { --bg0: #0f5e63; --go: #ffcf5c; --gofg: #1d1500; }
.ft { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; width: 100%; max-width: 680px; margin: auto; } .ft-h { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 12px; } .ft-s { position: relative; background: #0a3c40; border-radius: 6px; } .ft-c { position: absolute; left: 6px; right: 6px; bottom: calc(var(--f) * 100% / var(--m) + 4px); height: calc(100% / var(--m) - 8px); display: grid; place-items: center; background: #ffcf5c; color: #1d1500; border-radius: 4px; font: 800 clamp(16px, 4.700vw, 25px)/1.1 var(--f-poster); text-align: center; transition: bottom .35s; overflow-wrap: anywhere; } .ft-c.ok { box-shadow: 0 0 0 4px #fff; } .ft-c.no { animation: lfn .35s; }
.ft-o { display: grid; gap: 8px; } .ft-o button { min-height: 62px; padding: 6px 12px; border: 2px solid #ffcf5c; border-radius: 6px; background: none; color: #fff; font-weight: 700; font-size: 17px !important; } .ft-o button:hover:not(:disabled) { background: rgb(255 207 92 / .16); } .ft-o button:disabled { opacity: .45; } .ft-o button.ok:disabled { opacity: 1; background: #ffcf5c; color: #1d1500; } .ft-o button.no { text-decoration: line-through; }
@keyframes lfn { 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } } @media (max-width: 640px) { .ft-o button { font-size: 15px !important; padding: 5px 6px; } }`,
    run(g) {
      const L = shuffle(g.items), N = g.st.length; let k = 0, miss, open;
      const show = () => {
        miss = false; open = true; count(k + 1, L.length);
        stage().innerHTML = `<div class="ft"><p class="arc-q">${esc(g.q)}</p><div class="ft-h"><div class="ft-s" style="--m:${N}"><div class="ft-c" style="--f:0" aria-live="polite">${esc(L[k][0])}</div></div><div class="ft-o">${g.st.map((s, i) => [s, i]).reverse().map(([s, i]) => `<button type="button" data-o="${i}">${esc(s)}</button>`).join("")}</div></div>${tailp}</div>`;
      };
      state().act = b => {
        if (b.classList.contains("ft-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end("<p>Усі мешканці вдома. Ліфтові нарешті можна відпочити.</p>"); }
        if (!b.dataset.o || !open) return; const o = +b.dataset.o, c = $(".ft-c"); c.style.setProperty("--f", o);
        if (o !== L[k][1]) { miss = true; b.disabled = true; b.classList.add("no"); sfx.no(); jolt(c, "no"); say("Двері не відчиняються. Це не той поверх."); return focus("[data-o]:not(:disabled)"); }
        open = false; b.classList.add("ok"); c.classList.remove("no"); c.classList.add("ok"); $$("[data-o]").forEach(x => { x.disabled = true; }); sfx.ok(); note(!miss, `${L[k][0]} — ${g.st[o]}`, L[k][2]); say(`Приїхали! ${cap(L[k][2])}`); go("ft-next", k + 1 < L.length ? "Наступний пасажир" : "Результат");
      };
      state().key = digits("[data-o]"); show(); focus("[data-o]");
    }
  });

  /* ───── Друкарка ───── */
  add("typer", {
    n: "Друкарка", how: "Додрукуйте слово на клавішах. Можна й на справжній клавіатурі.",
    art: '<rect width="96" height="60" fill="#e9e2f7"/><rect x="24" y="4" width="48" height="26" fill="#fff"/><path d="M30 12h30M30 19h20" stroke="#5b2a86" stroke-width="3"/><path d="M12 28h72l8 30H4z" fill="#5b2a86"/><g fill="#fff"><circle cx="24" cy="38" r="4"/><circle cx="36" cy="38" r="4"/><circle cx="48" cy="38" r="4"/><circle cx="60" cy="38" r="4"/><circle cx="72" cy="38" r="4"/><circle cx="30" cy="49" r="4"/><circle cx="42" cy="49" r="4"/><circle cx="54" cy="49" r="4"/></g><circle cx="66" cy="49" r="4" fill="#ff8a3c"/>',
    css: `.arc.k-typer { --bg0: #e9e2f7; --fg: #2c0f47; --go: #5b2a86; --gofg: #fff; --soft: rgb(255 255 255 / .65); }
.yp { display: grid; grid-template-columns: minmax(0, 1fr); gap: 15px; width: 100%; max-width: 660px; margin: auto; } .yp-p { padding: 28px 14px; background: #fff; border-bottom: 6px solid #5b2a86; text-align: center; font: 800 clamp(20px, 5.4vw, 30px)/1.4 var(--f-poster); overflow-wrap: break-word; } .yp-p small { display: block; font: 600 16px/1.4 var(--f-text); } .yp-p i { font-style: normal; color: #a83a00; border-bottom: 3px solid #a83a00; } .yp-p i:empty { display: inline-block; width: 1.200em; } .yp-p.no { animation: tpn .35s; } .yp-p.ok i { color: #17693a; border-color: #17693a; }
.yp-k { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; } .yp-k button { min-width: 52px; min-height: 52px; padding: 4px 12px; border: 0; border-radius: 26px; background: #5b2a86; color: #fff; font-weight: 800; font-size: 21px !important; box-shadow: 0 4px #2c0f47; } .yp-k button:active { transform: translateY(3px); box-shadow: 0 1px #2c0f47; } .yp-k .yp-w { background: #fff; color: #2c0f47; font-size: 16px !important; box-shadow: 0 4px #b9a5d3; }
@keyframes tpn { 25% { transform: translateX(-7px); } 75% { transform: translateX(7px); } }`,
    run(g) {
      const L = shuffle(g.items), Z = "∅", K = g.keys.split(" "); let k = 0, v, bad, open;
      const paint = () => { $(".yp-p i").textContent = v; };
      const show = () => {
        v = ""; bad = 0; open = true; count(k + 1, L.length); const [p, , hint] = L[k], [x, y] = p.split("_");
        stage().innerHTML = `<div class="yp"><p class="arc-q">${esc(g.q)}</p><p class="yp-p">${esc(x)}<i></i>${esc(y)}${hint ? `<small>${esc(hint)}</small>` : ""}</p><div class="yp-k">${K.map(c => `<button type="button" data-o="${c}"${c === Z ? ' class="yp-w"' : c === "’" ? ' aria-label="апостроф"' : ""}>${c === Z ? "без закінчення" : c}</button>`).join("")}<button type="button" class="yp-w" data-h="del">Стерти</button></div>${tailp}</div>`; act(btn("yp-ok", "Надрукувати"));
      };
      const test = () => {
        const [p, a, , why] = L[k]; if (!v) return say("Спершу натисніть потрібні клавіші.");
        if (v !== a) { bad++; v = ""; paint(); sfx.no(); jolt($(".yp-p"), "no"); say(a === Z ? "Хибодрук! Тут узагалі нічого не треба дописувати." : `Хибодрук! Літер тут має бути: ${a.replace("’", "").length}${a.includes("’") ? ", а перед ними апостроф" : ""}.${bad > 1 ? ` Починається з «${esc(a[0])}».` : ""}`); return; }
        open = false; if (v === Z) v = ""; paint(); $(".yp-p").classList.add("ok"); $(".yp-k").remove(); sfx.ok(); note(!bad, fill(p, a === Z ? "" : a), why); say(cap(why)); go("yp-next", k + 1 < L.length ? "Наступний аркуш" : "Результат");
      };
      const press = c => { if (!open) return; if (v === Z || c === Z) v = ""; if (v.length < 7) v += c; sfx.pop(); $(".yp-p i").textContent = v === Z ? "–" : v; say(""); };
      state().act = b => {
        if (b.classList.contains("yp-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end("<p>Рукопис готовий. Стрічка ще тепла.</p>"); }
        if (b.dataset.o) press(b.dataset.o); else if (b.dataset.h) { v = v.slice(0, -1); paint(); } else if (b.classList.contains("yp-ok") && open) test();
      };
      state().key = e => { const c = e.key.toLowerCase().replace(/['ʼ]/, "’"); if (!open) return; if (c === "backspace") { e.preventDefault(); v = v.slice(0, -1); paint(); } else if (K.includes(c)) { e.preventDefault(); press(c); } };
      show(); focus("[data-o]");
    }
  });

  /* ───── Терези ───── */
  add("scale", {
    n: "Терези", how: "Торкайтеся шальки, на яку треба покласти підсвічене слово. Коли все розкладете, зважте.",
    art: '<rect width="96" height="60" fill="#f6c945"/><path d="M48 8v44M34 54h28" stroke="#3a1d00" stroke-width="4"/><path d="M14 18l68-6" stroke="#3a1d00" stroke-width="4"/><path d="M14 18L4 40h20zM82 12L72 34h20z" fill="none" stroke="#3a1d00" stroke-width="2"/><path d="M2 40h24a12 8 0 0 1-24 0zM70 34h24a12 8 0 0 1-24 0z" fill="#d1432b"/><circle cx="10" cy="35" r="5" fill="#3a1d00"/><circle cx="19" cy="35" r="5" fill="#fff"/>',
    css: `.arc.k-scale { --bg0: #f6c945; --fg: #3a1d00; --go: #3a1d00; --gofg: #fff; --soft: rgb(255 255 255 / .5); }
.wg { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; width: 100%; max-width: 700px; margin: auto; } .wg-t { display: flex; flex-wrap: wrap; justify-content: center; align-content: start; gap: 8px; min-height: 48px; } .wg-t span { padding: 10px 15px; border-radius: 22px; background: rgb(255 255 255 / .55); font-weight: 700; } .wg-t span.cur { background: #3a1d00; color: #fff; } .wg-b { height: 8px; margin: 14px 12% 0; border-radius: 4px; background: #3a1d00; transform: rotate(var(--r, 0deg)); transition: transform .35s; }
.wg-p { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; } .wg-s { transition: transform .35s; } .wg-s > button { width: 100%; min-height: 58px; padding: 6px 8px; border: 0; border-radius: 8px 8px 0 0; background: #d1432b; color: #fff; font-weight: 800; font-size: 19px !important; } .wg-s > button:hover:not(:disabled) { background: #b93620; } .wg-s div { display: flex; flex-wrap: wrap; justify-content: center; align-content: start; gap: 6px; min-height: 124px; padding: 10px 6px; border-radius: 0 0 60px 60px; background: #fff3cf; } .wg-s div button { min-height: 44px; padding: 5px 13px; border: 2px solid #3a1d00; border-radius: 22px; background: #fff; font-weight: 700; } .wg-s div button.ok { background: #cdeec2; }
@media (max-width: 640px) { .wg-p { gap: 9px; } .wg-s > button { font-size: 16px !important; } .wg-s div { border-radius: 0 0 30px 30px; } .wg-s div button { padding: 5px 9px; font-size: 15px !important; } .wg-t span { padding: 8px 12px; } }`,
    run(g) {
      const L = shuffle(g.items); let k = 0, W, P, miss, open;
      const paint = () => {
        const i = P.indexOf(-1), n = P.filter(x => x === 1).length - P.filter(x => x === 0).length;
        $(".wg-t").innerHTML = W.map(([w], j) => P[j] < 0 ? `<span${j === i ? ' class="cur"' : ""}>${esc(w)}</span>` : "").join("");
        $$(".wg-s").forEach((s, f) => { s.style.transform = `translateY(${(f ? 1 : -1) * n * 4}px)`; s.lastChild.innerHTML = W.map(([w], j) => P[j] === f ? `<button type="button" data-h="${j}" aria-label="${esc(w)}: зняти"${open ? "" : ' class="ok" disabled'}>${esc(w)}</button>` : "").join(""); });
        $(".wg-b").style.setProperty("--r", n * 1.2 + "deg"); $$(".wg-s > button").forEach(b => { b.disabled = i < 0 || !open; });
      };
      const show = () => { W = shuffle(L[k][0]); P = W.map(() => -1); miss = false; open = true; count(k + 1, L.length); stage().innerHTML = `<div class="wg"><p class="arc-q">${esc(g.q)}</p><div class="wg-t" aria-live="polite"></div><div class="wg-b" aria-hidden="true"></div><div class="wg-p">${g.pans.map((n, f) => `<div class="wg-s"><button type="button" data-o="${f}">${esc(n)}</button><div></div></div>`).join("")}</div>${tailp}</div>`; act(btn("wg-ok", "Зважити")); paint(); };
      state().act = b => {
        if (b.classList.contains("wg-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end("<p>Рівновага. Навіть аптекарі заздрять такій точності.</p>"); }
        if (!open) return;
        if (b.dataset.o) { const i = P.indexOf(-1); if (i < 0) return; P[i] = +b.dataset.o; sfx.pop(); say(""); paint(); if (!P.includes(-1)) focus(".wg-ok"); return; }
        if (b.dataset.h) { P[+b.dataset.h] = -1; paint(); return focus("[data-o]"); }
        if (!b.classList.contains("wg-ok")) return; if (P.includes(-1)) return say("Ще не всі слова на терезах.");
        const bad = P.map((x, j) => x !== W[j][1] ? j : -1).filter(j => j >= 0); if (bad.length) { miss = true; sfx.no(); say(`Терези скриплять. Не на своїй шальці: ${bad.map(j => esc(W[j][0])).join(", ")}.`); bad.forEach(j => { P[j] = -1; }); paint(); return focus("[data-o]"); }
        open = false; paint(); sfx.ok(); note(!miss, g.pans.map((n, f) => `${n}: ${W.filter(x => x[1] === f).map(x => x[0]).join(", ")}`).join("; "), L[k][1]); say(cap(L[k][1])); go("wg-next", k + 1 < L.length ? "Наступна партія" : "Результат");
      };
      state().key = digits(".wg-s > button"); show(); focus("[data-o]");
    }
  });

  /* ───── Кроти ───── */
  add("moles", {
    n: "Кроти", how: "Кріт виносить слово з нори. Ловіть лише тих, хто підходить під завдання, решту пропускайте.",
    art: '<rect width="96" height="60" fill="#9ccc65"/><g fill="#3b2314"><ellipse cx="20" cy="50" rx="15" ry="6"/><ellipse cx="50" cy="50" rx="15" ry="6"/><ellipse cx="80" cy="50" rx="13" ry="6"/></g><path d="M37 50V32a13 13 0 0 1 26 0v18z" fill="#6b4a36"/><circle cx="45" cy="31" r="2.500" fill="#fff"/><circle cx="55" cy="31" r="2.500" fill="#fff"/><ellipse cx="50" cy="38" rx="5" ry="3.500" fill="#ff9aa8"/><path d="M33 6h34v12H33z" fill="#fff"/><path d="M39 12h22" stroke="#3b2314" stroke-width="3"/>',
    css: `.arc.k-moles { --bg0: #9ccc65; --fg: #1f2d0c; --go: #1f2d0c; --gofg: #fff; --soft: rgb(255 255 255 / .5); }
.ho { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; width: 100%; max-width: 680px; margin: auto; } .ho-q { text-align: center; font: 800 clamp(20px, 5vw, 27px)/1.3 var(--f-poster); } .ho-g { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; } .ho-c { position: relative; height: 104px; overflow: hidden; } .ho-c::before { content: ""; position: absolute; left: 14%; right: 14%; bottom: 2px; height: 26px; border-radius: 50%; background: #3b2314; }
.ho-m { position: absolute; inset: 4px 4px 12px; border: 0; background: none; display: grid; justify-items: center; align-content: end; animation: hou .25s; } .ho-m b { z-index: 1; max-width: 100%; padding: 6px 12px; border-radius: 6px; background: #fff; font-size: clamp(16px, 4.6vw, 21px); overflow-wrap: anywhere; } .ho-m svg { width: 62px; height: 50px; margin-top: -4px; } .ho-m:hover b { background: #fffbd6; } .ho-w { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; min-height: 36px; } .ho-w span { padding: 4px 12px; border-radius: 16px; background: #1f2d0c; color: #fff; font-weight: 700; }
@keyframes hou { from { transform: translateY(70px); } } @media (min-width: 641px) { .ho-g { grid-template-columns: repeat(3, 1fr); } .ho-c { height: 118px; } }`,
    run(g) {
      const L = shuffle(g.items), calm = matchMedia("(prefers-reduced-motion: reduce)").matches; let k = 0, D, C, miss, hole = -1, t = 0;
      const mole = '<svg viewBox="0 0 62 50" aria-hidden="true"><path d="M9 50V26a22 22 0 0 1 44 0v24z" fill="#6b4a36"/><circle cx="23" cy="22" r="3.500" fill="#fff"/><circle cx="39" cy="22" r="3.500" fill="#fff"/><ellipse cx="31" cy="32" rx="8" ry="5" fill="#ff9aa8"/></svg>';
      const pop = () => {
        clearTimeout(t); $$(".ho-c").forEach(c => { c.innerHTML = ""; });
        if (!D.length) { sfx.ok(); note(!miss, `${L[k][0]}: ${L[k][1].join(", ")}`, L[k][3]); $(".ho-w").innerHTML = L[k][1].map(w => `<span>${esc(w)}</span>`).join(""); say(cap(L[k][3])); return go("ho-next", k + 1 < L.length ? "Наступна галявина" : "Результат"); }
        hole = (hole + 1 + Math.floor(Math.random() * 5)) % 6; const c = $$(".ho-c")[hole]; c.innerHTML = `<button type="button" class="ho-m" data-o="${D[0][1]}"><b>${esc(D[0][0])}</b>${mole}</button>`; focus(".ho-m");
        if (!calm) t = setTimeout(() => { if (!c.isConnected) return; const x = D.shift(); if (x[1]) { D.push(x); say("Утік! Нічого, ще визирне."); } pop(); }, 4500);
      };
      const show = () => { miss = false; C = []; count(k + 1, L.length); stage().innerHTML = `<div class="ho"><p class="ho-q">${esc(L[k][0])}</p><div class="ho-g">${'<div class="ho-c"></div>'.repeat(6)}</div><div class="ho-w"></div>${tailp}</div>`; act('<button type="button" class="arc-alt ho-skip">Пропустити</button>'); D = shuffle([...L[k][1].map(w => [w, 1]), ...L[k][2].map(w => [w, 0])]); pop(); };
      state().act = b => {
        if (b.classList.contains("ho-next")) { k++; return k < L.length ? show() : end("<p>Кроти пішли на перерву. Капелюхи знімають перед вами.</p>"); }
        const hit = b.classList.contains("ho-m"); if (!D.length || !hit && !b.classList.contains("ho-skip")) return; const [w, r] = D.shift();
        if (hit && r) { C.push(w); sfx.pop(); say(`Є! Упіймано: ${C.length}`); $(".ho-w").innerHTML = C.map(x => `<span>${esc(x)}</span>`).join(""); } else if (hit || r) { miss = true; sfx.no(); say(hit ? `Ой! «${esc(w)}» сюди не підходить.` : `Шкода, «${esc(w)}» треба було ловити.`); } else say("Правильно, хай іде.");
        pop();
      };
      state().key = e => { if (e.key === "ArrowRight" && $(".ho-skip")) { e.preventDefault(); state().act($(".ho-skip")); } }; show();
    }
  });

  /* ───── Телесуфлер ───── */
  add("news", {
    n: "Телесуфлер", how: "Торкайтеся виділених місць у тексті, доки не з’явиться правильна форма. Потім виходьте в ефір.",
    art: '<rect width="96" height="60" fill="#c62f2f"/><rect x="10" y="6" width="76" height="40" fill="#fff"/><circle cx="30" cy="20" r="7" fill="#20120f"/><path d="M16 46q14-26 28 0z" fill="#20120f"/><path d="M52 16h28M52 24h28M52 32h18" stroke="#c62f2f" stroke-width="4"/><path d="M0 50h96v8H0z" fill="#20120f"/><path d="M6 54h40" stroke="#fff" stroke-width="2"/>',
    css: `.arc.k-news { --bg0: #c62f2f; --go: #fff; --gofg: #6e0f0f; }
.nw { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; width: 100%; max-width: 740px; margin: auto; } .nw-t { padding: 28px 18px; background: #fff; color: #20120f; font-weight: 700; font-size: clamp(20px, 5vw, 28px); line-height: 1.9; } .nw-t button { min-height: 44px; padding: 1px 12px; border: 0; border-bottom: 4px solid #c62f2f; border-radius: 6px 6px 0 0; background: #ffe3df; color: #6e0f0f; font-weight: 800; } .nw-t button:hover:not(:disabled) { background: #ffd0ca; } .nw-t button.no { background: #6e0f0f; color: #fff; } .nw-t button.ok { background: #d5f2cd; border-color: #2b7a2f; color: #14431a; } .nw .nw-l { justify-self: start; padding: 4px 12px; background: #20120f; font-weight: 700; } .nw-t.no { animation: nwn .35s; }
@keyframes nwn { 25% { transform: skewX(3deg); } 75% { transform: skewX(-3deg); } }`,
    run(g) {
      const L = shuffle(g.items); let k = 0, V, P, miss, open;
      const show = () => { miss = false; open = true; V = []; count(k + 1, L.length); const h = esc(L[k][0]).replace(/\{([^}]*)\}/g, (_, x) => { const a = x.split("|"); V.push([a[0], shuffle(a)]); return `<button type="button" data-s="${V.length - 1}" aria-label="Пропуск ${V.length}">?</button>`; }); P = V.map(() => -1); stage().innerHTML = `<div class="nw"><p class="arc-q">${esc(g.q)}</p><p class="nw-l">Прямий ефір</p><p class="nw-t">${h}</p>${tailp}</div>`; act(btn("nw-ok", "В ефір")); };
      state().act = b => {
        if (b.classList.contains("nw-next")) { k++; return k < L.length ? (show(), focus("[data-s]")) : end("<p>Випуск завершено. Редакторка плакала від щастя.</p>"); }
        if (!open) return;
        if (b.dataset.s) { const i = +b.dataset.s; P[i] = (P[i] + 1) % V[i][1].length; b.textContent = V[i][1][P[i]]; b.removeAttribute("aria-label"); b.classList.remove("no"); sfx.pop(); return; }
        if (!b.classList.contains("nw-ok")) return; if (P.includes(-1)) return say("У тексті ще є знаки питання.");
        const bad = $$("[data-s]").filter((e, i) => V[i][1][P[i]] !== V[i][0]); if (bad.length) { miss = true; sfx.no(); bad.forEach(e => e.classList.add("no")); jolt($(".nw-t"), "no"); return say("Стоп, знімаємо ще раз! Темним позначено, що виправити."); }
        open = false; $$("[data-s]").forEach(e => { e.disabled = true; e.classList.add("ok"); }); sfx.ok(); note(!miss, L[k][0].replace(/\{([^|}]*)[^}]*\}/g, "$1"), L[k][1]); say(cap(L[k][1])); go("nw-next", k + 1 < L.length ? "Наступна новина" : "Результат");
      };
      show(); focus("[data-s]");
    }
  });

  /* ───── Тир ───── */
  add("tir", {
    n: "Тир", how: "Мішені їздять туди-сюди. Влучте в ту, на якій правильна відповідь.",
    art: '<rect width="96" height="60" fill="#1f7a8c"/><path d="M0 14h96M0 44h96" stroke="#0b3a44" stroke-width="3"/><g stroke="#fff" stroke-width="4" fill="#e63946"><circle cx="26" cy="16" r="11"/><circle cx="68" cy="42" r="13"/></g><circle cx="26" cy="16" r="3" fill="#fff"/><circle cx="68" cy="42" r="4" fill="#fff"/><path d="M68 22v12M68 50v9M48 42h12M76 42h13" stroke="#ffe066" stroke-width="3"/>',
    css: `.arc.k-tir { --bg0: #1f7a8c; --go: #ffe066; --gofg: #1f1a00; }
.ti { display: grid; grid-template-columns: minmax(0, 1fr); gap: 15px; width: 100%; max-width: 700px; margin: auto; } .ti-q { text-align: center; font: 800 clamp(20px, 5vw, 27px)/1.3 var(--f-poster); } .ti-g { display: grid; gap: 6px; padding: 10px; background: #0b3a44; overflow: hidden; } .ti-r { border-bottom: 3px dashed #2f6673; padding: 5px 0; } .ti-r:last-child { border: 0; }
.ti-r button { display: flex; align-items: center; gap: 10px; min-width: 56%; max-width: 78%; min-height: 58px; padding: 5px 18px 5px 6px; border: 0; border-radius: 30px; background: #fff; color: #10292f; font-weight: 800; font-size: clamp(16px, 4.6vw, 20px) !important; text-align: left; animation: tim 5s ease-in-out infinite alternate; } .ti-r:nth-child(2) button { animation-duration: 6.5s; animation-direction: alternate-reverse; } .ti-r:nth-child(3) button { animation-duration: 7.5s; } .ti-r button:hover, .ti-r button:focus-visible, .ti-r button:disabled { animation-play-state: paused; } .ti-r i { flex: none; width: 46px; height: 46px; border-radius: 50%; background: radial-gradient(#fff 0 18%, #e63946 19% 42%, #fff 43% 62%, #e63946 63%); } .ti-r span { min-width: 0; overflow-wrap: anywhere; } .ti-r button:disabled { opacity: .4; } .ti-r button.ok:disabled { opacity: 1; background: #ffe066; } .ti-r button.no { text-decoration: line-through; }
@keyframes tim { from { margin-left: 0; } to { margin-left: 22%; } } @media (prefers-reduced-motion: reduce) { .ti-r button { animation: none; } }`,
    run(g) {
      const L = shuffle(g.items); let k = 0, miss, open;
      const show = () => { miss = false; open = true; count(k + 1, L.length); stage().innerHTML = `<div class="ti"><p class="ti-q" aria-live="polite">${esc(L[k][0].replace("_", "…"))}</p><div class="ti-g">${shuffle(L[k][1].map((x, i) => [x, i ? 0 : 1])).map(([x, r]) => `<div class="ti-r"><button type="button" data-o="${r}"><i></i><span>${esc(x)}</span></button></div>`).join("")}</div>${tailp}</div>`; };
      state().act = b => {
        if (b.classList.contains("ti-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end("<p>Дротики скінчилися, а плюшевий ведмідь ваш.</p>"); }
        if (!b.dataset.o || !open) return; b.disabled = true; if (b.dataset.o === "0") { miss = true; b.classList.add("no"); sfx.no(); say("Повз! Цільтеся в іншу мішень."); return focus("[data-o]:not(:disabled)"); }
        open = false; b.classList.add("ok"); $$("[data-o]").forEach(x => { x.disabled = true; }); sfx.ok(); note(!miss, L[k][0].includes("_") ? fill(L[k][0], L[k][1][0]) : `${L[k][0]} — ${L[k][1][0]}`, L[k][2]); say(`У яблучко! ${cap(L[k][2])}`); go("ti-next", k + 1 < L.length ? "Наступний кидок" : "Результат");
      };
      state().key = digits("[data-o]"); show(); focus("[data-o]");
    }
  });

  /* ───── Скелелаз ───── */
  add("climb", {
    n: "Скелелаз", how: "Хапайтеся за виступ із правильною формою. Хибний обсиплеться, і доведеться повиснути на мотузці.",
    art: '<rect width="96" height="60" fill="#ffd6a5"/><path d="M96 0v60H22l12-18-6-10 14-14-4-18z" fill="#8a5a44"/><g fill="#ffb703"><circle cx="52" cy="46" r="5"/><circle cx="72" cy="36" r="5"/><circle cx="54" cy="22" r="5"/><circle cx="76" cy="10" r="5"/></g><g stroke="#14213d" stroke-width="4" stroke-linecap="round"><path d="M62 30v12M62 32l-8-9M62 32l9 3M62 42l-8 5M62 42l7 8"/></g><circle cx="62" cy="25" r="5" fill="#14213d"/>',
    css: `.arc.k-climb { --bg0: #ffd6a5; --fg: #2b1a12; --go: #14213d; --gofg: #fff; --soft: rgb(255 255 255 / .55); }
.cb { display: grid; grid-template-columns: 54px minmax(0, 1fr); gap: 14px; width: 100%; max-width: 700px; margin: auto; } .cb > .arc-q { grid-column: 1 / -1; } .cb-w { position: relative; min-height: 300px; background: #8a5a44; border-radius: 6px; } .cb-w::before { content: ""; position: absolute; top: 0; bottom: 0; left: 26px; border-left: 2px dashed #ffd6a5; } .cb-w svg { position: absolute; left: 5px; bottom: calc(var(--y) * (100% - 56px)); width: 44px; height: 56px; transition: bottom .45s; } .cb-w.no svg { animation: cbn .5s; }
.cb-m { display: grid; grid-template-columns: minmax(0, 1fr); align-content: center; gap: 14px; } .cb-q { padding: 20px 14px; background: #fff; text-align: center; font: 800 clamp(20px, 5.2vw, 28px)/1.4 var(--f-poster); } .cb-q b { border-bottom: 3px solid #17693a; } .cb-o { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; } .cb-o button { min-height: 72px; padding: 6px 8px; border: 0; border-radius: 34px 26px 38px 22px; background: #ffb703; font-weight: 800; font-size: clamp(15px, 4.300vw, 21px) !important; overflow-wrap: anywhere; } .cb-o button + button { border-radius: 24px 38px 22px 34px; } .cb-o button:hover:not(:disabled) { background: #ffc93c; } .cb-o .ok { background: #bfe8b0; } .cb-o .no { background: #d8c3b4; text-decoration: line-through; }
@keyframes cbn { 30% { transform: translateY(16px) rotate(14deg); } 65% { transform: rotate(-9deg); } } @media (max-width: 640px) { .cb { grid-template-columns: 44px minmax(0, 1fr); gap: 10px; } .cb-w::before { left: 21px; } .cb-w svg { left: 0; } }`,
    run(g) {
      const L = shuffle(g.items), N = L.length; let k = 0, up = 0, open;
      stage().innerHTML = `<div class="cb"><p class="arc-q">${esc(g.q)}</p><div class="cb-w" style="--y:0" aria-hidden="true"><svg viewBox="0 0 44 56"><g stroke="#14213d" stroke-width="6" stroke-linecap="round" fill="none"><path d="M22 20v16M22 22L9 8M22 22l13-8M22 36l-9 14M22 36l11 12"/></g><circle cx="22" cy="12" r="8" fill="#ffb703" stroke="#14213d" stroke-width="3"/></svg></div><div class="cb-m"><p class="cb-q" aria-live="polite"></p><div class="cb-o"></div>${tailp}</div></div>`;
      const show = () => { open = true; count(k + 1, N); $(".cb-w").classList.remove("no"); $(".cb-q").textContent = L[k][0].replace("_", "…"); say(""); act(""); $(".cb-o").innerHTML = shuffle([[L[k][1], 1], [L[k][2], 0]]).map(([t, r]) => `<button type="button" data-o="${r}">${esc(t)}</button>`).join(""); };
      state().act = b => {
        if (b.classList.contains("cb-next")) { k++; return k < N ? (show(), focus("[data-o]")) : end(up === N ? "<p>Вершина! Прапорець уже тріпоче на вітрі.</p>" : "<p>Мотузка витримала. Вершина чекатиме на другу спробу.</p>"); }
        if (!b.dataset.o || !open) return; open = false; const ok = b.dataset.o === "1", [p, a, , why] = L[k]; if (ok) up++; else { b.classList.add("no"); jolt($(".cb-w"), "no"); } $('[data-o="1"]').classList.add("ok"); $$("[data-o]").forEach(x => { x.disabled = true; });
        $(".cb-w").style.setProperty("--y", up / N); $(".cb-q").innerHTML = p.split("_").map(esc).join(`<b>${esc(p[0] === "_" ? a[0].toUpperCase() + a.slice(1) : a)}</b>`); sfx[ok ? "ok" : "no"](); note(ok, fill(p, a), why); say(`${ok ? "Є зачіпка!" : "Виступ обсипався, висимо."} ${cap(why)}`); go("cb-next", k + 1 < N ? "Лізти далі" : "Результат");
      };
      state().key = e => { const n = { ArrowLeft: 0, ArrowRight: 1, 1: 0, 2: 1 }[e.key], b = $$("[data-o]")[n]; if (b && !b.disabled) { e.preventDefault(); state().act(b); } };
      show(); focus("[data-o]");
    }
  });
})();
