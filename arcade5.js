/* Ігри до тем: п’ята сімка видів (потяг, радіохвиля, сейф, кран, смузі-бар, паспортний контроль, швидка допомога).
   Вікно гри, зірки й картки — в arcade.js, зміст — в arcade-data5.js. Правила ті самі: програти не можна,
   на сервер нічого не надсилаємо, зірки рахуємо за відповідями з першої спроби. */
(function () {
  "use strict";
  const { $, $$, stage, esc, shuffle, focus, sfx, count, note, end, state, add } = window.MGArc.kit;
  const say = h => { $(".arc-say").innerHTML = h; };
  const go = (cls, text) => { $(".arc-acts").innerHTML = `<button type="button" class="arc-go ${cls}">${text}</button>`; focus("." + cls); };
  const act = (cls, text) => { $(".arc-acts").innerHTML = `<button type="button" class="arc-go ${cls}">${text}</button>`; };
  const digits = sel => e => { const b = $$(sel)[+e.key - 1]; if (b && !b.disabled) { e.preventDefault(); state().act(b); } };
  const jolt = (e, c) => { e.classList.remove(c); void e.getBoundingClientRect(); e.classList.add(c); };
  const mark = s => esc(s).replace(/\{([^}]*)\}/g, "<u>$1</u>");
  const bare = s => s.replace(/[{}]/g, "");
  const cap = s => esc(s[0].toUpperCase() + s.slice(1)) + (/[.?!]$/.test(s) ? "" : ".");
  const tailp = '<p class="arc-say" aria-live="polite"></p><div class="arc-acts"></div>';

  /* ───── Потяг ───── */
  const NM = { "": "немає знака", ",": "кома", ":": "двокрапка", "—": "тире" };
  add("train", {
    n: "Потяг", how: "Торкайтеся зчеплень між вагонами, щоб поставити або зняти розділовий знак. Якщо знаки не потрібні, відправляйте одразу.",
    art: '<rect width="96" height="60" fill="#f6bd7f"/><path d="M0 48h96v12H0z" fill="#7a4a26"/><path d="M6 24h24v18H6zM36 24h24v18H36z" fill="#1f5f63"/><path d="M66 18h12v8h12v16H66z" fill="#c8362b"/><path d="M82 14h6v12h-6z" fill="#3a2212"/><g fill="#3a2212"><circle cx="13" cy="45" r="4"/><circle cx="24" cy="45" r="4"/><circle cx="43" cy="45" r="4"/><circle cx="54" cy="45" r="4"/><circle cx="73" cy="45" r="4"/><circle cx="85" cy="45" r="4"/></g><path d="M30 36h6M60 36h6" stroke="#3a2212" stroke-width="3"/>',
    css: `.arc.k-train { --bg0: #f6bd7f; --fg: #331b0b; --go: #331b0b; --gofg: #fff; --soft: rgb(255 255 255 / .5); }
.tn { display: grid; grid-template-columns: minmax(0, 1fr); overflow-x: clip; gap: 18px; width: 100%; max-width: 780px; margin: auto; } .tn-l { display: flex; flex-wrap: wrap; row-gap: 20px; padding: 4px 0; } .tn-l.off { animation: troff .9s .1s ease-in both; } .tn-u { display: flex; } .tn-w { position: relative; display: grid; place-items: center; min-height: 54px; padding: 6px 12px; margin-bottom: 9px; border-radius: 6px 6px 2px 2px; background: #1f5f63; color: #fff; font-weight: 700; font-size: 20px; }
.tn-w::after { content: ""; position: absolute; left: 8px; right: 8px; bottom: -9px; height: 12px; background: radial-gradient(circle, #331b0b 0 5px, transparent 6px) left/14px 12px no-repeat, radial-gradient(circle, #331b0b 0 5px, transparent 6px) right/14px 12px no-repeat; } .tn-w.eng { background: #c8362b; }
.tn-g { display: grid; place-items: center; width: 40px; min-height: 54px; margin-bottom: 9px; padding: 0; border: 0; background: linear-gradient(#331b0b, #331b0b) center 40px/100% 4px no-repeat; } .tn-g span { display: grid; place-items: center; width: 32px; height: 36px; border-radius: 8px; border: 2px dashed rgb(51 27 11 / .45); font: 800 24px/1 var(--f-poster); } .tn-g.on span { border: 0; background: #fff; } .tn-g:hover:not(:disabled) span { border-color: #331b0b; } .tn-g.no span { background: #ffd4cb; border: 3px solid #b3261b; } .tn-g.ok span { border: 0; background: #c9f0c4; }
@keyframes troff { 30% { transform: translateX(-10px); } 100% { transform: translateX(110vw); } } @media (max-width: 640px) { .tn-w { font-size: 17px; padding: 6px 9px; } .tn-g { width: 34px; } .tn-g span { width: 28px; } }`,
    run(g) {
      const L = shuffle(g.items), S = ["", ...g.sg]; let k = 0, W, T, P, miss, open;
      const label = i => `Зчеплення після «${W[i]}»: ${NM[P[i]]}`;
      const show = () => {
        W = []; T = []; miss = false; open = true; count(k + 1, L.length);
        for (const w of L[k][0].split(" ")) { if (S.includes(w)) { T[W.length - 1] = w; continue; } const z = w.slice(-1), hit = g.sg.includes(z); W.push(hit ? w.slice(0, -1) : w); T.push(hit ? z : ""); }
        P = T.map(() => "");
        stage().innerHTML = `<div class="tn"><p class="arc-q">${esc(g.q)}</p><div class="tn-l">${W.map((w, i) => `<span class="tn-u"><span class="tn-w${i === W.length - 1 ? " eng" : ""}">${esc(w)}</span>${i < W.length - 1 ? `<button type="button" class="tn-g" data-s="${i}" aria-label="${esc(label(i))}"><span></span></button>` : ""}</span>`).join("")}</div>${tailp}</div>`;
        act("tn-ok", "Відправити потяг");
      };
      state().act = b => {
        if (b.classList.contains("tn-next")) { k++; return k < L.length ? (show(), focus(".tn-g")) : end("<p>Усі потяги в дорозі. Начальник станції махає кашкетом.</p>"); }
        if (!open) return;
        if (b.dataset.s) { const i = +b.dataset.s; P[i] = S[(S.indexOf(P[i]) + 1) % S.length]; b.firstChild.textContent = P[i]; b.className = "tn-g" + (P[i] ? " on" : ""); b.setAttribute("aria-label", label(i)); sfx.pop(); return; }
        if (!b.classList.contains("tn-ok")) return;
        const bad = $$(".tn-g").filter((e, i) => P[i] !== T[i]);
        if (bad.length) { miss = true; sfx.no(); bad.forEach(e => e.classList.add("no")); say("Червоне світло! Перевірте позначені зчеплення."); focus(".tn-g.no"); return; }
        open = false; $$(".tn-g").forEach((e, i) => { e.disabled = true; if (T[i]) e.classList.add("ok"); }); sfx.ok(); jolt($(".tn-l"), "off");
        note(!miss, L[k][0], L[k][1]); say(`<b>${esc(L[k][0])}</b> ${cap(L[k][1])}`); go("tn-next", k + 1 < L.length ? "Наступний потяг" : "Результат");
      };
      show(); focus(".tn-g");
    }
  });

  /* ───── Радіохвиля ───── */
  add("radio", {
    n: "Радіохвиля", how: "Налаштуйте приймач на станцію, якій належить речення. Помилитеся — почуєте лише шипіння.",
    art: '<rect width="96" height="60" fill="#17453a"/><rect x="10" y="16" width="76" height="36" rx="6" fill="#f2e3c2"/><path d="M26 16L44 3" stroke="#f2e3c2" stroke-width="3"/><circle cx="28" cy="35" r="11" fill="#17453a"/><circle cx="28" cy="35" r="5" fill="#f2e3c2"/><rect x="46" y="23" width="33" height="13" rx="2" fill="#ffb238"/><path d="M50 23v6M56 23v4M62 23v6M68 23v4M74 23v6" stroke="#17453a" stroke-width="1.500"/><path d="M65 23v13" stroke="#c8362b" stroke-width="2.500"/><circle cx="53" cy="44" r="4" fill="#c8362b"/><circle cx="71" cy="44" r="4" fill="#17453a"/>',
    css: `.arc.k-radio { --bg0: #17453a; --go: #ffb238; --gofg: #2a1a00; }
.ra { display: grid; gap: 14px; width: 100%; max-width: 680px; margin: auto; } .ra-d { position: relative; height: 62px; border-radius: 8px; background: repeating-linear-gradient(90deg, rgb(42 26 0 / .75) 0 2px, transparent 2px 5%) top/100% 14px no-repeat, #ffb238; overflow: hidden; } .ra-d i { position: absolute; top: 0; bottom: 0; width: 4px; margin-left: -2px; background: #b3261b; transition: left .45s cubic-bezier(.3, 1.5, .6, 1); } .ra-d.hiss::after { content: ""; position: absolute; inset: 0; background: repeating-linear-gradient(74deg, rgb(42 26 0 / .5) 0 2px, transparent 2px 5px); animation: rahi .5s steps(5) both; }
.ra-c { background: #f2e3c2; color: #10281f; border-radius: 8px; padding: 22px 16px; text-align: center; font: 800 clamp(19px, 4.6vw, 26px)/1.35 var(--f-poster); } .ra-c u { text-decoration-thickness: 3px; text-underline-offset: 5px; } .ra-o { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 8px; } .ra-o button { min-height: 52px; padding: 7px 12px; border: 2px solid rgb(242 227 194 / .55); border-radius: 26px; background: none; color: #f2e3c2; font-weight: 700; } .ra-o button:hover:not(:disabled) { background: rgb(242 227 194 / .15); } .ra-o button:disabled { opacity: .4; } .ra-o button.no:disabled { text-decoration: line-through; } .ra-o button.ok:disabled { opacity: 1; background: #ffb238; border-color: #ffb238; color: #2a1a00; }
@keyframes rahi { from { opacity: 1; } 50% { transform: translateX(8px); } to { opacity: 0; } } @media (max-width: 640px) { .ra-o { grid-template-columns: 1fr 1fr; } .ra-o button { min-height: 50px; padding: 5px 8px; font-size: 15px !important; line-height: 1.2 !important; } }`,
    run(g) {
      const L = shuffle(g.items), n = g.st.length; let k = 0, miss, open;
      stage().innerHTML = `<div class="ra"><p class="arc-q">${esc(g.q)}</p><div class="ra-d" aria-hidden="true"><i style="left:3%"></i></div><p class="ra-c" aria-live="polite"></p><div class="ra-o">${g.st.map((x, i) => `<button type="button" data-o="${i}">${esc(x)}</button>`).join("")}</div>${tailp}</div>`;
      const show = () => { miss = false; open = true; count(k + 1, L.length); $(".ra-c").innerHTML = mark(L[k][0]); say(""); $(".arc-acts").innerHTML = ""; $$("[data-o]").forEach(b => { b.disabled = false; b.className = ""; }); };
      state().act = b => {
        if (b.classList.contains("ra-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end("<p>Ефір завершено. Слухачі просять повторити на біс.</p>"); }
        if (!b.dataset.o || !open) return; const i = +b.dataset.o, [t, o, why] = L[k]; $(".ra-d i").style.left = (i + .5) / n * 100 + "%";
        if (i !== o) { miss = true; b.disabled = true; b.classList.add("no"); sfx.no(); jolt($(".ra-d"), "hiss"); say("Ш-ш-ш… Не та хвиля. Крутіть далі."); return; }
        open = false; b.classList.add("ok"); $$("[data-o]").forEach(x => { x.disabled = true; }); sfx.ok(); note(!miss, `${bare(t)} — ${g.st[o]}`, why); say(`Чути чисто! ${cap(why)}`); go("ra-next", k + 1 < L.length ? "Наступний сигнал" : "Результат");
      };
      state().key = digits("[data-o]"); show(); focus("[data-o]");
    }
  });

  /* ───── Сейф ───── */
  add("safe", {
    n: "Сейф", how: "Відповідь на кожне запитання — цифра коду. Чотири цифри відчиняють сейф, а сейфів три.",
    art: '<rect width="96" height="60" fill="#38434f"/><rect x="22" y="5" width="52" height="48" rx="4" fill="#b7c3cc"/><rect x="28" y="11" width="40" height="36" rx="2" fill="#8596a3"/><circle cx="48" cy="29" r="12" fill="#e9eef1"/><circle cx="48" cy="29" r="4" fill="#38434f"/><path d="M48 17v5M48 36v5M36 29h5M55 29h5" stroke="#38434f" stroke-width="2.500"/><path d="M27 53h8v4h-8zM61 53h8v4h-8z" fill="#8596a3"/>',
    css: `.arc.k-safe { --bg0: #38434f; --go: #8df0c0; --gofg: #06251a; }
.sf { display: grid; gap: 15px; width: 100%; max-width: 620px; margin: auto; } .sf-d { justify-self: center; display: flex; gap: 9px; padding: 13px 16px; border-radius: 8px; background: #12181e; } .sf-d b { display: grid; place-items: center; width: 50px; height: 58px; border-radius: 4px; background: #1f2a33; color: #8df0c0; font: 800 30px/1 var(--f-poster); } .sf-d b.now { box-shadow: inset 0 -4px #8df0c0; } .sf-d.open { animation: sfop .6s; background: #8df0c0; }
.sf-c { background: #eef2f4; color: #161d23; border-radius: 6px; padding: 18px 16px; text-align: center; font-weight: 600; font-size: clamp(18px, 4.6vw, 23px); line-height: 1.45 !important; } .sf-o { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 8px; } .sf-o button { min-height: 62px; padding: 0; border: 0; border-bottom: 5px solid #7f909c; border-radius: 8px; background: #c6d1d8; color: #161d23; font: 800 25px/1 var(--f-poster) !important; } .sf-o button:hover:not(:disabled) { background: #dbe4e9; } .sf-o button:active { transform: translateY(3px); } .sf-o button:disabled { opacity: .4; } .sf-o button.ok:disabled { opacity: 1; background: #8df0c0; }
@keyframes sfop { 0% { transform: rotate(0); } 30% { transform: rotate(-3deg) scale(1.05); } 60% { transform: rotate(3deg) scale(1.08); } } @media (max-width: 640px) { .sf-o { grid-template-columns: repeat(4, minmax(0, 1fr)); } .sf-o button { min-height: 54px; } }`,
    run(g) {
      const L = shuffle(g.items); let k = 0, miss, open;
      stage().innerHTML = `<div class="sf"><div class="sf-d" aria-hidden="true"></div><p class="arc-q">${esc(g.q)}</p><p class="sf-c" aria-live="polite"></p><div class="sf-o">${[0, 1, 2, 3, 4, 5, 6].map(i => `<button type="button" data-o="${i}">${i}</button>`).join("")}</div>${tailp}</div>`;
      const code = () => { const z = k - k % 4; $(".sf-d").className = "sf-d"; $(".sf-d").innerHTML = [0, 1, 2, 3].map(i => `<b class="${z + i === k ? "now" : ""}">${z + i < k ? L[z + i][1] : ""}</b>`).join(""); };
      const show = () => { miss = false; open = true; count(k + 1, L.length); code(); $(".sf-c").textContent = L[k][0]; say(""); $(".arc-acts").innerHTML = ""; $$("[data-o]").forEach(b => { b.disabled = false; b.className = ""; }); };
      state().act = b => {
        if (b.classList.contains("sf-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end("<p>Усі три сейфи відчинено. Охорона просить навчити її рахувати.</p>"); }
        if (!b.dataset.o || !open) return; const i = +b.dataset.o, [t, o, why] = L[k];
        if (i !== o) { miss = true; b.disabled = true; sfx.no(); say(i < o ? "Замало. Порахуйте ще раз." : "Забагато. Порахуйте ще раз."); return; }
        open = false; b.classList.add("ok"); $$("[data-o]").forEach(x => { x.disabled = true; }); $(".sf-d .now").textContent = o; note(!miss, `${t} — ${o}`, why);
        const full = k % 4 === 3; if (full) jolt($(".sf-d"), "open"); sfx[full ? "win" : "ok"](); say(`${cap(why)}${full ? ` <b>Сейф відчинено!</b> Усередині ${esc(g.loot[(k - 3) / 4])}.` : ""}`); go("sf-next", k + 1 < L.length ? (full ? "Наступний сейф" : "Наступна цифра") : "Результат");
      };
      state().key = e => { const b = /^[0-6]$/.test(e.key) && $(`[data-o="${e.key}"]`); if (b && !b.disabled) { e.preventDefault(); state().act(b); } };
      show(); focus("[data-o]");
    }
  });

  /* ───── Кран ───── */
  const TOY = ["#ffd447", "#8fe3ff", "#c4a5ff", "#a8ec9b"];
  add("claw", {
    n: "Кран", how: "Прочитайте завдання й виберіть іграшку. Кран поїде саме до неї, а неправильну впустить.",
    art: '<rect width="96" height="60" fill="#ff86b3"/><path d="M0 7h96" stroke="#3b0b22" stroke-width="4"/><path d="M50 7v13" stroke="#3b0b22" stroke-width="3"/><path d="M50 20l-9 6 3 8M50 20l9 6-3 8" stroke="#3b0b22" stroke-width="3.500" fill="none"/><circle cx="50" cy="38" r="8" fill="#ffd447"/><circle cx="20" cy="50" r="11" fill="#8fe3ff"/><circle cx="76" cy="50" r="11" fill="#c4a5ff"/><circle cx="48" cy="56" r="10" fill="#a8ec9b"/><g fill="#3b0b22"><circle cx="47" cy="37" r="1.500"/><circle cx="53" cy="37" r="1.500"/><circle cx="16" cy="48" r="1.500"/><circle cx="24" cy="48" r="1.500"/><circle cx="72" cy="48" r="1.500"/><circle cx="80" cy="48" r="1.500"/></g>',
    css: `.arc.k-claw { --bg0: #ff86b3; --fg: #2e0719; --go: #2e0719; --gofg: #fff; --soft: rgb(255 255 255 / .5); }
.cw { display: grid; gap: 12px; width: 100%; max-width: 720px; margin: auto; } .cw-q { text-align: center; font: 800 clamp(19px, 4.6vw, 25px)/1.3 var(--f-poster); } .cw-b { position: relative; padding: 104px 14px 14px; border: 5px solid #2e0719; border-radius: 14px; background: linear-gradient(#2e0719, #2e0719) 0 18px/100% 5px no-repeat, #ffe3ee; overflow: hidden; }
.cw-h { position: absolute; z-index: 1; top: 18px; left: 50%; width: 60px; margin-left: -30px; transition: left .4s; pointer-events: none; } .cw-h svg { display: block; width: 60px; } .cw-h.dip { animation: cldip .7s .3s; } .cw-o { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.cw-o button { position: relative; min-height: 92px; padding: 32px 10px 12px; border: 0; border-radius: 26px 26px 12px 12px; background: radial-gradient(circle at 50% 50%, #2e0719 0 3.500px, transparent 4.500px) calc(50% - 13px) 11px/10px 10px no-repeat, radial-gradient(circle at 50% 50%, #2e0719 0 3.500px, transparent 4.500px) calc(50% + 13px) 11px/10px 10px no-repeat, var(--c); color: #2e0719; font-weight: 700; font-size: 18px !important; line-height: 1.25 !important; } .cw-o button:hover:not(:disabled) { transform: translateY(-3px); } .cw-o button:disabled { opacity: .4; } .cw-o button.no { text-decoration: line-through; animation: clno .5s .5s; } .cw-o button.ok:disabled { opacity: 1; animation: clup .9s .45s both; }
@keyframes cldip { 45% { transform: translateY(46px); } } @keyframes clno { 40% { translate: 0 -16px; } 70% { translate: 0 5px; } } @keyframes clup { 50% { translate: 0 -34px; } 100% { translate: 0 0; box-shadow: 0 0 0 5px #1f7a3d; } } @media (max-width: 640px) { .cw-b { padding: 92px 9px 9px; } .cw-o { gap: 9px; } .cw-o button { font-size: 16px !important; padding: 30px 6px 10px; } }`,
    run(g) {
      const L = shuffle(g.items); let k = 0, miss, open;
      stage().innerHTML = `<div class="cw"><p class="cw-q" aria-live="polite"></p><div class="cw-b"><div class="cw-h" aria-hidden="true"><svg viewBox="0 0 60 62"><path d="M30 0v26" stroke="#2e0719" stroke-width="5"/><path d="M30 26L12 38l5 18M30 26l18 12-5 18" stroke="#2e0719" stroke-width="6" fill="none"/></svg></div><div class="cw-o"></div></div>${tailp}</div>`;
      const show = () => {
        miss = false; open = true; count(k + 1, L.length); $(".cw-q").textContent = L[k][0]; $(".cw-h").style.left = "50%"; say(""); $(".arc-acts").innerHTML = "";
        $(".cw-o").innerHTML = shuffle(L[k][1].map((x, i) => [x, i])).map(([x, i], n) => `<button type="button" data-o="${i ? 0 : 1}" style="--c:${TOY[(n + k) % 4]}">${esc(x)}</button>`).join("");
      };
      state().act = b => {
        if (b.classList.contains("cw-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end(`<p>Іграшок у вашому кошику: ${L.length}. Автомат порожній і трохи ображений.</p>`); }
        if (!b.dataset.o || !open) return; const h = $(".cw-h"); h.style.left = b.offsetLeft + b.offsetWidth / 2 + "px"; jolt(h, "dip");
        if (b.dataset.o === "0") { miss = true; b.disabled = true; b.classList.add("no"); sfx.no(); say("Вислизнула! Спробуйте іншу."); return; }
        open = false; b.classList.add("ok"); $$("[data-o]").forEach(x => { x.disabled = true; }); sfx.ok(); const [q, o, why] = L[k]; note(!miss, `${q} ${o[0]}`, why); say(`Є! ${cap(why)}`); go("cw-next", k + 1 < L.length ? "Наступна іграшка" : "Результат");
      };
      state().key = digits("[data-o]"); show(); focus("[data-o]");
    }
  });

  /* ───── Смузі-бар ───── */
  const JU = ["#ff7d6b", "#ffc145", "#9ad14b", "#b67be0"];
  add("mix", {
    n: "Смузі-бар", how: "Покладіть у блендер лише ті складники, яких просить замовлення, і змішайте. Зайве можна витягти повторним дотиком.",
    art: '<rect width="96" height="60" fill="#c5f0da"/><path d="M34 10h28l-4 42H38z" fill="#fff"/><path d="M35.300 24h25.400l-1 9H36.200z" fill="#ff7d6b"/><path d="M36.200 33h23.500l-.9 9H37z" fill="#ffc145"/><path d="M37 42h21.800l-1 10H38z" fill="#9ad14b"/><path d="M52 24L60 2" stroke="#0d3b2e" stroke-width="3"/><circle cx="16" cy="42" r="8" fill="#ff7d6b"/><circle cx="80" cy="42" r="8" fill="#b67be0"/>',
    css: `.arc.k-mix { --bg0: #c5f0da; --fg: #0a3327; --go: #0a3327; --gofg: #fff; --soft: rgb(255 255 255 / .6); }
.mx { display: grid; grid-template-columns: 170px minmax(0, 1fr); gap: 28px; align-items: center; width: 100%; max-width: 800px; margin: auto; } .mx-j { position: relative; display: flex; flex-direction: column-reverse; height: 270px; overflow: hidden; background: #fff; clip-path: polygon(0 0, 100% 0, 86% 100%, 14% 100%); } .mx-j i { flex: none; height: 58px; background: var(--c); animation: mxin .3s; } .mx-j.whirl i { animation: mxwh .6s; }
.mx-b { display: grid; gap: 13px; } .mx-r { background: #fff; border-left: 0; padding: 16px; text-align: center; font: 800 clamp(18px, 4.4vw, 23px)/1.35 var(--f-poster); } .mx-o { display: flex; flex-wrap: wrap; justify-content: center; gap: 9px; } .mx-o button { min-height: 50px; padding: 8px 17px; border: 2px solid #0a3327; border-radius: 25px; background: #f1fcf6; font-weight: 700; } .mx-o button[aria-pressed="true"] { background: #0a3327; color: #fff; } .mx-o button.no { border-color: #b3261b; background: #ffd9d2; color: #6b130b; } .mx-o button:disabled:not([aria-pressed="true"]) { opacity: .4; }
@keyframes mxin { from { transform: translateY(-120px); } } @keyframes mxwh { 25% { transform: translateX(-14px) skewX(12deg); } 75% { transform: translateX(14px) skewX(-12deg); } } @media (max-width: 640px) { .mx { grid-template-columns: minmax(0, 1fr); gap: 14px; } .mx-j { width: 128px; height: 150px; justify-self: center; } .mx-j i { height: 34px; } .mx-o button { padding: 7px 13px; } }`,
    run(g) {
      const L = shuffle(g.items); let k = 0, C, P, miss, open;
      const jar = () => { $(".mx-j").innerHTML = P.map((_, i) => `<i style="--c:${JU[i % 4]}"></i>`).join(""); };
      const show = () => {
        const [o, y, n] = L[k]; C = shuffle([...y.map(x => [x, 1]), ...n.map(x => [x, 0])]); P = []; miss = false; open = true; count(k + 1, L.length);
        stage().innerHTML = `<div class="mx"><div class="mx-j" aria-hidden="true"></div><div class="mx-b"><p class="arc-q">${esc(g.q)}</p><p class="mx-r">${esc(o)}</p><div class="mx-o">${C.map((c, i) => `<button type="button" data-o="${i}" aria-pressed="false">${esc(c[0])}</button>`).join("")}</div>${tailp}</div></div>`; act("mx-ok", "Змішати");
      };
      state().act = b => {
        if (b.classList.contains("mx-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end("<p>Черга задоволена, блендер просить відпустку.</p>"); }
        if (!open) return;
        if (b.dataset.o) { const i = +b.dataset.o, on = P.includes(i); P = on ? P.filter(x => x !== i) : [...P, i]; b.setAttribute("aria-pressed", String(!on)); b.classList.remove("no"); sfx.pop(); jar(); return; }
        if (!b.classList.contains("mx-ok")) return; const [, y, , res, why] = L[k], extra = P.filter(i => !C[i][1]), less = y.length - (P.length - extra.length);
        if (extra.length || less) { if (!P.length) return say("Блендер порожній. Додайте складники."); miss = true; sfx.no(); extra.forEach(i => $(`[data-o="${i}"]`).classList.add("no")); say(extra.length ? "Фу, дивний присмак! Витягніть позначене червоним." : `Бракує складників: ${less}.`); return; }
        open = false; $$("[data-o]").forEach(x => { x.disabled = true; }); sfx.ok(); jolt($(".mx-j"), "whirl"); note(!miss, res, why); say(`<b>${esc(res)}</b> ${cap(why)}`); go("mx-next", k + 1 < L.length ? "Наступне замовлення" : "Результат");
      };
      state().key = digits("[data-o]"); show(); focus("[data-o]");
    }
  });

  /* ───── Паспортний контроль ───── */
  add("pass", {
    n: "Паспортний контроль", how: "Заповніть усі графи паспорта й поставте печатку. Неправильні графи прикордонник підсвітить.",
    art: '<rect width="96" height="60" fill="#23488c"/><rect x="12" y="8" width="44" height="46" rx="3" fill="#f7f3e6"/><rect x="17" y="14" width="14" height="17" fill="#8fb0e8"/><circle cx="24" cy="20" r="4" fill="#23488c"/><path d="M18 31q6-9 12 0z" fill="#23488c"/><path d="M35 17h16M35 24h16M17 38h34M17 45h22" stroke="#a9a38c" stroke-width="2.500"/><g transform="rotate(-14 68 34)"><rect x="50" y="24" width="38" height="19" rx="3" fill="none" stroke="#ff6a5a" stroke-width="3"/><path d="M57 34l5 5 11-11" stroke="#ff6a5a" stroke-width="3.500" fill="none"/></g>',
    css: `.arc.k-pass { --bg0: #23488c; --go: #ffcf4a; --gofg: #241900; }
.ps { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; width: 100%; max-width: 640px; margin: auto; } .ps-p { position: relative; overflow: hidden; display: grid; gap: 14px; padding: 20px; border-radius: 8px; background: #f7f3e6; color: #1c2233; } .ps-t { padding-bottom: 14px; border-bottom: 2px dashed #b9b196; text-align: center; font: 800 clamp(19px, 4.8vw, 26px)/1.35 var(--f-poster); } .ps-t u { text-decoration-thickness: 3px; text-underline-offset: 5px; }
.ps-f { display: grid; gap: 6px; } .ps-f > b { font-size: 16px; } .ps-f div { display: flex; flex-wrap: wrap; gap: 7px; } .ps-f button { min-height: 46px; padding: 6px 14px; border: 2px solid #8d8770; border-radius: 6px; background: #fff; color: #1c2233; font-weight: 600; font-size: 16px !important; } .ps-f button[aria-pressed="true"] { background: #23488c; border-color: #23488c; color: #fff; } .ps-f.no button[aria-pressed="true"] { background: #ffd9d2; border-color: #b3261b; color: #6b130b; } .ps-f.no > b::after { content: " — перевірте"; color: #b3261b; } .ps-f button:disabled:not([aria-pressed="true"]) { opacity: .4; }
.ps-s { position: absolute; right: 14px; bottom: 16px; padding: 6px 14px; border: 4px solid #1b7a43; border-radius: 6px; color: #1b7a43; background: rgb(247 243 230 / .85); font: 800 21px/1.1 var(--f-poster); transform: rotate(-9deg); animation: psst .3s; pointer-events: none; }
@keyframes psst { from { transform: rotate(-9deg) scale(2.600); opacity: 0; } } @media (max-width: 640px) { .ps-p { padding: 14px 12px; } .ps-f button { padding: 5px 10px; font-size: 15px !important; } }`,
    run(g) {
      const L = shuffle(g.items), F = g.fields.map(([n, o]) => [n, shuffle(o.map((x, i) => [x, i]))]); let k = 0, P, miss, open;
      const show = () => {
        P = F.map(() => -1); miss = false; open = true; count(k + 1, L.length);
        stage().innerHTML = `<div class="ps"><p class="arc-q">${esc(g.q)}</p><div class="ps-p"><p class="ps-t">${mark(L[k][0])}</p>${F.map(([n, o], f) => `<div class="ps-f" role="group" aria-label="${esc(n)}" data-f="${f}"><b>${esc(n)}</b><div>${o.map(([x, i]) => `<button type="button" data-s="${f}" data-o="${i}" aria-pressed="false">${esc(x)}</button>`).join("")}</div></div>`).join("")}</div>${tailp}</div>`; act("ps-ok", "Поставити печатку");
      };
      state().act = b => {
        if (b.classList.contains("ps-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end("<p>Зміну закінчено. Жодне речення не проскочило з чужим паспортом.</p>"); }
        if (!open) return;
        if (b.dataset.o) { const f = +b.dataset.s; P[f] = +b.dataset.o; $$(`[data-s="${f}"]`).forEach(x => x.setAttribute("aria-pressed", String(x === b))); $(`[data-f="${f}"]`).classList.remove("no"); sfx.pop(); return; }
        if (!b.classList.contains("ps-ok")) return; if (P.includes(-1)) return say("Заповніть усі графи."); const [t, a, why] = L[k], bad = F.map((_, f) => f).filter(f => P[f] !== a[f]);
        if (bad.length) { miss = true; sfx.no(); bad.forEach(f => $(`[data-f="${f}"]`).classList.add("no")); say("Печатку відхилено. Виправте позначені графи."); return; }
        open = false; $$("[data-o]").forEach(x => { x.disabled = true; }); sfx.ok(); $(".ps-p").insertAdjacentHTML("beforeend", '<span class="ps-s" aria-hidden="true">Перевірено</span>'); note(!miss, bare(t), why); say(cap(why)); go("ps-next", k + 1 < L.length ? "Наступний паспорт" : "Результат");
      };
      show(); focus("[data-o]");
    }
  });

  /* ───── Швидка допомога ───── */
  add("doc", {
    n: "Швидка допомога", how: "Спершу поставте діагноз реченню, а потім виберіть лікування. Здорові речення відпускайте додому.",
    art: '<rect width="96" height="60" fill="#dff3f7"/><path d="M8 18h50v28H8z" fill="#fff"/><path d="M58 26h15l13 11v9H58z" fill="#fff"/><path d="M63 30h9l8 7H63z" fill="#5bb7cc"/><path d="M8 38h78v4H8z" fill="#e0322b"/><path d="M29 22h7v5h5v6h-5v5h-7v-5h-5v-6h5z" fill="#e0322b"/><circle cx="24" cy="47" r="6" fill="#0d3340"/><circle cx="70" cy="47" r="6" fill="#0d3340"/><path d="M40 12h9v6h-9z" fill="#2f7bff"/>',
    css: `.arc.k-doc { --bg0: #dff3f7; --fg: #0b2d38; --go: #c7261f; --gofg: #fff; --soft: rgb(255 255 255 / .7); }
.dc { display: grid; gap: 13px; width: 100%; max-width: 660px; margin: auto; } .dc-m { height: 62px; border-radius: 8px; background: #0b2d38; overflow: hidden; } .dc-m svg { display: block; width: 100%; height: 100%; fill: none; stroke: #ff8b7f; stroke-width: 3; stroke-dasharray: 900; } .dc-m.beat svg { animation: dcb 1.200s linear; } .dc-m.well svg { stroke: #7df0a8; }
.dc-c { background: #fff; border-radius: 8px; padding: 20px 16px; text-align: center; font: 800 clamp(19px, 4.6vw, 25px)/1.4 var(--f-poster); } .dc-h { text-align: center; font-weight: 700; } .dc-o { display: grid; gap: 8px; } .dc-o button { min-height: 52px; padding: 8px 14px; border: 2px solid #0b2d38; border-radius: 10px; background: #fff; font-weight: 700; font-size: 17px !important; line-height: 1.3 !important; } .dc-o button:hover:not(:disabled) { background: #eefbff; } .dc-o button:disabled { opacity: .5; text-decoration: line-through; }
@keyframes dcb { from { stroke-dashoffset: 900; } to { stroke-dashoffset: 0; } }`,
    run(g) {
      const L = shuffle(g.items); let k = 0, miss, step;
      const opts = o => { $(".dc-o").innerHTML = o.map(([x, r]) => `<button type="button" data-o="${r ? 1 : 0}">${esc(x)}</button>`).join(""); focus("[data-o]"); };
      const show = () => {
        miss = false; step = 0; count(k + 1, L.length);
        stage().innerHTML = `<div class="dc"><p class="arc-q">${esc(g.q)}</p><div class="dc-m" aria-hidden="true"><svg viewBox="0 0 600 62" preserveAspectRatio="none"><path d="M0 34h90l12-22 16 42 12-20h110l12-22 16 42 12-20h110l12-22 16 42 12-20h170"/></svg></div><p class="dc-c" aria-live="polite">${esc(L[k][0])}</p><p class="dc-h">Діагноз</p><div class="dc-o"></div>${tailp}</div>`;
        jolt($(".dc-m"), "beat"); opts(g.dx.map((x, i) => [x, i === L[k][1]]));
      };
      const heal = () => {
        const [t, d, fix, why] = L[k], r = fix ? fix[0] : t; step = 2; $(".dc-o").innerHTML = ""; $(".dc-h").textContent = fix ? "Одужання" : "Здорове речення"; $(".dc-c").textContent = r; $(".dc-m").classList.add("well"); jolt($(".dc-m"), "beat"); sfx.ok();
        note(!miss, r, fix ? `${g.dx[d]}: ${why}` : why); say(cap(why)); go("dc-next", k + 1 < L.length ? "Наступний виклик" : "Результат");
      };
      state().act = b => {
        if (b.classList.contains("dc-next")) { k++; return k < L.length ? show() : end("<p>Чергування завершено. Усі речення дихають рівно.</p>"); }
        if (!b.dataset.o || step > 1) return;
        if (b.dataset.o === "0") { miss = true; b.disabled = true; sfx.no(); say(step ? "Від таких ліків стало гірше." : "Симптоми не збігаються. Огляньте речення ще раз."); return; }
        if (step || !L[k][2]) return heal();
        step = 1; sfx.pop(); say("Діагноз правильний."); $(".dc-h").textContent = "Лікування"; opts(shuffle(L[k][2].map((x, i) => [x, !i])));
      };
      state().key = digits("[data-o]"); show(); focus("[data-o]");
    }
  });
})();
