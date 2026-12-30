/* Ігри до тем: третя десятка видів (гірлянда, суд, сортувальня, двобій, пам’ять, «Хто я?», ножиці).
   Вікно гри, зірки й картки — в arcade.js, зміст — в arcade-data3.js. Правила ті самі: програти не можна,
   на сервер нічого не надсилаємо, зірки рахуємо за відповідями з першої спроби. */
(function () {
  "use strict";
  const { $, $$, stage, esc, shuffle, calm, later, focus, sfx, count, note, end, state, add } = window.MGArc.kit;
  const say = h => { $(".arc-say").innerHTML = h; };
  const go = (cls, text) => { $(".arc-acts").innerHTML = `<button type="button" class="arc-go ${cls}">${text}</button>`; focus("." + cls); };
  /* «пів_острів» → три написання, «не~правда» → два, «у/в» → як є */
  const forms = s => s.includes("/") ? s.split("/") : s.includes("_") ? ["", "-", " "].map(x => s.replace("_", x)) : ["", " "].map(x => s.replace("~", x));
  const raw = s => s.includes("/") ? s : s.includes("~") ? s.replace(/(не|ні)~/i, "($1)") : s.replace("_", "(?)");
  const digits = sel => e => { const b = $$(sel)[+e.key - 1]; if (b && !b.disabled) { e.preventDefault(); state().act(b); } };
  const jolt = (e, c) => { e.classList.remove(c); void e.getBoundingClientRect(); e.classList.add(c); };

  /* ───── Гірлянда ───── */
  add("lamp", {
    n: "Гірлянда", how: "Торкайтеся слів у тексті, щоб змінити написання, а потім увімкніть світло. Лампочка горить лише над правильним словом.",
    art: '<rect width="96" height="60" fill="#13294b"/><path d="M0 12q24 22 48 12t48 0" stroke="#0a1730" stroke-width="3" fill="none"/>' + [[14, 22, "#ffd23f"], [34, 28, "#ff6f91"], [54, 24, "#7fe0a0"], [76, 18, "#33507f"]].map(([x, y, c]) => `<path d="M${x - 3} ${y}h6v5h-6z" fill="#0a1730"/><circle cx="${x}" cy="${y + 12}" r="8" fill="${c}"/>`).join(""),
    css: `.arc.k-lamp { --bg0: #13294b; --go: #ffd23f; --gofg: #13294b; }
.lm { display: grid; gap: 14px; width: 100%; max-width: 720px; margin: auto; } .lm-row { display: flex; justify-content: space-around; border-top: 4px solid #0a1730; } .lm-b { overflow: visible; width: 44px; height: 62px; transform-origin: 50% 0; } .lm-b:nth-child(even) { margin-top: 10px; } .lm-b path { fill: #0a1730; } .lm-b circle { fill: #33507f; } .lm-b.on circle { fill: var(--c); filter: drop-shadow(0 0 9px var(--c)); } .lm-b.bad { animation: lmbad .5s; }
.lm-s { background: #f4f0e4; color: #1b2438; padding: 22px 26px 26px; border-radius: 6px; } .lm-s h2 { font: 800 22px/1.2 var(--f-poster); margin-bottom: 8px; } .lm-s p { font-size: 20px; line-height: 2.25; }
.lm-w { min-height: 38px; padding: 2px 10px !important; border: 2px solid #8b93a8; border-radius: 8px; background: #fff; color: #1b2438; font-weight: 700; line-height: 1.35; text-align: center; white-space: pre-wrap; } .lm-w.set { border-color: #2559b8; background: #e3ecff; } .lm-w.bad { border-color: #b3261e; background: #fde4e1; } .lm-w.ok:disabled { border-color: transparent; background: #cfeed8; color: #0f4a26; opacity: 1; }
@keyframes lmbad { 20%, 60% { transform: rotate(9deg); } 40%, 80% { transform: rotate(-9deg); } } @media (max-width: 640px) { .lm-s { padding: 16px 14px 18px; } .lm-s p { font-size: 18px; line-height: 2.6; } .lm-b { width: 38px; } }`,
    run(g) {
      const HUE = ["#ffd23f", "#ff6f91", "#7fe0a0", "#7cc7ff", "#ffa14a", "#d7a3ff"]; let k = 0, W;
      const show = () => {
        W = []; count(k + 1, g.docs.length); const [name, text] = g.docs[k];
        const html = text.split(/(\{[^}]*\})/).map(x => {
          if (x[0] !== "{") return esc(x);
          const [w, a, why] = x.slice(1, -1).split("|"); W.push({ w, F: forms(w), a: +a, why, at: -1, miss: false });
          return `<button type="button" class="lm-w" data-w="${W.length - 1}">${esc(raw(w))}</button>`;
        }).join("");
        stage().innerHTML = `<div class="lm"><div class="lm-row" aria-hidden="true">${W.map((_, i) => `<svg class="lm-b" style="--c:${HUE[i % 6]}" viewBox="0 0 44 62"><path d="M16 0h12v16H16z"/><circle cx="22" cy="32" r="17"/></svg>`).join("")}</div><p class="arc-q">${esc(g.q)}</p>
          <div class="lm-s"><h2>${esc(name)}</h2><p>${html}</p></div><p class="arc-say" aria-live="polite"></p><div class="arc-acts"><button type="button" class="arc-go lm-on" disabled>Увімкнути світло</button></div></div>`;
      };
      state().act = b => {
        if (b.classList.contains("lm-next")) { k++; return k < g.docs.length ? (show(), focus(".lm-w")) : end("<p>Гірлянда сяє так, що сусіди вдягли темні окуляри.</p>"); }
        if (b.dataset.w) {
          const x = W[+b.dataset.w]; x.at = (x.at + 1) % x.F.length; b.textContent = x.F[x.at]; b.className = "lm-w set"; sfx.pop();
          $(".lm-on").disabled = W.some(y => y.at < 0); return;
        }
        if (!b.classList.contains("lm-on")) return;
        const bad = [];
        W.forEach((x, i) => {
          if (x.done) return; const e = $(`[data-w="${i}"]`), l = $$(".lm-b")[i];
          if (x.at === x.a) { x.done = true; note(!x.miss, x.F[x.a], x.why); e.className = "lm-w ok"; e.disabled = true; l.classList.add("on"); }
          else { x.miss = true; bad.push(x); e.className = "lm-w bad"; jolt(l, "bad"); }
        });
        if (bad.length) { sfx.no(); say(`Не горить лампочок: <b>${bad.length}</b>. Підказка до першої: ${esc(bad[0].why)}.`); focus(".lm-w.bad"); }
        else { sfx.ok(); say("Усе сяє!"); go("lm-next", k + 1 < g.docs.length ? "Наступний текст" : "Результат"); }
      };
      show(); focus(".lm-w");
    }
  });

  /* ───── Суд ───── */
  add("court", {
    n: "Суд над словами", how: "Спершу оберіть законне написання, а потім статтю, яка його доводить. Помилковий вирок можна оскаржити.",
    art: '<rect width="96" height="60" fill="#5a2a1c"/><path d="M12 50h40v6H12z" fill="#e9c46a"/><g transform="rotate(-28 56 28)"><rect x="34" y="14" width="30" height="20" rx="3" fill="#e9c46a"/><rect x="30" y="11" width="6" height="26" rx="2" fill="#fff3cf"/><rect x="62" y="11" width="6" height="26" rx="2" fill="#fff3cf"/><rect x="66" y="21" width="28" height="6" fill="#c08a3e"/></g>',
    css: `.arc.k-court { --bg0: #5a2a1c; --go: #e9c46a; --gofg: #35150b; }
.ct { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; width: 100%; max-width: 660px; margin: auto; } .ct-h { position: relative; background: #f8efdb; color: #35150b; padding: 20px 104px 22px 22px; border-bottom: 10px solid #35150b; } .ct-h small { display: block; font-size: 15px; } .ct-h b { display: block; margin-top: 4px; font: 800 clamp(23px, 5vw, 32px)/1.2 var(--f-poster); white-space: pre-wrap; }
.ct-g { position: absolute; right: 12px; top: 14px; width: 82px; height: 74px; transform-origin: 90% 90%; } .ct-g.hit { animation: cthit .45s; }
.ct-o { display: grid; gap: 9px; } .ct-o button { min-height: 52px; padding: 9px 14px; border: 0; border-radius: 4px; background: #fff; color: #35150b; font-size: 18px; font-weight: 700; text-align: left; white-space: pre-wrap; } .ct-o button:disabled { background: rgb(255 255 255 / .18); color: #fff; text-decoration: line-through; } .ct-o button.ok:disabled { background: #a9dfb4; color: #103a1c; text-decoration: none; } .ct-o i { font-style: normal; font-weight: 400; margin-right: 6px; }
@media (max-width: 640px) { .ct-h { padding: 16px 74px 18px 14px; } .ct-h b { font-size: 20px; } .ct-g { width: 60px; height: 54px; right: 8px; } }
@keyframes cthit { 35% { transform: rotate(24deg); } 60% { transform: rotate(-16deg); } }`,
    run(g) {
      const L = shuffle(g.items); let k = 0, miss, step;
      const show = () => {
        miss = false; step = 0; count(k + 1, L.length); const F = forms(L[k][0]);
        stage().innerHTML = `<div class="ct"><div class="ct-h"><small>Справа № ${k + 1}</small><b>${esc(raw(L[k][0])).replace(/\)/, ")<wbr>")}</b><svg class="ct-g" viewBox="0 0 82 74" aria-hidden="true"><path d="M4 64h40v8H4z" fill="#35150b"/><g transform="rotate(-28 40 34)"><rect x="12" y="16" width="34" height="24" rx="3" fill="#a8622f"/><rect x="8" y="12" width="7" height="32" rx="2" fill="#35150b"/><rect x="43" y="12" width="7" height="32" rx="2" fill="#35150b"/><rect x="50" y="25" width="34" height="7" fill="#a8622f"/></g></svg></div>
          <p class="arc-q">${esc(g.q)}</p><div class="ct-o">${F.map((x, i) => `<button type="button" data-o="${i}">${esc(x)}</button>`).join("")}</div><p class="arc-say" aria-live="polite"></p><div class="arc-acts"></div></div>`;
      };
      state().act = b => {
        if (b.classList.contains("ct-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end("<p>Засідання закрито. Слова розходяться по реченнях.</p>"); }
        if (!b.dataset.o) return;
        const [w, a, law, why] = L[k];
        if (+b.dataset.o !== (step ? law : a)) { miss = true; b.disabled = true; sfx.no(); say(step ? "Ця стаття про інше. Перечитайте справу." : "Вирок скасовано. Спробуйте інше написання."); return; }
        jolt($(".ct-g"), "hit");
        if (!step) {
          step = 1; sfx.pop(); $(".ct-h b").textContent = forms(w)[a]; $(".arc-q").textContent = "За якою статтею?"; say("");
          $(".ct-o").innerHTML = g.laws.map((x, i) => `<button type="button" data-o="${i}"><i>Стаття ${i + 1}.</i>${esc(x)}</button>`).join(""); focus("[data-o]"); return;
        }
        $$("[data-o]").forEach(x => { x.disabled = true; }); b.classList.add("ok"); sfx.ok(); note(!miss, forms(w)[a], why);
        say(`<b>${esc(forms(w)[a])}</b>: ${esc(why)}`); go("ct-next", k + 1 < L.length ? "Наступна справа" : "Закрити засідання");
      };
      state().key = digits("[data-o]"); show(); focus("[data-o]");
    }
  });

  /* ───── Сортувальня ───── */
  add("sort", {
    n: "Сортувальня", how: "Коробка їде стрічкою. Торкніться полиці, на яку її треба поставити, або натисніть її номер на клавіатурі.",
    art: '<rect width="96" height="60" fill="#f2b632"/><rect y="40" width="96" height="10" fill="#2f2a1d"/><path d="M4 45h88" stroke="#8d8055" stroke-width="3" stroke-dasharray="7 6"/><rect x="14" y="18" width="26" height="22" fill="#a8672e"/><path d="M24 18h6v10h-6z" fill="#e8d3a8"/><rect x="56" y="22" width="22" height="18" fill="#7f4a1d"/><path d="M64 22h6v8h-6z" fill="#e8d3a8"/>',
    css: `.arc.k-sort { --bg0: #f2b632; --fg: #2b2410; --go: #2b2410; --gofg: #fff; --soft: rgb(255 255 255 / .5); }
.so { display: grid; gap: 14px; width: 100%; max-width: 720px; margin: auto; } .so-belt { position: relative; height: 156px; overflow: hidden; } .so-belt::after { content: ""; position: absolute; inset: auto 0 0; height: 26px; border-radius: 13px; background: repeating-linear-gradient(90deg, #2f2a1d 0 26px, #4a4330 26px 52px); }
.so-box { position: absolute; left: 50%; bottom: 26px; min-width: 190px; max-width: 94%; padding: 32px 18px 18px; background: #a8672e; color: #fff; text-align: center; font: 800 clamp(21px, 5vw, 28px)/1.2 var(--f-poster); translate: -50% 0; animation: soin .45s ease-out; } .so-box::before { content: ""; position: absolute; left: 50%; top: 0; width: 34px; height: 22px; margin-left: -17px; background: #e8d3a8; } .so-box u { text-decoration: none; display: inline-block; width: 1em; border-bottom: 3px solid; }
.so-box.bad { background: #8e2a1f; }
.so-bins { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; } .so-bins button { min-height: 84px; padding: 10px; border: 0; border-bottom: 9px solid #6f4d08; background: #fff8e2; color: #2b2410; font-weight: 700; font-size: 17px; } .so-bins small { display: block; font-size: 15px; font-weight: 400; } .so-bins button.ok, .so-bins button.ok:disabled { background: #bfe6c5; opacity: 1; } .so-bins button:disabled { opacity: .55; } .so .arc-say { min-height: 3em; }
.so.few .so-bins button { font-size: 34px; } @keyframes soin { from { transform: translateX(-90vw); } } @media (max-width: 640px) { .so-bins { grid-template-columns: 1fr 1fr; } .so-bins button { min-height: 74px; font-size: 15px !important; padding: 8px 6px; } .so.few .so-bins button { font-size: 30px !important; } }`,
    run(g) {
      const L = shuffle(g.items), N = g.bins.map(() => 0); let k = 0, busy;
      const label = s => esc(/^(не|ні)_/.test(s) ? s.replace(/^(не|ні)_/, "($1) ") : s).replace(" _ ", " <u></u> ").replace("_", "(?)");
      stage().innerHTML = `<div class="so${g.bins[0].length < 2 ? " few" : ""}"><p class="arc-q">${esc(g.q)}</p><div class="so-belt"></div><div class="so-bins">${g.bins.map((x, i) => `<button type="button" data-o="${i}">${esc(x)}<small>коробок: 0</small></button>`).join("")}</div><p class="arc-say" aria-live="polite"></p><div class="arc-acts"></div></div>`;
      const show = () => { busy = false; count(k + 1, L.length); $(".so-belt").innerHTML = `<div class="so-box">${label(L[k][0])}</div>`; $$("[data-o]").forEach(b => { b.disabled = false; b.classList.remove("ok"); }); $(".arc-acts").innerHTML = ""; };
      const next = () => { k++; if (k < L.length) show(); else end("<p>Склад розібрано. Начальник зміни саме допив чай.</p>"); };
      state().act = b => {
        if (b.classList.contains("so-next")) { next(); if (k < L.length) focus("[data-o]"); return; }
        if (!b.dataset.o || busy) return; busy = true;
        const [w, a, why] = L[k], ok = +b.dataset.o === a, t = $$("[data-o]")[a], full = g.bins[a].length < 2 ? w.replace("_", g.bins[a]) : w.replace("_", "…");
        note(ok, full, why); t.querySelector("small").textContent = "коробок: " + ++N[a]; t.classList.add("ok");
        const text = g.bins[a].length < 2 ? `<b>${esc(full)}</b>: ${esc(why)}` : esc(why);
        if (ok) { sfx.ok(); say("Так! " + text); later(next, calm() ? 0 : 350); return; }
        sfx.no(); $(".so-box").classList.add("bad"); $$("[data-o]").forEach(x => { x.disabled = true; }); say(`Потрібна інша полиця: <b>${esc(g.bins[a])}</b>. ${text}`); go("so-next", "Зрозуміло");
      };
      state().key = digits("[data-o]"); show(); focus("[data-o]");
    }
  });

  /* ───── Двобій із ботом ───── */
  add("duel", {
    n: "Двобій із ботом", how: "Перетягуйте канат: відповідайте правильно, поки бот думає. Якщо він устигне першим, канат посунеться до нього, але відповісти ви все одно зможете.",
    art: '<rect width="96" height="60" fill="#0f5c5a"/><path d="M14 34h68" stroke="#f1dfb5" stroke-width="5"/><path d="M44 26h8l-4 16z" fill="#ff7a59"/><circle cx="12" cy="24" r="8" fill="#ffd9b8"/><path d="M4 34h16v20H4z" fill="#ffd23f"/><rect x="76" y="16" width="16" height="14" rx="2" fill="#c7d3d8"/><rect x="76" y="33" width="16" height="21" fill="#8fa3ab"/><path d="M80 23h2m5 0h2" stroke="#0f5c5a" stroke-width="3"/>',
    css: `.arc.k-duel { --bg0: #0f5c5a; --go: #ff7a59; --gofg: #2b0d05; }
.du { display: grid; gap: 12px; width: 100%; max-width: 640px; margin: auto; } .du-n { display: flex; justify-content: space-between; font-weight: 700; } .du-r { width: 100%; overflow: visible; } .du-m { transition: transform .45s cubic-bezier(.3, 1.6, .6, 1); }
.du-t { height: 12px; background: rgb(255 255 255 / .16); } .du-t i { display: block; height: 100%; width: 100%; background: #c7d3d8; transform: scaleX(0); transform-origin: 100% 0; } .du-tl { display: flex; justify-content: space-between; font-size: 15px; }
.du-c { text-align: center; font: 800 clamp(22px, 5vw, 30px)/1.25 var(--f-poster); } .du-o { display: grid; gap: 9px; } .du-o button { min-height: 54px; padding: 8px 14px; border: 0; border-radius: 27px; background: #fff; color: #0b3231; font-size: 19px; font-weight: 700; } .du-o button:disabled { background: rgb(255 255 255 / .18); color: #fff; text-decoration: line-through; } .du-o button.ok:disabled { background: #ffe08a; color: #3a2a00; text-decoration: none; }`,
    run(g) {
      const L = shuffle(g.items), TIME = 14000; let k = 0, pos = 0, me = 0, bot = 0, miss, late, open, t0;
      stage().innerHTML = `<div class="du"><div class="du-n"><span>Ви: <b class="du-me">0</b></span><span>${esc(g.bot)}: <b class="du-bot">0</b></span></div>
        <svg class="du-r" viewBox="0 0 400 96" aria-hidden="true"><path d="M200 16v70" stroke="#ffffff55" stroke-width="3" stroke-dasharray="6 6"/><g class="du-m"><path d="M-80 52h560" stroke="#f1dfb5" stroke-width="7"/><path d="M190 34h20l-10 34z" fill="#ff7a59"/><circle cx="76" cy="32" r="14" fill="#ffd9b8"/><path d="M60 48h30l-8 42H56z" fill="#ffd23f"/><path d="M84 54h26" stroke="#ffd9b8" stroke-width="9"/><rect x="308" y="16" width="32" height="28" rx="4" fill="#c7d3d8"/><path d="M316 28h5m8 0h5M316 37h16" stroke="#0f5c5a" stroke-width="4"/><path d="M310 48h32l6 42h-30z" fill="#8fa3ab"/><path d="M314 54h-24" stroke="#c7d3d8" stroke-width="9"/></g></svg>
        <div class="du-tl"${calm() ? " hidden" : ""}><span>Бот думає</span></div><div class="du-t"${calm() ? " hidden" : ""}><i></i></div><p class="arc-q">${esc(g.q)}</p><p class="du-c"></p><div class="du-o"></div><p class="arc-say" aria-live="polite"></p><div class="arc-acts"></div></div>`;
      const pull = d => { pos = Math.max(-4, Math.min(4, pos + d)); if (d < 0) me++; else bot++; $(".du-m").style.transform = `translateX(${pos * 13}px)`; $(".du-me").textContent = me; $(".du-bot").textContent = bot; };
      const show = () => {
        miss = late = false; open = true; t0 = Date.now(); count(k + 1, L.length); $(".du-c").textContent = L[k][0]; say(""); $(".arc-acts").innerHTML = "";
        $(".du-o").innerHTML = shuffle(L[k][1].map((t, i) => [t, i])).map(([t, i]) => `<button type="button" data-o="${i}">${esc(t)}</button>`).join("");
      };
      if (!calm()) {
        const iv = setInterval(() => {
          if (!open || late || miss) return; const p = Math.min(1, (Date.now() - t0) / TIME); $(".du-t i").style.transform = `scaleX(${p})`;
          if (p === 1) { late = true; pull(1); say("Бот устиг першим. Ваша відповідь однаково зарахується."); }
        }, 100);
        state().off.push(() => clearInterval(iv));
      }
      state().act = b => {
        if (b.classList.contains("du-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end(`<p>Канат: ви ${me}, ${esc(g.bot)} ${bot}. ${me > bot ? "Бот пішов перезавантажуватися." : me === bot ? "Нічия, канат утомився." : "Бот святкує, але реванш поруч."}</p>`); }
        if (!b.dataset.o || !open) return;
        if (b.dataset.o !== "0") { b.disabled = true; sfx.no(); if (!miss && !late) pull(1); miss = true; say("Ні, бот тішиться. Спробуйте інший варіант."); return; }
        open = false; $$("[data-o]").forEach(x => { x.disabled = true; }); b.classList.add("ok"); sfx.ok(); note(!miss, L[k][1][0], L[k][2]); if (!miss && !late) pull(-1);
        say(`<b>${esc(L[k][1][0])}</b>: ${esc(L[k][2])}`); go("du-next", k + 1 < L.length ? "Далі" : "Результат");
      };
      state().key = digits("[data-o]"); show(); focus("[data-o]");
    }
  });

  /* ───── Пам’ять ───── */
  add("mem", {
    n: "Пам’ять", how: "Відкривайте по дві картки: помаранчеву й бірюзову. Помилкою вважаємо лише той випадок, коли потрібну картку ви вже бачили.",
    art: '<rect width="96" height="60" fill="#3a2b63"/>' + [0, 1, 2, 3].map(x => [0, 1].map(y => `<rect x="${8 + x * 21}" y="${6 + y * 25}" width="17" height="22" rx="3" fill="${x === 1 && !y ? "#fff" : x === 2 && y ? "#fff" : (x + y) % 2 ? "#ffb86b" : "#7de0d0"}"/>`).join("")).join("") + '<path d="M33 17h9M54 42h9" stroke="#3a2b63" stroke-width="3"/>',
    css: `.arc.k-mem { --bg0: #3a2b63; --go: #ffb86b; --gofg: #2a1c05; }
.mry { display: grid; gap: 14px; width: 100%; max-width: 760px; margin: auto; } .mry-g { display: grid; grid-template-columns: repeat(4, 1fr); gap: 9px; } .mry-c { min-height: 96px; padding: 6px 4px; border: 0; border-radius: 10px; background: #ffb86b; color: #221540; font-weight: 700; font-size: 17px; line-height: 1.2; overflow-wrap: break-word; } .mry-c.r { background: #24808a; color: #fff; } .mry-c svg { width: 30px; height: 30px; opacity: .55; }
.mry-c.up { background: #fff; color: #221540; animation: meup .22s; } .mry-c.r.up { box-shadow: inset 0 0 0 4px #24808a; } .mry-c.l.up { box-shadow: inset 0 0 0 4px #ffb86b; } .mry-c.no { background: #ffd7d2; } .mry-c.got:disabled { background: #bdebc8; color: #0f3a1c; opacity: 1; box-shadow: none; } .mry .arc-say { min-height: 3em; }
@keyframes meup { from { transform: scaleX(.1); } } @media (max-width: 640px) { .mry-g { grid-template-columns: repeat(3, 1fr); gap: 7px; } .mry-c { font-size: 14px !important; min-height: 84px; } }`,
    run(g) {
      let k = 0, C, up, seen, blame, left;
      const face = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.600 6 6.400.600-4.900 4.200 1.500 6.200L12 16.700 6.400 20l1.500-6.200L3 9.600 9.400 9z" fill="currentColor"/></svg>';
      const close = i => { const b = $(`[data-c="${i}"]`); b.className = "mry-c " + C[i].s; b.innerHTML = face; b.setAttribute("aria-label", `Картка ${i + 1}, закрита`); };
      const hide = () => { up.forEach(close); up = []; };
      const show = () => {
        count(k + 1, g.sets.length); up = []; seen = new Set(); blame = new Set(); left = g.sets[k].length;
        C = shuffle(g.sets[k].flatMap(([a, b], p) => [{ t: a, p, s: "l" }, { t: b, p, s: "r" }]));
        stage().innerHTML = `<div class="mry"><p class="arc-q">${esc(g.q)}</p><div class="mry-g">${C.map((_, i) => `<button type="button" data-c="${i}"></button>`).join("")}</div><p class="arc-say" aria-live="polite"></p><div class="arc-acts"></div></div>`; C.forEach((_, i) => close(i));
      };
      state().act = b => {
        if (b.classList.contains("mry-next")) { k++; return k < g.sets.length ? (show(), focus(".mry-c")) : end("<p>Усі пари знайшли одна одну.</p>"); }
        if (!b.dataset.c) return; const i = +b.dataset.c; if (up.length === 2) hide(); if (up.includes(i)) return;
        const same = up.length === 1 && C[up[0]].s === C[i].s; if (same) { seen.add(up[0]); hide(); }
        up.push(i); b.className = `mry-c ${C[i].s} up`; b.textContent = C[i].t; b.removeAttribute("aria-label"); sfx.pop();
        if (same) { say(`Відкрийте ще й ${C[i].s === "l" ? "бірюзову" : "помаранчеву"} картку.`); return; }
        if (up.length < 2) return;
        const [x, y] = up, P = g.sets[k][C[x].p];
        if (C[x].p === C[y].p) {
          up = []; [x, y].forEach(z => { const e = $(`[data-c="${z}"]`); e.className = `mry-c ${C[z].s} got`; e.disabled = true; }); note(!blame.has(C[x].p), `${P[0]} — ${P[1]}`, P[2]); sfx.ok(); left--;
          say(`<b>${esc(P[0])} — ${esc(P[1])}</b>: ${esc(P[2])}`); if (left) focus(".mry-c:not(:disabled)"); else go("mry-next", k + 1 < g.sets.length ? "Нові картки" : "Результат"); return;
        }
        const mate = C.findIndex((c, z) => z !== x && c.p === C[x].p); if (seen.has(mate)) blame.add(C[x].p);
        seen.add(x); seen.add(y); up.forEach(z => $(`[data-c="${z}"]`).classList.add("no")); say("Це не пара. Запам’ятайте, де що лежить."); const was = up; later(() => { if (up === was) hide(); }, 2200);
      };
      show(); focus(".mry-c");
    }
  });

  /* ───── Хто я? ───── */
  add("clue", {
    n: "Хто я?", how: "Відгадуйте одразу або беріть підказки. Їх три, і кожна наступна простіша.",
    art: '<rect width="96" height="60" fill="#1c1c22"/><path d="M48 0 20 60h56z" fill="#ffe27a"/><path d="M36 56q0-14 12-14t12 14z" fill="#1c1c22"/><circle cx="48" cy="32" r="9" fill="#1c1c22"/><path d="M36 26h24M40 26l2-9h12l2 9z" fill="#1c1c22" stroke="#1c1c22" stroke-width="3"/>',
    css: `.arc.k-clue { --bg0: #1c1c22; --go: #ffe27a; --gofg: #1c1c22; }
.cl { display: grid; gap: 13px; width: 100%; max-width: 640px; margin: auto; } .cl-p { justify-self: center; width: 230px; height: 150px; } .cl-q { font: 900 30px var(--f-poster); fill: #ffe27a; } .cl-p.open .cl-w { fill: #a8432f; } .cl-l { display: grid; gap: 8px; list-style: none; padding: 0; margin: 0; counter-reset: c; } .cl-l li { background: #ffe27a; color: #1c1c22; padding: 11px 15px; font-size: 18px; font-weight: 700; } .cl-l li:nth-child(2) { background: #fff0b8; } .cl-l li:nth-child(3) { background: #fff; }
.cl-o { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; } .cl-o button { min-height: 54px; padding: 8px 6px; border: 2px solid #ffe27a; border-radius: 6px; background: none; color: #fff; font-size: 18px; font-weight: 700; overflow-wrap: anywhere; } .cl-o button:disabled { opacity: .45; text-decoration: line-through; } .cl-o button.ok:disabled { background: #a9dfb4; border-color: #a9dfb4; color: #103a1c; opacity: 1; text-decoration: none; }
@media (max-width: 640px) { .cl-o button { font-size: 16px !important; } .cl-p { height: 116px; } }`,
    run(g) {
      const L = shuffle(g.items); let k = 0, n, miss, one = 0;
      const more = () => { $(".cl-l").insertAdjacentHTML("beforeend", `<li>${esc(L[k][1][n++])}</li>`); };
      const acts = () => { $(".arc-acts").innerHTML = n < 3 ? `<button type="button" class="arc-alt cl-more">Ще підказка (лишилося ${3 - n})</button>` : ""; };
      const show = () => {
        n = 0; miss = false; count(k + 1, L.length); const O = shuffle([[L[k][0], 1], ...L[k][2].map(x => [x, 0])]);
        stage().innerHTML = `<div class="cl"><svg class="cl-p" viewBox="0 0 230 150" aria-hidden="true"><circle cx="115" cy="75" r="75" fill="#ffe27a"/><path class="cl-w" d="M61 127q4-34 54-34t54 34a75 75 0 0 1-108 0z" fill="#1c1c22"/><circle class="cl-w" cx="115" cy="66" r="27" fill="#1c1c22"/><path d="M70 52h90l-20-8-6-27q-19-8-38 0l-6 27z" fill="#1c1c22"/><text class="cl-q" x="115" y="83" text-anchor="middle">?</text></svg>
          <p class="arc-q">${esc(g.q)}</p><ol class="cl-l" aria-live="polite"></ol><div class="cl-o">${O.map(([t, r]) => `<button type="button" data-o="${r}">${esc(t)}</button>`).join("")}</div><p class="arc-say" aria-live="polite"></p><div class="arc-acts"></div></div>`; more(); acts();
      };
      state().act = b => {
        if (b.classList.contains("cl-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end(`<p>Упізнано з першої підказки: ${one}.</p>`); }
        if (b.classList.contains("cl-more")) { more(); acts(); sfx.pop(); focus(n < 3 ? ".cl-more" : "[data-o]:not(:disabled)"); return; }
        if (!b.dataset.o) return;
        if (b.dataset.o === "0") { miss = true; b.disabled = true; sfx.no(); say("Не вгадали. Подивіться на підказки ще раз."); if (n < 3) { more(); acts(); } return; }
        $$("[data-o]").forEach(x => { x.disabled = true; }); b.classList.add("ok"); $(".cl-p").classList.add("open"); sfx.ok(); if (!miss && n === 1) one++; note(!miss, L[k][0], L[k][3]);
        say(`<b>${esc(L[k][0])}</b>: ${esc(L[k][3])}`); go("cl-next", k + 1 < L.length ? "Наступна загадка" : "Результат");
      };
      state().key = digits("[data-o]"); show(); focus("[data-o]");
    }
  });

  /* ───── Ножиці ───── */
  add("cut", {
    n: "Ножиці", how: "Торкніться місця між літерами, щоб розрізати слово. Якщо переносити його не можна, натисніть кнопку «Не переносимо».",
    art: '<rect width="96" height="60" fill="#e4577a"/><rect x="6" y="20" width="34" height="22" fill="#fff"/><rect x="54" y="24" width="36" height="22" fill="#fff"/><path d="M12 31h22M60 35h24" stroke="#e4577a" stroke-width="4"/><path d="M42 4 52 40M54 4 43 40" stroke="#3b0c1a" stroke-width="4"/><circle cx="41" cy="48" r="6" fill="none" stroke="#3b0c1a" stroke-width="4"/><circle cx="55" cy="48" r="6" fill="none" stroke="#3b0c1a" stroke-width="4"/>',
    css: `.arc.k-cut { --bg0: #a5254a; --go: #ffe0e8; --gofg: #3b0c1a; }
.cu { display: grid; gap: 18px; width: 100%; max-width: 720px; margin: auto; } .cu-p { min-height: 190px; display: grid; align-content: center; justify-items: center; gap: 10px; } .cu-w { display: flex; background: #fff; color: #3b0c1a; padding: 0 14px; } .cu-w b, .cu-r span { font: 800 clamp(24px, 6.4vw, 46px)/88px var(--f-poster); } .cu-g { position: relative; width: clamp(15px, 4vw, 30px); min-height: 88px; padding: 0 !important; border: 0; background: none; } .cu-g::after { content: ""; position: absolute; inset: 10px 50%; border-left: 2px dashed #cf8da0; } .cu-g:hover:not(:disabled)::after, .cu-g:focus-visible::after { border-left: 4px solid #a5254a; } .cu-g.no::after { border-left: 4px solid #b9a2a8; opacity: .5; }
.cu-r { display: grid; gap: 10px; justify-items: start; } .cu-r span { display: block; background: #fff; color: #3b0c1a; padding: 0 18px; line-height: 68px; } .cu-r span:first-child { justify-self: end; animation: cua .35s; } .cu-r span:nth-child(2) { animation: cub .35s; } .cu .arc-acts { min-height: 52px; } .cu .arc-say { min-height: 3em; }
@keyframes cua { from { transform: translate(-10px, 40px); } } @keyframes cub { from { transform: translate(30px, -40px) rotate(4deg); } }`,
    run(g) {
      const L = shuffle(g.items); let k = 0, tries, W, ok;
      const show = () => {
        tries = 0; count(k + 1, L.length); const [m] = L[k]; W = [...m.replace(/-/g, "")]; ok = new Set(); let n = 0; for (const c of m) if (c === "-") ok.add(n); else n++;
        stage().innerHTML = `<div class="cu"><p class="arc-q">${esc(g.q)}</p><div class="cu-p"><div class="cu-w">${W.map((c, i) => `${i ? `<button type="button" class="cu-g" data-o="${i}" aria-label="Розрізати: ${esc(W.slice(0, i).join(""))} і ${esc(W.slice(i).join(""))}"></button>` : ""}<b>${esc(c)}</b>`).join("")}</div></div><p class="arc-say" aria-live="polite"></p><div class="arc-acts"><button type="button" class="arc-alt cu-no" data-o="0">Не переносимо</button></div></div>`;
      };
      state().act = b => {
        if (b.classList.contains("cu-next")) { k++; return k < L.length ? (show(), focus(".cu-g")) : end("<p>Ножиці тупі, а рядки рівні.</p>"); }
        if (!b.dataset.o) return; const i = +b.dataset.o, [m, why] = L[k];
        if (i ? !ok.has(i) : ok.size) { tries++; sfx.no(); b.disabled = true; b.classList.add("no"); say(tries > 1 ? `Підказка: ${esc(why)}.` : i ? "Тут різати не можна. Спробуйте інше місце." : "Це слово перенести можна."); return; }
        sfx.ok(); note(!tries, ok.size ? m : `${m} (не переносимо)`, why);
        if (i) $(".cu-p").innerHTML = `<div class="cu-r"><span>${esc(W.slice(0, i).join(""))}-</span><span>${esc(W.slice(i).join(""))}</span></div>`; else $$(".cu-g").forEach(x => { x.disabled = true; });
        say(`<b>${esc(m)}</b>: ${esc(why)}${ok.size > 1 ? ". Можна різати в кожному позначеному місці" : ""}`); go("cu-next", k + 1 < L.length ? "Наступне слово" : "Результат");
      };
      show(); focus(".cu-g");
    }
  });
})();
